// Older saved drafts must never refill an exam or send a submission on entry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp } from './server.mjs';

let chromium;
try { ({ chromium } = await import('/opt/homebrew/lib/node_modules/playwright/index.mjs')); } catch { /* no browser available */ }

const fixtures = [
  ['garden', 'garden-mid', 20],
  ['garden', 'garden-all-answered', 20],
  ['library', 'library-mid', 20],
  ['library', 'library-finished-unsent', 20],
  ['physics', 'physics-mid', 27],
  ['physics', 'physics-finished-unsent', 27]
];

for (const [exam, fixture, count] of fixtures) {
  test(`${fixture}: a saved draft is cleared on entry without sending it`, { skip: !chromium && 'Playwright is not installed' }, async () => {
    let mails = 0;
    const env = { RESEND_API_KEY: 'test-key', RESEND_FROM_EMAIL: 'PrepX <test@example.invalid>' };
    const server = createApp({ env, db: null, sendFetch: async () => {
      mails++;
      return Response.json({ id: 'mock' });
    } });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = env.APP_ORIGIN = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      let posts = 0;
      await page.route(url => !url.href.startsWith(origin), route => route.abort());
      page.on('request', request => {
        if (request.method() === 'POST' && request.url().endsWith('/api/submit-exam')) posts++;
      });
      page.on('pageerror', error => errors.push(error.message));
      const draft = readFileSync(new URL(`./test-fixtures/old-drafts/${fixture}.json`, import.meta.url), 'utf8');
      await page.addInitScript(({ key, draft }) => sessionStorage.setItem(key, draft), {
        key: `${exam}-exam-draft-v1`, draft
      });
      await page.goto(`${origin}/${exam}-exam.html?source=inline`);
      await page.locator('#start.active').waitFor();
      assert.equal(await page.locator('#student-name').inputValue(), '');
      assert.equal(await page.locator('#results').isVisible(), false);
      await page.locator('#student-name').fill('Fresh entry QA');
      await page.locator('#begin').click();
      assert.equal(await page.locator('#counter').textContent(), `שאלה 1 מתוך ${count}`);
      assert.equal(await page.locator('#answered').textContent(), '0 תשובות מולאו');
      assert.equal(await page.locator('#choices input:checked').count(), 0);
      for (const field of await page.locator('#question-stage textarea:visible, #number-answer:visible').all()) {
        assert.equal(await field.inputValue(), '');
        assert.equal(await field.isDisabled(), false);
      }
      assert.equal(posts, 0);
      assert.equal(mails, 0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      await new Promise(resolve => server.close(resolve));
    }
  });
}
