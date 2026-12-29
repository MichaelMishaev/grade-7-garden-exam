import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import './test-fixtures/use-fake-rubrics.mjs';
import './quiz-core.js';
import { createApp } from './server.mjs';
let chromium;
try { ({ chromium } = await import('/opt/homebrew/lib/node_modules/playwright/index.mjs')); } catch {}
const source = readFileSync(new URL('./bible-exam.js', import.meta.url), 'utf8');
const questions = JSON.parse(JSON.stringify(runInNewContext(source.slice(source.indexOf('const questions'), source.indexOf('const $')) + '\nquestions;')));

test('Bible mobile: local entry, required name, locks, fresh entry after reload, review, failed send, retry and read-only completion', { skip: !chromium && 'global Playwright not available' }, async () => {
  let tries = 0; const emails = [];
  let partialId;
  const correction = 'תיקון סינתטי לתשובה שנבדקה.';
  const env = { OPENAI_API_KEY: 'mock-ai', RESEND_RPS: '1000', RESEND_API_KEY: 'mock', RESEND_FROM_EMAIL: 'qa@example.invalid' };
  const aiRequests = [];
  const server = createApp({ env, db: null, aiFetch: async (_url, init) => {
    const body = JSON.parse(init.body);
    const document = JSON.parse(body.messages[1].content.slice(body.messages[1].content.indexOf('\n') + 1));
    aiRequests.push(document);
    return Response.json({ choices: [{ message: { content: JSON.stringify({ conclusion: 'זיהיתם את הרעיון המרכזי. בפעם הבאה הוסיפו דוגמה מהטקסט.', results: document.questions.map(q => ({ questionId: q.questionId, score: q.questionId === partialId ? q.maxScore - 2 : q.maxScore, reason: 'בדיקת תרגול', correction: q.questionId === partialId ? correction : '' })) }) } }] });
  }, sendFetch: async (url, init) => {
    if (++tries === 1) return Response.json({}, { status: 422 });
    emails.push(JSON.parse(init.body)); return Response.json({ id: 'mock-bible' });
  }});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = env.APP_ORIGIN = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.route('https://hitech.agnon.online/**', route => route.abort());
    await page.goto(base);
    await page.locator('.exam-list a[href="subject.html?subject=bible"]').click();
    await page.locator('.variant-start').waitFor();
    assert.match(await page.locator('.variant-meta').innerText(), /19\.11/);
    assert.equal(await page.locator('.reference-link').getAttribute('href'), 'bible-exam.html#article');
    await page.locator('.variant-start').click();
    await page.clock.install();
    await page.locator('#begin').click();
    assert.match(await page.locator('#name-error').innerText(), /יש לכתוב שם/);
    await page.locator('#student-name').fill('QA Bible');
    await page.locator('#begin').click();
    await page.locator('#question-stage.active').waitFor();
    const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('bible-exam-draft-v1')));
    const oldRound = await draft();
    await page.reload();
    assert.equal(await page.locator('#student-name').inputValue(), '');
    await page.locator('#student-name').fill('QA Bible');
    await page.locator('#begin').click();
    assert.equal(await page.locator('#counter').textContent(), 'שאלה 1 מתוך 20');
    assert.equal(await page.locator('#answered').textContent(), '0 תשובות מולאו');
    const initial = await draft();
    assert.notDeepEqual(initial.order, oldRound.order);
    const picked = initial.order.map(id => questions.find(q => q.id === id));
    const openQuestions = picked.filter(q => q.type === 'open');
    partialId = openQuestions[0].id;
    const wrongQuestion = picked.find(q => q.type === 'mcq' || q.type === 'truefalse');
    for (let i = 0; i < picked.length; i++) {
      const q = picked[i];
      if (q.type === 'open') {
        await page.locator('#answer').fill('תשובה סינתטית לבדיקת הממשק');
        await page.locator('#confirm').click();
        assert.equal(await page.locator('#answer').isDisabled(), true);
      } else if (q.type === 'checkbox') {
        assert.equal(await page.locator('#confirm').isDisabled(), true);
        for (const index of q.correct) await page.locator(`#choices input[value="${index}"]`).check();
        await page.locator('#confirm').click();
        assert.equal(await page.locator('#choices input').first().isDisabled(), true);
        assert.match(await page.locator('#choice-feedback').innerText(), /נכון מאוד/);
      } else {
        const index = q.id === wrongQuestion.id ? (q.correct + 1) % q.choices.length : q.correct;
        await page.locator(`#choices input[value="${index}"]`).check();
        assert.equal(await page.locator('#choices input').first().isDisabled(), true);
        assert.match(await page.locator('#choice-feedback').innerText(), q.id === wrongQuestion.id ? /לא נכון/ : /נכון מאוד/);
      }
      await page.clock.fastForward(1501);
      if (i === 0) {
        await page.locator('#previous').click();
        if (q.type === 'open') assert.equal(await page.locator('#answer').isDisabled(), true);
        else assert.equal(await page.locator('#choices input').first().isDisabled(), true);
        assert.equal((await draft()).startedAt, initial.startedAt);
        assert.deepEqual((await draft()).order, initial.order);
        await page.locator('#review-button').click(); await page.locator('#finish').click();
        assert.match(await page.locator('#review-error').innerText(), /יש להשלים/);
        await page.locator('#back-to-questions').click(); await page.locator('#next').click();
      }
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('#finish').click();
    await page.locator('#send:visible').waitFor();
    assert.equal((await draft()).sent, false);
    assert.equal(await page.locator('#results').isVisible(), false);
    await page.locator('#send').click();
    await page.locator('#done-banner:visible').waitFor();
    assert.equal((await draft()).sent, true);
    assert.equal(emails.length, 1);
    assert.match(emails[0].subject, /BIB-001/);
    assert.match(emails[0].text, /20\./);
    assert.match(emails[0].text, /ציון כולל \(כולל בדיקת AI\): \d+ מתוך 100/);
    assert.doesNotMatch(emails[0].html, /ממתינה לבדיקת המורה/);
    assert.doesNotMatch(JSON.stringify(aiRequests), /QA Bible/);
    assert.equal(aiRequests.length, 2, 'each submit attempt grades all open questions');
    assert.deepEqual(aiRequests[0].questions.map(q => q.questionId).sort(), openQuestions.map(q => q.id).sort());
    const fractions = Object.fromEntries(picked.map(q => [q.id, Number(q.id !== wrongQuestion.id)]));
    const auto = QuizCore.scoreQuiz(picked, fractions).earned;
    const ai = Math.round(aiRequests[0].questions.reduce((sum, q) => {
      const mark = q.questionId === partialId ? Math.round((q.maxScore - 2) * 2) / 2 : q.maxScore;
      return sum + mark;
    }, 0));
    assert.match(await page.locator('#score').innerText(), new RegExp(`${auto + ai} מתוך 100`));
    assert.match(await page.locator('#ai-conclusion').innerText(), /הוסיפו דוגמה מהטקסט/);
    assert.equal(await page.locator('#send').isVisible(), false);
    assert.equal(await page.locator('#finish').isVisible(), false);
    assert.equal(await page.locator('#explanations details').count(), 20);
    const url = page.url();
    const openCard = page.locator(`[data-question-id="${partialId}"]`);
    assert.equal(await openCard.locator('p').first().isVisible(), false);
    await openCard.locator('summary').press('Enter');
    assert.match(await openCard.innerText(), /התשובה שלי: תשובה סינתטית/);
    assert.ok((await openCard.innerText()).includes(correction));
    const wrongChoice = page.locator(`[data-question-id="${wrongQuestion.id}"]`);
    await wrongChoice.locator('summary').click();
    assert.ok((await wrongChoice.innerText()).includes(wrongQuestion.choices[wrongQuestion.correct]));
    if (openQuestions.length > 1) {
      const fullCredit = page.locator(`[data-question-id="${openQuestions[1].id}"]`);
      await fullCredit.locator('summary').click();
      assert.doesNotMatch(await fullCredit.innerText(), /תשובה נכונה לפי בדיקת/);
    }
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.reload();
    await page.locator('#start.active').waitFor();
    assert.equal(await page.locator('#student-name').inputValue(), '');
    assert.equal(await page.locator('#results').isVisible(), false);
    assert.equal(tries, 2, 'reload never resends');
    assert.equal(await page.locator('#question-stage').isVisible(), false);
    assert.deepEqual(errors, []);
    const library = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await library.goto(base + '/library-exam.html?source=inline');
    const stages = page => page.locator('.stage').evaluateAll(nodes => nodes.map(el => el.id));
    assert.deepEqual(await stages(page), await stages(library));
    await page.goto(base + '/thanks.html');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('bible-exam-draft-v1')), null);
  } finally {
    await browser.close(); await new Promise(resolve => server.close(resolve));
  }
});
