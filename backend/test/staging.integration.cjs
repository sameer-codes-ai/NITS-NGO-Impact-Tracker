const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { createServer } = require('node:net');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { once } = require('node:events');
const { test } = require('node:test');
const { PrismaClient } = require('@prisma/client');
const { hash } = require('bcryptjs');
const { bootstrapAdmin } = require('../scripts/bootstrap-admin.cjs');

test('production API checks out and reconciles one external payment for two projects', { timeout: 60_000 }, async () => {
  const database = new URL(process.env.IMPACTTRACK_TEST_DATABASE_URL ?? 'postgresql://localhost/disabled');
  assert.ok(['127.0.0.1', 'localhost'].includes(database.hostname) && database.pathname === '/impacttrack_release_test',
    'Set IMPACTTRACK_TEST_DATABASE_URL to the disposable local impacttrack_release_test database');
  const prisma = new PrismaClient({ datasourceUrl: database.href });
  const suffix = randomUUID();
  const password = 'Release fixture passphrase!';
  const passwordHash = await hash(password, 10);
  const origin = 'https://staging.example.test';
  const env = {
    ...process.env, NODE_ENV: 'production', DATABASE_URL: database.href,
    JWT_SECRET: randomUUID() + randomUUID(), CORS_ORIGINS: origin, TRUST_PROXY_HOPS: '0',
  };
  const preflight = () => spawnSync(process.execPath, ['test/release-preflight.cjs'], { env, encoding: 'utf8', timeout: 12_000 });
  let child;
  let apiOutput = '';
  try {
    const before = preflight();
    assert.equal(before.status, 1);
    assert.match(before.stderr, /Provision the first administrator/);
    const admin = { name: 'Release administrator', email: `admin-${suffix}@example.test`, password };
    assert.equal(await bootstrapAdmin(prisma, admin), true);
    assert.equal(await bootstrapAdmin(prisma, admin), false);
    await assert.rejects(bootstrapAdmin(prisma, { ...admin, email: `other-admin-${suffix}@example.test` }), /bootstrap is closed/);
    const otherStaff = await prisma.user.create({
      data: { name: 'Unrelated NGO staff', email: `staff-${suffix}@example.test`, passwordHash, role: 'NGO_ADMIN' },
    });
    const ngo = await prisma.nGO.create({
      data: {
        name: 'Fixture charity', slug: `charity-${suffix}`, registrationNumber: suffix,
        description: 'Disposable test organization', email: 'contact@example.test', verificationStatus: 'VERIFIED',
        verificationDocuments: ['https://example.test/registration-ops-only.pdf'],
      },
    });
    const cause = await prisma.cause.create({ data: { name: `Cause ${suffix}`, slug: `cause-${suffix}` } });
    const projects = await Promise.all(['equipment', 'classes'].map((name) => prisma.project.create({
      data: {
        title: name, slug: `${name}-${suffix}`, description: 'Test project', location: 'India',
        ngoId: ngo.id, causeId: cause.id, fundingGoal: 100, status: 'ACTIVE',
        fundingCategories: { create: { name, requiredAmount: 100 } },
      },
      include: { fundingCategories: true },
    })));
    const listener = createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const { port } = listener.address();
    await new Promise((resolve, reject) => listener.close((err) => err ? reject(err) : resolve()));
    child = spawn(process.execPath, ['dist/main.js'], {
      env: { ...env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (chunk) => { apiOutput += chunk; });
    child.stderr.on('data', (chunk) => { apiOutput += chunk; });
    const base = `http://127.0.0.1:${port}/api`;
    const request = (path, { method = 'GET', body, token } = {}) => fetch(base + path, {
      method, signal: AbortSignal.timeout(5000),
      headers: { Origin: origin, ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let ready;
    for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
      ready = await request('/causes').catch(() => undefined);
      if (ready?.ok) break;
      await delay(200);
    }
    assert.ok(ready?.ok, 'API did not start');
    assert.equal(ready.headers.get('access-control-allow-origin'), origin);
    const ngoResponse = await request(`/ngos/${ngo.slug}`);
    assert.equal(ngoResponse.status, 200);
    assert.equal('verificationDocuments' in await ngoResponse.json(), false);

    const donor = await request('/auth/register', {
      method: 'POST', body: { email: `donor-${suffix}@example.test`, password, name: 'Release donor', role: 'ADMIN' },
    });
    assert.equal(donor.status, 201);
    const session = await donor.json();
    assert.equal(session.user.role, 'DONOR');
    assert.equal((await request('/auth/me', { token: session.token })).status, 200);
    const login = async (email) => {
      const response = await request('/auth/login', { method: 'POST', body: { email, password } });
      assert.ok(response.ok);
      return (await response.json()).token;
    };
    const staffToken = await login(otherStaff.email);
    assert.equal((await request(`/projects/mine/${projects[0].id}`, { token: staffToken })).status, 404);
    const adminToken = await login(admin.email);
    const allocations = projects.map((project) => ({
      projectId: project.id, fundingCategoryId: project.fundingCategories[0].id, amount: 10.25,
    }));
    const order = {
      requestId: randomUUID(),
      donations: [{ ngoId: ngo.id, totalAmount: 20.5, paymentMethod: 'BANK_TRANSFER', allocations }],
    };
    const checkout = () => request('/donations/checkout/batch', { method: 'POST', body: order, token: session.token });
    const saved = await checkout();
    assert.equal(saved.status, 201);
    const [receipt] = await saved.json();
    assert.equal(receipt.status, 'PENDING');
    assert.equal(receipt.ngo.slug, ngo.slug);
    assert.deepEqual(await (await checkout()).json(), [receipt]);
    const storedRaised = async () => (await prisma.project.findMany({
      where: { id: { in: projects.map((project) => project.id) } }, select: { amountRaised: true },
    })).map((row) => row.amountRaised.toFixed(2));
    assert.deepEqual(await storedRaised(), ['0.00', '0.00']);
    const settle = (token, receivedAmount, paymentRef) => request(`/donations/${receipt.id}/settlement`, {
      method: 'PATCH', token, body: { status: 'SUCCESS', receivedAmount, paymentRef },
    });
    const reference = `STAGING-${suffix}`;
    assert.equal((await settle(session.token, 20.5, reference)).status, 403);
    assert.equal((await settle(adminToken, 10.25, reference)).status, 400);
    assert.equal((await settle(adminToken, 20.5, reference)).status, 200);
    assert.equal((await settle(adminToken, 20.5, 'OTHER')).status, 409);
    assert.deepEqual(await storedRaised(), ['10.25', '10.25']);
    const tracked = await (await request(`/donations/track/${receipt.receiptNumber}`)).json();
    assert.equal(tracked.status, 'SUCCESS');
    assert.equal(tracked.allocations.length, 2);
    assert.equal('paymentRef' in tracked, false);

    await prisma.donation.update({ where: { id: receipt.id }, data: { recordedById: null } });
    await prisma.project.update({ where: { id: projects[0].id }, data: { amountRaised: 0 } });
    const blocked = preflight();
    assert.equal(blocked.status, 1);
    assert.match(blocked.stderr, /1 balance discrepancies and 1 historical payments awaiting verification/);
    await prisma.project.update({ where: { id: projects[0].id }, data: { amountRaised: 10.25 } });
    const oldReceipt = `IMP-2026-${Date.now().toString().slice(-5)}`;
    await prisma.donation.update({ where: { id: receipt.id }, data: { receiptNumber: oldReceipt } });
    assert.equal((await request(`/donations/track/${oldReceipt}`)).status, 404);
    assert.equal((await request(`/donations/my-donations/${oldReceipt}`, { token: staffToken })).status, 404);
    const owned = await request(`/donations/my-donations/${oldReceipt}`, { token: session.token });
    assert.equal(owned.status, 200);
    assert.equal((await owned.json()).requiresReview, true);
    assert.equal((await settle(adminToken, 20.5, reference)).status, 200);
    assert.deepEqual(await storedRaised(), ['10.25', '10.25']);
    const readyForRelease = preflight();
    assert.equal(readyForRelease.status, 0, readyForRelease.stderr);
    for (let index = 0; index < 8; index++) {
      assert.equal((await request('/auth/login', {
        method: 'POST', body: { email: 'unknown@example.test', password },
      })).status, 401);
    }
    const throttled = await request('/auth/login', { method: 'POST', body: { email: admin.email, password } });
    assert.equal(throttled.status, 429);
    assert.ok(Number(throttled.headers.get('retry-after')) > 0);
  } catch (error) {
    if (apiOutput) console.error(apiOutput);
    throw error;
  } finally {
    if (child && child.exitCode === null) {
      const stopped = once(child, 'close');
      child.kill();
      await stopped;
    }
    await prisma.$disconnect();
  }
});
