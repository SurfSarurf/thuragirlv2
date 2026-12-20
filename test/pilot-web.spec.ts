// Copy into a disposable backend checkout under test/db; set PILOT_WEB to the frontend checkout.
// TEST_DATABASE_ADMIN_URL points at the local disposable cluster. No SMTP, inbox route or test actor.
import 'reflect-metadata';
import pg from 'pg';
import { first } from './fixtures.js';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Express, Response } from 'express';
import { inject, it } from 'vitest';
import { CompanyRegistry } from '../../src/company/registry.js';
import { AppModule } from '../../src/app.module.js';
import { setUpApp } from '../../src/app.setup.js';
import { CONFIG } from '../../src/config/config.module.js';
import { loadConfig } from '../../src/config/config.js';
import { EicarOnlyScanner, FileScanner } from '../../src/files/scanner.js';
import { FileStorage, MemoryFileStorage } from '../../src/files/storage.js';
import { SAMPLES } from '../samples.js';
import { Mailer, type Email } from '../../src/auth/mailer.js';

import { codeForStep, stepAt } from '../../src/auth/totp.js';
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function fromBase32(text: string): Buffer {
  let bits = '';
  for (const letter of text) bits += BASE32.indexOf(letter).toString(2).padStart(5, '0');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
}

it('pilot owner journey', () => runJourney('pilot'), 90000);
it('registered company lookup and certificate fallback', () => runJourney('dbd'), 90000);

async function runJourney(scenario: 'pilot' | 'dbd') {
  const root = process.env.PILOT_WEB;
  if (!root) throw new Error('Set PILOT_WEB to the local frontend');
  const port = Number(process.env.PILOT_WEB_PORT ?? 58273);
  const origin = 'http://127.0.0.1:' + String(port);
  const outbox: Email[] = [];
  const config = loadConfig({
    NODE_ENV: 'test', DATABASE_URL: inject('appUrl'), DATABASE_AUTH_URL: inject('authUrl'),
    DATABASE_WORKER_URL: inject('workerUrl'), APP_URL: origin,
    FIELD_KEYS: '1:' + Buffer.alloc(32, 7).toString('base64'),
    LOOKUP_KEY: Buffer.alloc(32, 9).toString('base64'),
    S3_BUCKET_WORKING: 'tg-working-test', S3_BUCKET_EVIDENCE: 'tg-evidence-test',
  });
  const storage = new MemoryFileStorage();
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (scenario === 'dbd') {
    builder.overrideProvider(CompanyRegistry).useValue({
      source: 'stand-in',
      lookup(id: string) {
        if (id.startsWith('099')) return Promise.reject(new Error('offline'));
        return Promise.resolve({ nameTh: 'บริษัท จำลอง จำกัด', type: 'limited' });
      },
    });
  }
  const mod = await builder
    .overrideProvider(FileStorage).useValue(storage)
    .overrideProvider(FileScanner).useValue(new EicarOnlyScanner())
    .overrideProvider(CONFIG).useValue(config)
    .overrideProvider(Mailer).useValue({ delivers: true, send(email: Email) { outbox.push(email); return Promise.resolve(); } })
    .compile();
  const app = mod.createNestApplication<NestExpressApplication>();
  app.useLogger(false);
  try {
    setUpApp(app, config);
    const http: Express = app.getHttpAdapter().getInstance();
    const html = readFileSync(root + '/signup/index.html','utf8')
      .replace(/<link [^>]*https:[^>]*>/g, '')
      .replace(/<script src="[^"]*app\.js[^"]*"/, '<script type="module" src="/src/pilot.js"');
    for (const path of ['/', '/signup/', '/verify-email', '/forgot-password', '/reset-password', '/invite']) {
      http.get(path, (_: unknown, res: Response) => res.send(html));
    }
    for (const file of ['src/pilot.js','src/pilot-finance.js','src/pilot-plan.js','assets/app.css','assets/favicon.svg',
      'assets/fonts/anuphan.woff2','assets/fonts/bricolage.woff2','assets/fonts/mitr-500-thai.woff2']) {
      http.get('/' + file, (_: unknown, res: Response) => res.type(file.slice(file.lastIndexOf('.'))).send(readFileSync(root + '/' + file)));
    }
    await app.listen(port, '127.0.0.1');
    const startTrial = async (id:string) => {
      const admin = new pg.Client({connectionString: inject('adminUrl')});
      await admin.connect();
      try {
        const result = await admin.query<{trial_ends_at:Date}>(`
          update subscriptions set first_used_at=now(), trial_ends_at=free_until(now(), interval '14 days')
          where company_id=$1 returning trial_ends_at`,[id]);
        return first(result.rows).trial_ends_at.toISOString();
      } finally { await admin.end(); }
    };
    const journey = createRequire(import.meta.url)(root + '/test/' + scenario + '.cjs') as (
      url: string, mail: Email[], otp: (key: string) => string, files: MemoryFileStorage, image: Buffer, register: (id: string) => Promise<void>, beginTrial: typeof startTrial
    ) => Promise<void>;
    await journey(origin, outbox, (key: string) => codeForStep(fromBase32(key),stepAt(Date.now())),storage,SAMPLES.png,async id => {
      const admin = new pg.Client({ connectionString: inject('adminUrl') });
      await admin.connect();
      try { await admin.query("update companies set registration_state='registered' where id=$1 and registration_state='submitted'",[id]); }
      finally { await admin.end(); }
    }, startTrial);
  } finally { await app.close(); }
}
