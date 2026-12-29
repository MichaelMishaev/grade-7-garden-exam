import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createApp } from './server.mjs';
import { extractContent } from './db/extract.mjs';

let chromium;
try { ({ chromium } = await import('/opt/homebrew/lib/node_modules/playwright/index.mjs')); } catch {}

const sharedIds = ['science-bank-01', 'science-bank-03', 'science-bank-07', 'science-bank-10', 'science-bank-13'];
const editions = [
  { examId: 'science-v1-measurements', code: 'SCI-001', file: 'science-measurements-legacy.html',
    total: 15, bankSize: 15, difficulty: [6, 6, 3] },
  { examId: 'science-v2-measurements', code: 'SCI-002', file: 'science-measurements-round.html',
    total: 20, bankSize: 35, difficulty: [8, 8, 4] }
];

function checkedRound(order, edition, byId) {
  assert.equal(order.length, edition.total);
  assert.equal(new Set(order).size, edition.total);
  assert.ok(order.every(id => byId.has(id)));
  const questions = order.map(id => byId.get(id));
  assert.deepEqual(['easy', 'medium', 'hard'].map(level => questions.filter(q => q.difficulty === level).length), edition.difficulty);
  if (edition.total === 20) assert.ok(sharedIds.every(id => order.includes(id)));
}

