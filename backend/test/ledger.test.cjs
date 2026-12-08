require('reflect-metadata');
require('ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Prisma } = require('@prisma/client');
const { DonationsService } = require('../src/donations/donations.service');
const { ExpensesService } = require('../src/expenses/expenses.service');
const { ProjectsService } = require('../src/projects/projects.service');

function fixture() {
  const state = { receipts: [], events: [], ledgerWrites: 0, audits: [] };
  const category = {
    id: 'category', projectId: 'project', name: 'Equipment',
    requiredAmount: new Prisma.Decimal(100), allocatedAmount: new Prisma.Decimal(0),
  };
  const projects = [
    { id: 'project', ngoId: 'ngo', fundingCategories: [category, { ...category, id: 'category-2' }] },
    { id: 'project-2', ngoId: 'ngo-2', fundingCategories: [{ ...category, id: 'other-category', projectId: 'project-2' }] },
    { id: 'project-3', ngoId: 'ngo', fundingCategories: [{ ...category, id: 'other-project-category', projectId: 'project-3' }] },
  ].map((project) => ({
    ...project, status: 'ACTIVE', fundingGoal: new Prisma.Decimal(100), amountRaised: new Prisma.Decimal(0),
  }));
  const tx = {
    nGO: { findUnique: async ({ where }) => ({ id: where.id, name: 'Test NGO', slug: where.id, verificationStatus: 'VERIFIED' }) },
    project: { findMany: async ({ where }) => projects.filter((project) => where.id.in.includes(project.id)) },
    donation: {
      findMany: async ({ where }) => state.receipts.filter((item) =>
        item.donorId === where.donorId && where.receiptNumber.in.includes(item.receiptNumber)),
      create: async ({ data }) => {
        const row = { id: String(state.receipts.length + 1), ...data };
        state.receipts.push(row);
        return row;
      },
    },
    fundingCategory: {
      update: async () => { state.ledgerWrites++; },
    },
    donationEvent: {
      createMany: async ({ data }) => state.events.push(...data),
      findFirst: async ({ where }) => state.events.find((event) => event.donationId === where.donationId
        && event.metadata?.checkoutFingerprint === where.metadata.equals),
    },
    notification: { create: async () => {} },
  };
  const prisma = { $transaction: async (fn) => {
    const before = { receipts: [...state.receipts], events: [...state.events], ledgerWrites: state.ledgerWrites, audits: [...state.audits] };
    try { return await fn(tx); } catch (error) { Object.assign(state, before); throw error; }
  } };
  const audit = { log: async (event, client) => { assert.equal(client, tx); state.audits.push(event); } };
  return { service: new DonationsService(prisma, audit), state, tx };
}

const contribution = {
  ngoId: 'ngo', totalAmount: 10.25, paymentMethod: 'BANK_TRANSFER', paymentRef: 'UNVERIFIED',
  allocations: [{ projectId: 'project', fundingCategoryId: 'category', amount: 10.25 }],
};

test('donor checkout stays pending and never writes ledger balances or a confirmed reference', async () => {
  const { service, state } = fixture();
  const receipt = await service.recordCheckout('donor', contribution);
  assert.equal(receipt.status, 'PENDING');
  assert.equal(receipt.donorId, 'donor');
  assert.equal(receipt.paymentRef, null);
  assert.equal(state.ledgerWrites, 0);
  assert.deepEqual(state.events.map((event) => event.eventType), ['DONATION_RECEIVED']);
  assert.equal(state.audits[0].action, 'CREATE_DONATION_CHECKOUT');
});

test('batch checkout rolls back an invalid item and replays an exact retry only once', async () => {
  const { service, state } = fixture();
  const requestId = '7a6bb591-1c8e-44d0-8092-8487efb04586';
  const other = { ...contribution, ngoId: 'ngo-2',
    allocations: [{ projectId: 'project-2', fundingCategoryId: 'other-category', amount: 10.25 }] };
  await assert.rejects(
    service.recordCheckoutBatch('donor', { requestId, donations: [contribution, contribution] }),
    /single contribution request/,
  );
  await assert.rejects(
    service.recordCheckoutBatch('donor', { requestId, donations: [contribution, { ...other, totalAmount: 11 }] }),
    /does not match/,
  );
  assert.equal(state.receipts.length, 0);
  const batch = { requestId, donations: [contribution, other] };
  const saved = await service.recordCheckoutBatch('donor', batch);
  const replay = await service.recordCheckoutBatch('donor', batch);
  assert.deepEqual(replay.map((row) => row.receiptNumber), saved.map((row) => row.receiptNumber));
  assert.equal(state.receipts.length, 2);
  await assert.rejects(service.recordCheckoutBatch('donor', { requestId, donations: [contribution] }), /already used/);
});

test('one NGO request supports multiple projects and checks the combined project cap', async () => {
  const { service, state } = fixture();
  const requestId = '7a6bb591-1c8e-44d0-8092-8487efb04586';
  const allocations = [
    { projectId: 'project', fundingCategoryId: 'category', amount: 60 },
    { projectId: 'project', fundingCategoryId: 'category-2', amount: 60 },
  ];
  await assert.rejects(service.recordCheckoutBatch('donor', {
    requestId, donations: [{ ...contribution, totalAmount: 120, allocations }],
  }), /remaining project funding goal/);
  const [receipt] = await service.recordCheckoutBatch('donor', {
    requestId, donations: [{ ...contribution, totalAmount: 120, allocations: [
      allocations[0], { projectId: 'project-3', fundingCategoryId: 'other-project-category', amount: 60 },
    ] }],
  });
  assert.equal(receipt.ngo.slug, 'ngo');
  assert.equal(state.receipts[0].allocations.create.length, 2);
});

test('a stale expense review cannot increment utilization', async () => {
  let ledgerWrites = 0;
  const tx = {
    expense: {
      findUnique: async () => ({ status: 'SUBMITTED', evidence: [{ verificationStatus: 'PENDING' }] }),
      updateMany: async () => ({ count: 0 }),
    },
    fundingCategory: { updateMany: async () => { ledgerWrites++; } },
  };
  const service = new ExpensesService({ $transaction: async (fn) => fn(tx) }, { log: async () => {} });
  await assert.rejects(service.verifyExpense('expense', 'admin', { status: 'VERIFIED' }), /already been reviewed/);
  assert.equal(ledgerWrites, 0);
});

test('settlement requires the exact received amount and writes balances only once', async () => {
  const money = (value) => new Prisma.Decimal(value);
  const allocation = { projectId: 'project', fundingCategoryId: 'category', amount: money(10.25) };
  const donation = { id: 'row', status: 'PENDING', donorId: 'donor', ngoId: 'ngo', totalAmount: money(10.25), allocations: [allocation] };
  const project = { id: 'project', ngoId: 'ngo', status: 'ACTIVE', amountRaised: money(0), fundingGoal: money(100), ngo: { verificationStatus: 'VERIFIED' } };
  const category = { id: 'category', project, allocatedAmount: money(0), utilizedAmount: money(0), requiredAmount: money(100) };
  const tx = {
    donation: {
      findUnique: async () => donation,
      findFirst: async ({ where }) => donation.paymentRef === where.paymentRef.equals ? donation : null,
      update: async ({ where, data }) => {
        assert.equal(where.status, donation.status);
        return Object.assign(donation, data);
      },
    },
    project: { update: async ({ data }) => { project.amountRaised = apply(project.amountRaised, data.amountRaised); } },
    fundingCategory: {
      findUnique: async () => category,
      update: async ({ data }) => { category.allocatedAmount = apply(category.allocatedAmount, data.allocatedAmount); },
    },
    donationEvent: { createMany: async () => {} },
    notification: { create: async () => {} },
  };
  function apply(current, change) {
    return change.increment ? current.plus(change.increment) : current.minus(change.decrement);
  }
  const audits = [];
  const api = new DonationsService({ $transaction: async (fn) => fn(tx) },
    { log: async (data, client) => { assert.equal(client, tx); audits.push(data.action); } });
  await assert.rejects(api.reviewDonation('row', 'admin', { status: 'SUCCESS', paymentRef: 'BANK-012', receivedAmount: 10 }),
    /must match/);
  const input = { status: 'SUCCESS', paymentRef: 'BANK-012', receivedAmount: 10.25 };
  await api.reviewDonation('row', 'admin', input);
  await api.reviewDonation('row', 'admin', input);
  await assert.rejects(api.reviewDonation('row', 'admin', { ...input, paymentRef: 'OTHER' }), /different payment reference/);
  assert.equal(project.amountRaised.toFixed(2), '10.25');
  assert.equal(category.allocatedAmount.toFixed(2), '10.25');
  await api.reviewDonation('row', 'admin', { status: 'REFUNDED' });
  await api.reviewDonation('row', 'admin', { status: 'REFUNDED' });
  assert.equal(project.amountRaised.toFixed(2), '0.00');
  assert.equal(category.allocatedAmount.toFixed(2), '0.00');
  assert.deepEqual(audits, ['DONATION_SUCCESS', 'DONATION_REFUNDED']);
});

test('historical payment verification preserves existing ledger balances', async () => {
  const donation = { id: 'legacy', status: 'SUCCESS', recordedById: null, paymentRef: 'old', totalAmount: new Prisma.Decimal(10) };
  const tx = {
    donation: {
      findUnique: async () => ({ ...donation }),
      findFirst: async () => null,
      update: async ({ data }) => Object.assign(donation, data),
    },
    donationEvent: { createMany: async () => {} },
  };
  const actions = [];
  const service = new DonationsService({ $transaction: async (fn) => fn(tx) }, { log: async ({ action }) => actions.push(action) });
  await assert.rejects(service.reviewDonation('legacy', 'admin', { status: 'REFUNDED' }), /Verify the historical payment/);
  const input = { status: 'SUCCESS', paymentRef: 'verified-ref', receivedAmount: 10 };
  await service.reviewDonation('legacy', 'admin', input);
  await service.reviewDonation('legacy', 'admin', input);
  assert.deepEqual(actions, ['VERIFY_HISTORICAL_PAYMENT']);
  assert.equal(donation.recordedById, 'admin');
});

test('managed project lookup scopes NGO users to organizations they administer', async () => {
  const prisma = { project: { findUnique: async ({ where }) => {
    assert.equal(where.id, 'other-project');
    assert.deepEqual(where.ngo.members.some, { userId: 'owner', role: { in: ['OWNER', 'ADMIN'] } });
    return null;
  } } };
  const service = new ProjectsService(prisma, { log: async () => {} });
  await assert.rejects(service.findManagedProject('other-project', 'owner', 'NGO_ADMIN'), /Managed project not found/);
});
