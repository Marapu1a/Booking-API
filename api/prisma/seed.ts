import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();

    await prisma.event.createMany({
        data: [
            { name: 'NodeConf', total_seats: 2 },
            { name: 'React Meetup', total_seats: 1 },
            { name: 'Postgres Day', total_seats: 3 },
        ],
    });

    const events = await prisma.event.findMany();
    console.log('Seeded events:', events.map(e => ({ id: e.id, name: e.name, total: e.total_seats })));
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
}).finally(async () => {
    await prisma.$disconnect();
});