for (const edition of editions) {
  test(`${edition.code} on mobile: required answers, fresh refresh, auto-finish, send retry, and results`, {
    skip: !chromium && 'global Playwright not available'
  }, async () => {
    const questions = extractContent().questions.filter(q => q.exam_id === edition.examId);
    assert.equal(questions.length, edition.bankSize);
    const byId = new Map(questions.map(q => [q.id, q]));
    const byPrompt = new Map(questions.map(q => [q.prompt, q]));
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
      if (edition.total === 20) {
        const sourceAndSection = '?source=inline#article';
        await page.goto(`${base}/science-measurements-exam.html${sourceAndSection}`);
        await page.waitForURL(`${base}/${edition.file}${sourceAndSection}`);
        assert.match(await page.locator('.time').innerText(), /20 שאלות/);
        await page.goto(base);
        await page.locator('a[href="subject.html?subject=science"]').click();
        const entry = page.locator(`.variant-start[href="${edition.file}"]`);
        assert.match(await entry.locator('xpath=ancestor::details').locator('.variant-meta').innerText(), /20 שאלות/);
        assert.equal(await page.locator(`a[href="${edition.file}#article"]`).count(), 1);
        await entry.click();
      } else {
        await page.goto(`${base}/${edition.file}`);
      }
      const capture = async name => {
        if (edition.total === 20 && process.env.SCIENCE_PREVIEW_SCREENSHOTS) {
          await page.screenshot({ path: join(process.env.SCIENCE_PREVIEW_SCREENSHOTS, `${name}.png`), fullPage: true });
        }
      };
      await capture('science-start');
      const selectedIds = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('science-measurements-round-previous-v1')));
      const begin = page.locator('#begin');
      const studentName = page.locator('#student-name');
      const next = page.locator('#next');
      const title = page.locator('#question-title');
      await page.clock.install({ time: new Date('2026-12-29T10:00:00Z') });
      await page.clock.pauseAt(new Date('2026-12-29T10:01:00Z'));
      await begin.click();
      assert.match(await page.locator('#name-error').innerText(), /יש לכתוב שם/);
      await studentName.fill('Science QA');
      await begin.click();
      const previousRound = edition.total === 20 ? await selectedIds() : null;
      if (previousRound) checkedRound(previousRound, edition, byId);
      const first = byPrompt.get(await title.innerText());
      assert.ok(first, 'first question is from the science bank');
      const choiceLabels = () => page.locator('#choices label').allTextContents();
      const presentedChoices = await choiceLabels();
      if (first.choices) {
        await page.locator(`#choices input[value="${first.correct}"]`).check();
      } else {
        await page.locator('#number-answer').fill(String(first.correct.value));
        await page.locator('#number-answer').press('Enter');
      }
      await next.click();
      await page.locator('#previous').click();
      assert.equal(await title.innerText(), first.prompt);
      assert.deepEqual(await choiceLabels(), presentedChoices);
      if (first.choices) {
        const answeredChoice = page.locator(`#choices input[value="${first.correct}"]`);
        assert.equal(await answeredChoice.isChecked(), true);
        assert.equal(await answeredChoice.isDisabled(), true);
      } else {
        const savedNumber = page.locator('#number-answer');
        assert.equal(await savedNumber.inputValue(), String(first.correct.value));
        assert.equal(await savedNumber.isDisabled(), true);
      }

      await page.reload();
      await begin.waitFor();
      assert.equal(await studentName.inputValue(), '');
      await studentName.fill('Science QA');
      await begin.click();
      assert.match(await page.locator('#answered').innerText(), /^0 /);
      const initial = edition.total === 20 ? await selectedIds() : null;
      if (initial) {
        checkedRound(initial, edition, byId);
        assert.deepEqual(initial.filter(id => previousRound.includes(id)).sort(), sharedIds);
      }
      assert.equal(await page.getByText('סימון לבדיקה חוזרת').count(), 0);
      assert.equal(await page.getByRole('button', { name: 'בדיקת השלמה' }).count(), 0);
      assert.equal(await page.locator('#finish').count(), 0, 'there is no separate finish step');
      assert.equal(requests, 0);

      const wrong = byId.get(edition.total === 20 ? 'science-bank-07' : 'science-measurements-07');
      const displayed = [];
      for (let index = 0; index < edition.total; index++) {
        const q = byPrompt.get(await title.innerText());
        assert.ok(q, 'displayed question is from the bank');
        const { id } = q;
        displayed.push(id);
        if (initial) assert.equal(id, initial[index]);
        assert.equal(await next.isDisabled(), true, `${id} cannot be skipped`);
        const answer = q.type === 'fill' ? page.locator('#number-answer') : page.locator('#choices input').first();
        if (q.type === 'fill') {
          if (id === wrong.id) await capture('science-question');
          assert.equal(await page.locator('#confirm').isDisabled(), true);
          await answer.fill(String(q.correct.value + Number(id === wrong.id)));
          assert.equal(await next.isDisabled(), true, 'a typed answer must be confirmed');
          await answer.press('Enter');
        } else {
          const choices = await choiceLabels();
          assert.deepEqual([...choices].sort(), [...q.choices].sort());
          await page.locator(`#choices input[value="${q.correct}"]`).check();
        }
        assert.equal(await answer.isDisabled(), true);
        assert.equal(await next.isEnabled(), true, 'a confirmed answer permits immediate Next');
        assert.match(await page.locator('#choice-feedback').innerText(), id === wrong.id ? /לא נכון/ : /נכון מאוד/);
        if (index === 1 || (edition.total === 20 && index === edition.total - 1)) {
          await page.clock.runFor(4999);
          assert.equal(await page.locator('#choice-feedback').isVisible(), true);
          assert.equal(await title.innerText(), q.prompt);
          assert.equal(requests, 0);
          await page.clock.runFor(1);
          if (index === 1) assert.match(await page.locator('#counter').innerText(), /שאלה 3 מתוך/);
        } else if (index === 2) {
          await next.click();
          assert.match(await page.locator('#counter').innerText(), /שאלה 4 מתוך/);
          await page.locator('#previous').click();
          await page.clock.runFor(5000);
          assert.equal(await title.innerText(), q.prompt, 'manual navigation cancels the pending advance');
          await next.click();
        } else {
          await next.click();
        }
      }
      checkedRound(displayed, edition, byId);
      const retrySend = page.locator('#send');
      await retrySend.waitFor();
      assert.equal(requests, 1, 'the last confirmed answer triggered submission');
      assert.match(await page.locator('#submission-status').innerText(), /השאירו את העמוד פתוח ונסו שוב/);
      await retrySend.click();
      const results = page.locator('#results.active');
      await results.waitFor();
      const weights = { easy: 1, medium: 1.5, hard: 2 };
      const totalWeight = displayed.reduce((sum, id) => sum + weights[byId.get(id).difficulty], 0);
      const score = Math.round(100 * (totalWeight - weights[wrong.difficulty]) / totalWeight);
      assert.match(await page.locator('#score').innerText(), new RegExp(`${score} מתוך 100`));
      assert.equal(await page.locator('#explanations details').count(), edition.total);
      const correction = page.locator(`[data-question-id="${wrong.id}"]`);
      await correction.locator('summary').click();
      assert.match(await correction.innerText(), new RegExp(`${wrong.correct.value} ${wrong.correct.unit}`));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
      await capture('science-results');
      assert.equal(await retrySend.isVisible(), false);
      assert.equal(requests, 2);
      assert.equal(emails.length, 1);
      assert.ok(emails[0].subject.includes(edition.code));

      if (edition.total === 20) {
        await page.locator('#retry').click();
        await begin.waitFor();
        await studentName.fill('Science QA');
        await begin.click();
        const retake = await selectedIds();
        checkedRound(retake, edition, byId);
        assert.deepEqual(retake.filter(id => initial.includes(id)).sort(), sharedIds);
        assert.match(await page.locator('#answered').innerText(), /^0 /);
        assert.equal(await next.isDisabled(), true);
      }
      await page.reload();
      await begin.waitFor();
      assert.equal(await studentName.inputValue(), '');
      assert.equal(requests, 2, 'refresh does not send a second submission');
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await new Promise(resolve => server.close(resolve));
    }
  });
}
