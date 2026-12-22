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
      for (const [lang, width, mode] of [
        ['en', 1280, 'mixed'],
        ['th', 390, 'mixed'],
        ['en', 320, 'hold'],
        ['th', 390, 'disabled'],
        ['en', 390, 'shared'],
        ['en', 768, 'stale'],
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
        let deleted = 0;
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
              proof: 'password',
              enabled: mode !== 'disabled',
              revision: rev,
              heldUntil: mode === 'hold' ? '2026-12-27T00:00:00Z' : null,
              companies: [
                { name: 'Shared Co', id: id.replace(/^1/, '2'), members: 2, role: 'owner', soleOwner: false },
                ...(mode === 'shared' ? [] : [{ name: 'Sole Co', members: 3, id, soleOwner: true, role: 'owner' }]),
              ],
            };
            if (mode === 'missing') status = 404;
          } else if (path.endsWith('/exports')) json = { id, state: 'ready', missing: 0, parts: [{ number: 1 }] };
          else if (path.endsWith('/download')) json = { url: 'https://example.test/books.zip' };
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
        if (mode === 'missing') {
          await dlg.getByText(/ยังไม่ได้ส่งคำขอ/).waitFor();
          assert.equal(deleted, 0);
        } else {
          await dlg.getByText(/Shared Co/).waitFor();
          assert.ok(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
          if (['hold', 'disabled'].includes(mode)) assert.ok(await p.isDisabled('#confirm'));
          else {
            await p.fill('#proof', 'mock-value');
            if (mode !== 'shared') {
              assert.ok(await p.isDisabled('#confirm'));
              await p.check('[type=checkbox]');
            }
            if (mode === 'mixed') {
              await p.click('[data-export]');
              await p.click('[data-download]');
              await p.waitForFunction(() => document.querySelector('a[href*="books.zip"]'));
              await p.fill('#proof', 'mock-again');
            }
            await p.click('#confirm');
            await p
              .locator('#notice')
              .getByText(mode === 'stale' ? /Membership changed.*review again/i : /Account deleted|ลบบัญชีแล้ว/)
              .first()
              .waitFor();
            assert.equal(deleted, 1);
            assert.equal(log.at(-2), '/api/auth/reauth');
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
