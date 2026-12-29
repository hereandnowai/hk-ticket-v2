import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seed started...');

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1 Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hnhk.com' },
    update: {},
    create: {
      email: 'admin@hnhk.com',
      name: 'HNHK Admin',
      passwordHash,
      role: Role.ADMIN,
    },
  });
  console.log('Admin created:', admin.email);

  // 2 Engineers
  const eng1 = await prisma.user.upsert({
    where: { email: 'eng1@hnhk.com' },
    update: {},
    create: {
      email: 'eng1@hnhk.com',
      name: 'John Engineer',
      passwordHash,
      role: Role.ENGINEER,
    },
  });
  const eng2 = await prisma.user.upsert({
    where: { email: 'eng2@hnhk.com' },
    update: {},
    create: {
      email: 'eng2@hnhk.com',
      name: 'Jane Tech',
      passwordHash,
      role: Role.ENGINEER,
    },
  });
  console.log('Engineers created:', eng1.email, eng2.email);

  // 1 Client
  const client = await prisma.user.upsert({
    where: { email: 'client@example.com' },
    update: {},
    create: {
      email: 'client@example.com',
      name: 'Acme Corp Client',
      passwordHash,
      role: Role.CLIENT,
    },
  });
  console.log('Client created:', client.email);

  // 3 Tickets created by the client
  const ticket1 = await prisma.ticket.create({
    data: {
      title: 'Laptop Screen Flickering',
      description: 'The screen of the Dell XPS laptop is flickering since this morning.',
      status: 'NEW',
      createdById: client.id,
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      title: 'Email Sync Issue',
      description: 'Outlook is not syncing with the server on the CEO\'s laptop.',
      status: 'ASSIGNED',
      createdById: client.id,
      assignedEngineerId: eng1.id, // Assigned to engineer 1
    },
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      title: 'Printer Paper Jam',
      description: 'The HP LaserJet in HR has a persistent paper jam in Tray 2.',
      status: 'NEW',
      createdById: client.id,
    },
  });

  console.log('3 Tickets created.');
  console.log('Ticket 2 assigned to:', eng1.email);

  console.log('\n--- TEST CREDENTIALS (PASSWORD: password123) ---');
  console.log('ADMIN:    admin@hnhk.com');
  console.log('ENGINEER: eng1@hnhk.com');
  console.log('ENGINEER: eng2@hnhk.com');
  console.log('CLIENT:   client@example.com');
  console.log('------------------------------------------------\n');

  console.log('Seed finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
