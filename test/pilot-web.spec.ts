// Copy into a disposable backend checkout under test/db; set PILOT_WEB to the frontend checkout.
// TEST_DATABASE_ADMIN_URL points at the local disposable cluster. No SMTP, inbox route or test actor.
import 'reflect-metadata';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Response } from 'express';
import { inject, it } from 'vitest';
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

it('pilot owner journey', async () => {
  const root = process.env.PILOT_WEB!;
  const origin = 'http://127.0.0.1:58273';
  const outbox: Email[] = [];
  const config = loadConfig({
    NODE_ENV: 'test', DATABASE_URL: inject('appUrl'), DATABASE_AUTH_URL: inject('authUrl'),
    DATABASE_WORKER_URL: inject('workerUrl'), APP_URL: origin,
    FIELD_KEYS: '1:' + Buffer.alloc(32, 7).toString('base64'),
    LOOKUP_KEY: Buffer.alloc(32, 9).toString('base64'),
    S3_BUCKET_WORKING: 'tg-working-test', S3_BUCKET_EVIDENCE: 'tg-evidence-test',
  });
  const storage = new MemoryFileStorage();
  const mod = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(FileStorage).useValue(storage)
    .overrideProvider(FileScanner).useValue(new EicarOnlyScanner())
    .overrideProvider(CONFIG).useValue(config)
    .overrideProvider(Mailer).useValue({ delivers: true, async send(email: Email) { outbox.push(email); } })
    .compile();
  const app = mod.createNestApplication<NestExpressApplication>({ logger: false });
  try {
    setUpApp(app, config);
    const http = app.getHttpAdapter();
    const html = readFileSync(root + '/signup/index.html','utf8')
      .replace(/<link [^>]*https:[^>]*>/g, '')
      .replace(/<script src="[^"]*app\.js[^"]*"/, '<script type="module" src="/src/pilot.js"');
    for (const path of ['/', '/signup/', '/verify-email', '/forgot-password', '/reset-password', '/invite']) {
      http.get(path, (_: unknown, res: Response) => res.send(html));
    }
    for (const file of ['src/pilot.js','src/pilot-finance.js','assets/app.css','assets/favicon.svg',
      'assets/fonts/anuphan.woff2','assets/fonts/bricolage.woff2','assets/fonts/mitr-500-thai.woff2']) {
      http.get('/' + file, (_: unknown, res: Response) => res.sendFile(root + '/' + file));
    }
    await app.listen(58273, '127.0.0.1');
    await createRequire(import.meta.url)(root + '/test/pilot.cjs')(origin, outbox, (key: string) => codeForStep(fromBase32(key),stepAt(Date.now())),storage,SAMPLES.png);
  } finally { await app.close(); }
}, 90000);
