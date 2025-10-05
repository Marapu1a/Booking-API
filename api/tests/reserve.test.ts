import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = buildApp();
let eventId: number;

beforeAll(async () => {
    await app.ready();
    await prisma.booking.deleteMany();
    const event = await prisma.event.create({
        data: { name: 'Test Event', total_seats: 2 },
    });
    eventId = event.id;
});

afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
});

describe('POST /api/bookings/reserve', () => {
    it('создаёт новую бронь', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/bookings/reserve',
            payload: { event_id: eventId, user_id: 'test-user' },
        });

        expect(res.statusCode).toBe(201);
        const body = res.json();
        expect(body).toHaveProperty('id');
        expect(body.event_id).toBe(eventId);
        expect(body.user_id).toBe('test-user');
    });
    it('возвращает 409 при повторной брони тем же пользователем', async () => {

        const ok = await app.inject({
            method: 'POST',
            url: '/api/bookings/reserve',
            payload: { event_id: eventId, user_id: 'dup-user' },
        });
        expect(ok.statusCode).toBe(201);

        const dup = await app.inject({
            method: 'POST',
            url: '/api/bookings/reserve',
            payload: { event_id: eventId, user_id: 'dup-user' },
        });
        expect(dup.statusCode).toBe(409);
        expect(dup.json().error).toBe('Already booked');
    });

    it('возвращает 409, когда места закончились', async () => {

        const oneSeat = await prisma.event.create({
            data: { name: 'One Seat', total_seats: 1 },
        });

        const ok = await app.inject({
            method: 'POST',
            url: '/api/bookings/reserve',
            payload: { event_id: oneSeat.id, user_id: 'A' },
        });
        expect(ok.statusCode).toBe(201);

        const sold = await app.inject({
            method: 'POST',
            url: '/api/bookings/reserve',
            payload: { event_id: oneSeat.id, user_id: 'B' },
        });
        expect(sold.statusCode).toBe(409);
        expect(sold.json().error).toBe('Sold out');
    });

    it('гонка: при 3 местах из 10 параллельных запросов проходит ровно 3', async () => {
        const raceEvent = await prisma.event.create({
            data: { name: 'Race Event', total_seats: 3 },
        });

        const users = Array.from({ length: 10 }, (_, i) => `race-user-${i + 1}`);

        const results = await Promise.all(
            users.map((u) =>
                app.inject({
                    method: 'POST',
                    url: '/api/bookings/reserve',
                    payload: { event_id: raceEvent.id, user_id: u },
                })
            )
        );

        const created = results.filter((r) => r.statusCode === 201);
        const conflicts = results.filter((r) => r.statusCode === 409);

        expect(created.length).toBe(3);
        expect(conflicts.length).toBe(7);

        // контрольная проверка в бд
        const count = await prisma.booking.count({ where: { event_id: raceEvent.id } });
        expect(count).toBe(3);
    });
});
