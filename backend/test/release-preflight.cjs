require('reflect-metadata');
require('ts-node/register/transpile-only');
const { existsSync } = require('node:fs');
const { Prisma, PrismaClient } = require('@prisma/client');
const { hasActiveDemoCredentials } = require('../src/auth/demo-credentials');
const { jwtSecret, allowedOrigins, trustProxyHops } = require('../src/common/runtime-config');
const { EvidenceStorageService } = require('../src/expenses/evidence-storage.service');
const { AdminService } = require('../src/admin/admin.service');

async function checkDatabase(prisma) {
  const schema = new URL(process.env.DATABASE_URL).searchParams.get('schema') ?? 'public';
  const tables = Prisma.dmmf.datamodel.models.map(({ dbName, name }) => dbName ?? name);
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const rows = await tx.$queryRaw`
      SELECT c.relname::text AS name,
             EXISTS (SELECT 1 FROM aclexplode(c.relacl) WHERE grantee = 0)
               OR EXISTS (
                 SELECT 1 FROM pg_attribute a CROSS JOIN LATERAL aclexplode(a.attacl)
                 WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped AND grantee = 0
               ) AS "publicGrant",
             ARRAY(
               SELECT r.rolname::text FROM pg_roles r
               WHERE r.rolname IN ('anon', 'authenticated')
                 AND (has_table_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
                   OR has_any_column_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, REFERENCES'))
             ) AS "apiGrants"
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = ${schema} AND c.relkind IN ('r', 'p')
        AND c.relname::text IN (${Prisma.join(tables)})
    `;
    const missing = tables.filter((table) => !rows.some((row) => row.name === table));
    if (missing.length) throw new Error(`Missing app tables in schema '${schema}': ${missing.join(', ')}`);
    const exposed = rows.filter((row) => row.publicGrant || row.apiGrants.length);
    if (exposed.length) {
      const details = exposed.map((row) => `${row.name} (${[...(row.publicGrant ? ['PUBLIC'] : []), ...row.apiGrants].join(', ')})`);
      throw new Error(`Unexpected direct grants on app tables: ${details.join('; ')}`);
    }
  });
}

async function run() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  process.env.NODE_ENV = 'production';
  jwtSecret();
  allowedOrigins();
  trustProxyHops();
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL for the target environment');
  const prisma = new PrismaClient();
  try {
    await checkDatabase(prisma);
    const blockers = [];
    if (await hasActiveDemoCredentials(prisma)) blockers.push('Development seed credentials are active.');
    const seededPayments = await prisma.donation.count({
      where: { OR: [
        { receiptNumber: 'IMP-2026-10042', paymentRef: 'UPI-TXN-9988112233' },
        { receiptNumber: 'IMP-2026-10043', paymentRef: 'NEFT-HDFC-55443322' },
      ] },
    });
    if (seededPayments) blockers.push(`${seededPayments} sample seed payments are present. Use a clean production dataset.`);
    const adminCount = await prisma.user.count({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } });
    if (adminCount === 0) blockers.push('Provision the first administrator before release.');
    const { exceptions, legacySuccessCount } = await new AdminService(prisma).getLedgerReport();
    if (exceptions.length || legacySuccessCount) {
      blockers.push(`Ledger review required: ${exceptions.length} balance discrepancies and ${legacySuccessCount} historical payments awaiting verification.`);
    }
    if (['SUPABASE_EVIDENCE_URL', 'SUPABASE_EVIDENCE_BUCKET', 'SUPABASE_EVIDENCE_SERVICE_ROLE_KEY']
      .some((key) => process.env[key])) {
      await new EvidenceStorageService().verifyConfiguration();
    }
    if (blockers.length) throw new Error(blockers.join('\n'));
    console.log('Release preflight passed for the configured database and storage settings.');
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((error) => {
  const message = error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Could not verify the database. Check its connection and preflight permissions.'
    : error.message;
  console.error(`Release preflight failed. ${message}`);
  process.exitCode = 1;
});
