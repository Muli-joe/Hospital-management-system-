import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const departments = await Promise.all(
    [
      { name: 'General Medicine', fee: 500 },
      { name: 'Pediatrics', fee: 700 },
      { name: 'Dermatology', fee: 800 },
    ].map((d) =>
      prisma.department.upsert({ where: { name: d.name }, update: {}, create: d }),
    ),
  );

  await prisma.user.upsert({
    where: { email: 'admin@hospital.test' },
    update: {},
    create: { name: 'Admin', email: 'admin@hospital.test', passwordHash, role: Role.ADMIN },
  });
  await prisma.user.upsert({
    where: { email: 'doctor@hospital.test' },
    update: {},
    create: {
      name: 'Dr. Sample', email: 'doctor@hospital.test', passwordHash,
      role: Role.DOCTOR, verified: true, departmentId: departments[0].id,
    },
  });
  await prisma.user.upsert({
    where: { email: 'patient@hospital.test' },
    update: {},
    create: { name: 'Sample Patient', email: 'patient@hospital.test', passwordHash, role: Role.PATIENT },
  });
  console.log('Seed complete');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
