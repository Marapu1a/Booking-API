import 'dotenv/config';
import Fastify, { FastifyInstance } from 'fastify';
import { bookingsRoutes } from './routes/bookings';

export function buildApp(): FastifyInstance {
    const app = Fastify({ logger: false });
    app.get('/health', async () => ({ ok: true }));
    app.register(bookingsRoutes);
    return app;
}
