const explicitDatabaseUrl = process.env.DATABASE_URL;
const { Prisma, PrismaClient } = require('@prisma/client');
const { hash, truncates } = require('bcryptjs');
const { isEmail } = require('class-validator');

class BootstrapError extends Error {}

async function bootstrapAdmin(prisma, { email, name, password }) {
  const address = email?.trim().toLowerCase();
  const fullName = name?.trim();
  if (!address || address.length > 254 || !isEmail(address)) {
    throw new BootstrapError('Configure a valid IMPACTTRACK_BOOTSTRAP_ADMIN_EMAIL.');
  }
  if (!fullName || fullName.length > 120) throw new BootstrapError('Configure IMPACTTRACK_BOOTSTRAP_ADMIN_NAME.');
  if (!password?.trim() || password.length < 12 || truncates(password)) {
    throw new BootstrapError('Configure a strong IMPACTTRACK_BOOTSTRAP_ADMIN_PASSWORD between 12 characters and 72 UTF-8 bytes.');
  }
  const passwordHash = await hash(password, 12);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { email: address }, select: { role: true } });
    if (existing && ['ADMIN', 'SUPER_ADMIN'].includes(existing.role)) return false;
    if (existing) throw new BootstrapError('That account already exists without an administrator role.');
    const administrators = await tx.user.count({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } });
    if (administrators) throw new BootstrapError('An administrator already exists. First-admin bootstrap is closed.');

    const admin = await tx.user.create({
      data: { email: address, name: fullName, passwordHash, role: 'ADMIN' },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: { actorId: admin.id, entityType: 'User', entityId: admin.id, action: 'BOOTSTRAP_ADMIN', newValue: { role: 'ADMIN' } },
    });
    return true;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

async function main() {
  const { IMPACTTRACK_BOOTSTRAP_ADMIN_EMAIL, IMPACTTRACK_BOOTSTRAP_ADMIN_NAME, IMPACTTRACK_BOOTSTRAP_ADMIN_PASSWORD } = process.env;
  if (!explicitDatabaseUrl) throw new BootstrapError('Set DATABASE_URL explicitly for the target deployment before bootstrapping.');
  const prisma = new PrismaClient({ datasourceUrl: explicitDatabaseUrl });
  try {
    const created = await bootstrapAdmin(prisma, {
      email: IMPACTTRACK_BOOTSTRAP_ADMIN_EMAIL, name: IMPACTTRACK_BOOTSTRAP_ADMIN_NAME, password: IMPACTTRACK_BOOTSTRAP_ADMIN_PASSWORD,
    });
    console.log(created ? 'First administrator created.' : 'The requested administrator already exists.');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof BootstrapError ? error.message
      : 'Could not bootstrap the administrator. Check database access, schema, and concurrent provisioning.');
    process.exitCode = 1;
  });
}

module.exports = { bootstrapAdmin };
