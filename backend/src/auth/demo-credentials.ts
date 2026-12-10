import type { PrismaClient } from '@prisma/client';
import { compare } from 'bcryptjs';

const demoAccounts = new Map([
  ['admin@impacttrack.org', 'admin123'],
  ['shiksha@ngo.org', 'password123'],
  ['aarogya@ngo.org', 'password123'],
  ['rohit.mehta@example.com', 'password123'],
  ['ananya.iyer@example.com', 'password123'],
]);

export async function hasActiveDemoCredentials(prisma: PrismaClient) {
  const accounts = await prisma.user.findMany({
    where: { email: { in: [...demoAccounts.keys()], mode: 'insensitive' } },
    select: { email: true, passwordHash: true },
  });
  for (const { email, passwordHash } of accounts) {
    if (await compare(demoAccounts.get(email.toLowerCase())!, passwordHash)) return true;
  }
  return false;
}

export async function assertNoDemoCredentials(prisma: PrismaClient) {
  if (await hasActiveDemoCredentials(prisma)) {
    throw new Error('Development seed credentials are active. Rotate or remove the demo accounts before release.');
  }
}
