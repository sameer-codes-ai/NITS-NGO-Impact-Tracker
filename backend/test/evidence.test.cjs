require('reflect-metadata');
require('ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EvidenceStorageService } = require('../src/expenses/evidence-storage.service');
const { ExpensesService } = require('../src/expenses/expenses.service');

test('evidence file validation rejects empty, oversized, and unsupported uploads before storage', async () => {
  const storage = new EvidenceStorageService();
  await assert.rejects(storage.upload('expense', undefined), /no larger than 5 MB/);
  await assert.rejects(storage.upload('expense', { buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }), /no larger than 5 MB/);
  await assert.rejects(storage.upload('expense', { buffer: Buffer.from('<svg>') }), /PDF, JPEG, or PNG/);
  await assert.rejects(storage.download('storage:../../outside.pdf'), /Evidence file not found/);
});

test('evidence downloads require a published and verified expense or a managed NGO project', async () => {
  const queries = [];
  const service = new ExpensesService({ evidence: { findFirst: async ({ where }) => {
    queries.push(where);
    return null;
  } } }, {});
  await assert.rejects(service.findEvidenceReference('proof'), /Evidence file not found/);
  assert.equal(queries[0].verificationStatus, 'VERIFIED');
  assert.equal(queries[0].expense.status, 'VERIFIED');
  assert.equal(queries[0].expense.project.ngo.verificationStatus, 'VERIFIED');
  await assert.rejects(service.findEvidenceReference('proof', { userId: 'staff', role: 'NGO_ADMIN' }), /Evidence file not found/);
  assert.equal(queries[1].expense.project.ngo.members.some.userId, 'staff');
});

test('valid evidence is sent to a private bucket and exposed only as a download', async (context) => {
  const storage = new EvidenceStorageService();
  context.mock.method(storage, 'configuration', () => ({
    base: 'https://storage.example.test/storage/v1', bucket: 'private-evidence', key: 'test-key',
  }));
  const pdf = Buffer.from('%PDF-1.4\n');
  const requests = [];
  context.mock.method(global, 'fetch', async (url, options) => {
    requests.push({ url, options });
    if (url.includes('/bucket/')) {
      return Response.json({ public: false, file_size_limit: 5242880, allowed_mime_types: ['application/pdf', 'image/jpeg', 'image/png'] });
    }
    return new Response(pdf);
  });
  const stored = await storage.upload('expense', { buffer: pdf });
  const retry = await storage.upload('expense', { buffer: pdf });
  assert.equal(stored.url, retry.url);
  assert.match(stored.url, /^storage:expenses\/[0-9a-f]{64}\.pdf$/);
  assert.match(requests[0].url, /\/bucket\/private-evidence$/);
  assert.equal(requests[1].options.method, 'POST');
  assert.equal(requests[1].options.headers['Content-Type'], 'application/pdf');
  assert.equal(requests[1].options.redirect, 'error');
  const download = await storage.download(stored.url);
  assert.match(requests[5].url, /\/object\/authenticated\/private-evidence\/expenses\//);
  assert.equal(download.getHeaders().disposition, 'attachment; filename="evidence.pdf"');
  assert.equal(download.getHeaders().type, 'application/octet-stream');
});

test('a public evidence bucket is rejected before the upload', async (context) => {
  const storage = new EvidenceStorageService();
  context.mock.method(storage, 'configuration', () => ({
    base: 'https://storage.example.test/storage/v1', bucket: 'public-evidence', key: 'test-key',
  }));
  const fetch = context.mock.method(global, 'fetch', async () => Response.json({ public: true }));
  await assert.rejects(storage.upload('expense', { buffer: Buffer.from('%PDF-1.4\n') }), /must use a private bucket/);
  assert.equal(fetch.mock.callCount(), 1);
});
