import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createApp } from './server.mjs';
import { extractContent } from './db/extract.mjs';

let chromium;
try { ({ chromium } = await import('/opt/homebrew/lib/node_modules/playwright/index.mjs')); } catch {}

test('Science exam on mobile: catalog, numeric and radio answers, draft, retry, and final summary', {
  skip: !chromium && 'global Playwright not available'
}, async () => {
  const questions = extractContent().questions.filter(q => q.exam_id === 'science-v1-measurements');
  const byId = new Map(questions.map(q => [q.id, q]));
  assert.deepEqual(questions.map(q => q.difficulty), [
    ...Array(6).fill('easy'), ...Array(6).fill('medium'), ...Array(3).fill('hard')
  ]);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(questions, q => q.type)).map(([type, group]) => [type, group.length])),
    { mcq: 7, truefalse: 4, fill: 4 });

  let requests = 0;
  const emails = [];
  const env = { RESEND_API_KEY: 'mock', RESEND_FROM_EMAIL: 'qa@example.invalid', RESEND_RPS: '1000' };
  const server = createApp({
    env,
    db: null,
    aiFetch: async () => assert.fail('This exam only has automatically graded answers'),
    sendFetch: async (_url, init) => {
      if (++requests === 1) return Response.json({}, { status: 422 });
      emails.push(JSON.parse(init.body));
      return Response.json({ id: 'science-qa' });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = env.APP_ORIGIN = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.goto(base);
    await page.locator('a[href="subject.html?subject=science"]').click();
    assert.equal(await page.locator('.variant-meta').innerText(), '15 שאלות');
    assert.equal(await page.locator('a[href="science-measurements-exam.html#article"]').count(), 1);
    await page.locator('.variant-start').click();
    const capture = async name => {
      if (process.env.SCIENCE_PREVIEW_SCREENSHOTS) {
        await page.screenshot({ path: join(process.env.SCIENCE_PREVIEW_SCREENSHOTS, `${name}.png`), fullPage: true });
      }
    };
    await capture('science-start');
    await page.clock.install({ time: new Date('2026-12-29T10:00:00Z') });
    await page.clock.pauseAt(new Date('2026-12-29T10:01:00Z'));
    await page.locator('#begin').click();
    assert.match(await page.locator('#name-error').innerText(), /יש לכתוב שם/);
    await page.locator('#student-name').fill('Science QA');
    await page.locator('#begin').click();
    const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('science-measurements-exam-draft-v1')));
    const initial = await draft();
    assert.equal(await page.locator('#question-stage').getByText('סימון לבדיקה חוזרת').count(), 0);
    assert.equal(await page.getByRole('button', { name: 'בדיקת השלמה' }).count(), 0);
    for (const _ of initial.order) await page.locator('#next').click();
    await page.locator('#finish').click();
    assert.match(await page.locator('#review-error').innerText(), /יש להשלים/);
    assert.equal(requests, 0);
    await page.locator('#back-to-questions').click();
    for (const _ of initial.order.slice(1)) await page.locator('#previous').click();
    const wrongId = questions.find(q => q.type === 'fill').id;
    for (const [index, id] of initial.order.entries()) {
      const q = byId.get(id);
      assert.equal(await page.locator('#question-title').innerText(), q.prompt);
      if (q.type === 'fill') {
        if (id === wrongId) await capture('science-question');
        assert.equal(await page.locator('#confirm').isDisabled(), true);
        await page.locator('#number-answer').fill(String(q.correct.value + Number(id === wrongId)));
        await page.locator('#number-answer').press('Enter');
        assert.equal(await page.locator('#number-answer').isDisabled(), true);
      } else {
        await page.locator(`#choices input[value="${q.correct}"]`).check();
        assert.equal(await page.locator('#choices input').first().isDisabled(), true);
      }
      assert.match(await page.locator('#choice-feedback').innerText(), id === wrongId ? /לא נכון/ : /נכון מאוד/);
      if (index === 0) {
        await page.reload();
        await page.locator('#begin').click();
        assert.equal((await draft()).startedAt, initial.startedAt);
        assert.deepEqual((await draft()).choiceOrders, initial.choiceOrders);
        assert.equal(await page.locator(q.type === 'fill' ? '#number-answer' : '#choices input').first().isDisabled(), true);
        await page.locator('#next').click();
      } else if (index === 1) {
        await page.clock.runFor(4999);
        assert.equal(await page.locator('#choice-feedback').isVisible(), true);
        assert.equal(await page.locator('#question-title').innerText(), q.prompt);
        await page.clock.runFor(1);
        assert.equal(await page.locator('#question-title').innerText(), byId.get(initial.order[index + 1]).prompt);
      } else if (index === 2) {
        await page.locator('#next').click();
        assert.equal(await page.locator('#question-title').innerText(), byId.get(initial.order[index + 1]).prompt);
        await page.locator('#previous').click();
        await page.clock.runFor(5000);
        assert.equal(await page.locator('#question-title').innerText(), q.prompt, 'manual navigation cancels the pending advance');
        await page.locator('#next').click();
      } else {
        await page.clock.runFor(5000);
      }
    }
    await page.locator('#finish').click();
    await page.locator('#send').waitFor();
    assert.match(await page.locator('#submission-status').innerText(), /הטיוטה נשמרה/);
    await page.locator('#send').click();
    await page.locator('#results.active').waitFor();
    assert.match(await page.locator('#score').innerText(), /93 מתוך 100/);
    assert.equal(await page.locator('#explanations details').count(), 15);
    const wrong = page.locator(`[data-question-id="${wrongId}"]`);
    await wrong.locator('summary').click();
    assert.match(await wrong.innerText(), /התשובה הנכונה: 2000 גרם/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await capture('science-results');
    await page.reload();
    await page.locator('#results.active').waitFor();
    assert.equal(await page.locator('#send').isVisible(), false);
    assert.equal(requests, 2);
    assert.equal(emails.length, 1);
    assert.match(emails[0].subject, /SCI-001/);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
