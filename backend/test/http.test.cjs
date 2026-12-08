require('reflect-metadata');
require('ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { NestFactory } = require('@nestjs/core');
const { Module, ValidationPipe } = require('@nestjs/common');
const { DonationsController } = require('../src/donations/donations.controller');
const { DonationsService } = require('../src/donations/donations.service');
const { JwtAuthGuard } = require('../src/common/guards/jwt-auth.guard');

test('contribution HTTP routes validate batches and deny settlement to donors', async () => {
  let submissions = 0;
  class FixtureModule {}
  Module({
    controllers: [DonationsController],
    providers: [{
      provide: DonationsService,
      useValue: { recordCheckoutBatch: async () => { submissions++; return []; } },
    }],
  })(FixtureModule);
  const http = await NestFactory.create(FixtureModule, { logger: false });
  try {
    // Use the production role guard with a local identity fixture.
    JwtAuthGuard.prototype.canActivate = (context) => {
      context.switchToHttp().getRequest().user = { userId: 'donor', role: 'DONOR' };
      return true;
    };
    http.setGlobalPrefix('api');
    http.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await http.listen(0, '127.0.0.1');
    const base = await http.getUrl();
    const response = await fetch(`${base}/api/donations/checkout/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: 'invalid', donations: [] }),
    });
    assert.equal(response.status, 400);
    assert.equal(submissions, 0);
    const denied = await fetch(`${base}/api/donations/test/settlement`, { method: 'PATCH' });
    assert.equal(denied.status, 403);
  } finally {
    delete JwtAuthGuard.prototype.canActivate;
    await http.close();
  }
});
