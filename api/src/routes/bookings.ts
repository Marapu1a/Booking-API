import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

export async function bookingsRoutes(app: FastifyInstance) {
    app.post('/api/bookings/reserve', async (req, reply) => {
        const schema = z.object({
            event_id: z.number().int().positive(),
            user_id: z.string().min(1),
        });

        const parse = schema.safeParse(req.body);
        if (!parse.success) {
            return reply.status(422).send({ error: 'Invalid request body' });
        }

        const { event_id, user_id } = parse.data;

        const MAX_ATTEMPTS = 5;
        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                const booking = await prisma.$transaction(
                    async (tx) => {
                        const event = await tx.event.findUnique({
                            where: { id: event_id },
                            select: { id: true, total_seats: true },
                        });
                        if (!event) {
                            throw { status: 404, message: 'Event not found' };
                        }

                        const already = await tx.booking.findUnique({
                            where: { event_id_user_id: { event_id, user_id } },
                            select: { id: true },
                        });
                        if (already) {
                            throw { status: 409, message: 'Already booked' };
                        }

                        const taken = await tx.booking.count({ where: { event_id } });
                        if (taken >= event.total_seats) {
                            throw { status: 409, message: 'Sold out' };
                        }

                        return tx.booking.create({
                            data: { event_id, user_id },
                        });
                    },
                    { isolationLevel: 'Serializable' }
                );

                return reply.code(201).send(booking);
            } catch (e: any) {
                const code = e?.code as string | undefined;
                const msg = String(e?.message || '');

                const isSerializationConflict =
                    code === 'P2034' ||
                    msg.includes('could not serialize access due to') ||
                    msg.includes('Serialization failure') ||
                    msg.includes('deadlock detected');

                if (isSerializationConflict && attempt < MAX_ATTEMPTS) {
                    continue;
                }

                if (code === 'P2002') {
                    return reply.code(409).send({ error: 'Already booked' });
                }

                if (e?.status) {
                    return reply.code(e.status).send({ error: e.message || 'Error' });
                }

                req.log.error(e, 'reserve failed');
                return reply.code(500).send({ error: 'Internal server error' });
            }
        }

        return reply.code(503).send({ error: 'Service temporarily unavailable, please retry' });
    });
}
