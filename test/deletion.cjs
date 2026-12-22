const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch(
      engine === chromium && process.env.CHROME
        ? { channel: 'chrome' }
        : engine === webkit && process.env.WEBKIT
          ? { executablePath: process.env.WEBKIT }
          : {},
    );
    try {
      if (process.env.DASHBOARD && process.env.PUBLIC_SITE) {
        for (const fromDashboard of [true, false]) {
          const origin = fromDashboard ? process.env.DASHBOARD : process.env.PUBLIC_SITE;
          const page = await b.newPage({ locale: fromDashboard ? 'en' : 'th', colorScheme: fromDashboard ? 'light' : 'dark' });
          page.setDefaultTimeout(3500);
          await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
          if (fromDashboard) {
            await page.goto(origin + '/dashboard/#/demo');
            await page.click('#b-co');
            await page.getByText('Account settings', { exact: true }).first().click();
            await page.getByText('Security', { exact: true }).first().click();
            await page.getByText('Review account deletion', { exact: true }).click();
            await page.waitForURL(origin + '/web/delete-account/');
          } else await page.goto(origin + '/delete-account/');
          await page.waitForSelector('#review:enabled');
          assert.ok(await page.evaluate(async () => {
            await document.fonts.ready;
            return [...document.images].every(img => img.complete && img.naturalWidth > 0)
              && [...document.fonts].some(font => font.status === 'loaded')
              && [...document.fonts].every(font => font.status !== 'error');
          }));
          console.log(engine.name(),new URL(page.url()).pathname,'logo and fonts ok');
          await page.close();
        }
      }
      for (const [lang, width, mode] of [
        ['en', 1280, 'mixed'],
        ['th', 390, 'mixed'],
        ['en', 320, 'hold'],
        ['th', 390, 'disabled'],
        ['en', 390, 'shared'],
        ['en', 768, 'stale'],
        ['en', 390, 'transfer'],
        ['en', 390, 'mfa'],
        ['en', 390, 'passkey'],
        ['th', 360, 'missing'],
      ]) {
        const p = await b.newPage({
          locale: lang,
          viewport: { width, height: 780 },
          colorScheme: width === 320 ? 'dark' : 'light',
        });
        p.setDefaultTimeout(2000);
        const id = '12345678-1111-4111-8111-123456789012',
          rev = 'a'.repeat(64);
        let deleted = 0, promoted = false, release;
        const waitForAuth = new Promise(resolve => {release=resolve});
        const log = [],
          errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await p.route('**/api/**', async (r) => {
          const path = new URL(r.request().url()).pathname;
          log.push(path);
          let json = { status: 'confirmed' },
            status = 200;
          if (path.endsWith('/me/deletion')) {
            json = {
              proof: mode === 'passkey' ? 'second_step' : 'password',
              enabled: mode !== 'disabled',
              revision: rev,
              heldUntil: mode === 'hold' ? '2026-12-27T00:00:00Z' : null,
              companies: [
                { name: 'Shared Co', id: id.replace(/^1/, '2'), members: 2, role: 'owner', soleOwner: false },
                ...(mode === 'shared' || promoted ? [] : [{ name: 'Sole Co', members: 3, id, soleOwner: true, role: 'owner' }]),
              ],
            };
            if (mode === 'missing') status = 404;
            if (mode === 'mfa') {status = 403; json = {error:{code:'MFA_SETUP_REQUIRED'}};}
          } else if (path.endsWith('/members')) {
            json = {you:{changesRoles:true}, members:[{memberId:id,you:false,role:'staff',email:'person@example.test'}]};
          } else if(path.endsWith('/members/' + id)) {
            assert.equal(r.request().method(),'PATCH');
            assert.deepEqual(r.request().postDataJSON(),{role:'owner'});
            promoted = true;
            json = {memberId:id,role:'owner'};
          } else if(path.endsWith('/passkey/reauth/options')) {
            json = {challenge:'AA'};

          } else if (path.endsWith('/exports')) json = { id, state: 'ready', missing: 0, parts: [{ number: 1 }] };
          else if (path.endsWith('/download')) {
            if (log.filter(item => item === path).length === 1) {
              status = 403;
              json = { error: { code: 'REAUTH_REQUIRED' } };
            } else json = { url: 'https://example.test/books.zip' };
          }
          else if (path === '/api/me') {
            assert.equal(r.request().method(), 'DELETE');
            assert.deepEqual(r.request().postDataJSON(), {
              revision: rev,
              confirm: true,
              closeCompanies: mode === 'shared' ? [] : [id],
            });
            deleted++;
            json = { status: 'deleted' };
            if (mode === 'stale') status = 409;
          }
          if(mode==='transfer' && path.endsWith('/reauth')) await waitForAuth;
          await r.fulfill({ json, status });
        });
        const root = require('node:path').resolve(__dirname, '..', lang === 'th' ? 'web' : 'site/public');
        await p.route('https://mock.test/delete-account/**', (route) => {
          const path = route.request().url().endsWith('.js') ? 'deletion.js' : 'index.html';
          return route.fulfill({ path: root + '/delete-account/' + path });
        });
        await p.route(/^https:\/\/mock\.test\/(img|fonts)\//, (route) =>
          route.fulfill({ path: root + new URL(route.request().url()).pathname }),
        );
        await p.goto('https://mock.test/delete-account/');
        await p.click('#review');
        const dlg = p.getByRole('dialog');
        await dlg.waitFor();
        if (mode === 'mfa') {
          await dlg.getByText(/Set up two-step/).waitFor();
          assert.ok(await p.isDisabled('#confirm'));
        } else if (mode === 'transfer') {
          await p.click('[data-team]');
          await p.selectOption('[data-member]', id);
          await p.fill('#proof','mock');
          assert.ok(await p.isDisabled('[data-promote]'));
          await p.check('[data-approve]');
          await p.click('[data-promote]');
          try {
            assert.ok(await p.isDisabled('[data-member]'));
            assert.ok(await p.isDisabled('[data-approve]'));
          } finally {release();}
          await p.waitForFunction(()=>!document.querySelector('[data-team]') && document.querySelector('#proof'));
          assert.ok(promoted);
          assert.equal(deleted,0);
        } else if (mode === 'missing') {
          await dlg.getByText(/ยังไม่ได้ส่งคำขอ/).waitFor();
          assert.equal(deleted, 0);
        } else {
          await dlg.getByText(/Shared Co/).waitFor();
          assert.ok(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
          if (['hold', 'disabled'].includes(mode)) {
            assert.ok(await p.isDisabled('#confirm'));
            assert.equal(await p.locator('[data-team]').count(),0);
          }
          else {
            if(mode==='passkey'){
              await p.evaluate(() => {
                window.PublicKeyCredential = {parseRequestOptionsFromJSON: options => options};
                Object.defineProperty(navigator,'credentials',{value:{get: async()=>({toJSON:()=>({response:{}})})}});
              });
              await p.check('#passkey');
            } else await p.fill('#proof', 'mock-value');
            if (mode !== 'shared') {
              assert.ok(await p.isDisabled('#confirm'));
              await p.check('#impact article > label > [type=checkbox]');
            }
            if (mode === 'mixed') {
              await p.click('[data-export]');
              await p.click('[data-download]');
              await p.getByText(/Verify again to download|ยืนยันอีกครั้งเพื่อดาวน์โหลด/).waitFor();
              await p.fill('#proof', 'mock-reverify');
              await p.click('[data-download]');
              assert.equal(log.filter(path => path.endsWith('/exports')).length, 1);
              await p.waitForFunction(() => document.querySelector('a[href*="books.zip"]'));
              assert.deepEqual(log.slice(-2).map(item=>item.split('/').at(-1)), ['reauth','download']);
              assert.ok(await p.isEnabled('[data-download]'));
              await p.fill('#proof', 'mock-again');
            }
            await p.click('#confirm');
            await p
              .locator('#notice')
              .getByText(mode === 'stale' ? /Membership changed.*review again/i : /Account deleted|ลบบัญชีแล้ว/)
              .first()
              .waitFor();
            assert.equal(deleted, 1);
            assert.equal(log.at(-2),mode==='passkey'?'/api/auth/passkey/reauth/verify':'/api/auth/reauth');
          }
        }
        assert.deepEqual(errors, []);
        console.log(engine.name(), mode, lang, 'ok');
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
