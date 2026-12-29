// The per-exam table in server.mjs: physics (exam: 'physics-v1-assessment', 27 answers) goes through the same endpoint,
// Resend account, sender, teacher, limits and origin rules as garden/library; payloads without `exam` are unchanged
// byte for byte (legacy-email-snapshots.json was recorded from the code before the table existed). Resend is mocked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp, exams } from './server.mjs';
import { renderExamEmail } from './email-template.mjs';
import { extractContent } from './db/extract.mjs';
import { plainText } from './db/submissions.mjs';
import { legacyPayloads, renderCalls } from './test-fixtures/legacy-email-inputs.mjs';

const snapshots = JSON.parse(readFileSync(new URL('./test-fixtures/legacy-email-snapshots.json', import.meta.url), 'utf8'));
const origin = 'https://hitech.agnon.online';
const env = { RESEND_RPS: '1000', NODE_ENV: 'production', RESEND_API_KEY: 'test-secret', RESEND_FROM_EMAIL: 'PrepX <exams@netanya.club>' };

const physicsRows = extractContent().questions.filter((q) => q.exam_id === 'physics-v1-assessment');
// What physics-exam.js sends: plain-text prompt, the answer, and `correct` on choice/numeric tasks.
const physicsPayload = (name = 'תלמידת פיזיקה <i>') => ({
  exam: 'physics-v1-assessment', name, startedAt: '2026-12-30T08:00:00.000Z', finishedAt: '2026-12-30T08:40:00.000Z',
  score: { earned: 52, pending: 26 }, // ignored by the server: it computes the score itself
  // An honest page: every 4th task (from the 2nd) is answered wrongly and marked ✕, the others are right and marked ✓.
  answers: physicsRows.map((q, i) => {
    const wrong = i % 4 === 1;
    return {
      question: plainText(q.prompt),
      answer: q.type === 'mcq' ? q.choices[wrong ? (q.correct + 1) % q.choices.length : q.correct]
        : q.type === 'fill' ? `${wrong ? q.correct.value + 1 : q.correct.value}\nדרך חישוב: חישוב <b>${i}</b>` : 'הסבר כתוב',
      ...(q.type === 'open' ? {} : { correct: !wrong })
    };
  })
});
// The partial score an honest page would show: QuizCore over the same rows and verdicts.
const honestScore = (payload) => globalThis.QuizCore.scoreQuiz(physicsRows,
  Object.fromEntries(physicsRows.map((q, i) => [q.id, payload.answers[i].correct ? 1 : 0])));

async function withServer(run, options = {}) {
  const calls = [];
  const stored = [];
  const db = options.db === null ? null : { flags: { write: true, read: false }, storeSubmission: async (s) => { stored.push(s); return 1; }, markEmail: async () => {} };
  const server = createApp({ sleep: async () => {}, env, db, sendFetch: async (url, config) => {
    calls.push({ url, ...config, body: JSON.parse(config.body) });
    return new Response(JSON.stringify({ id: 'test-email-id' }), { status: 200 });
  }, ...options, ...(options.db === null ? { db: null } : {}) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/submit-exam`;
  const submit = (body, headers = {}) => fetch(url, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  try { await run({ calls, submit, stored }); } finally { await new Promise((resolve) => server.close(resolve)); }
}

test('garden/library payloads (no exam field) produce byte-identical Resend requests to the original code', () => withServer(async ({ submit, calls }) => {
  for (const [i, payload] of legacyPayloads.entries()) {
    const before = calls.length;
    const response = await submit(payload);
    const expected = snapshots.requests[i];
    assert.equal(response.status, expected.status, `payload ${i}`);
    assert.deepEqual(await response.json(), expected.response, `payload ${i}`);
    const call = calls.length > before ? calls.at(-1) : null;
    assert.deepEqual(call && { url: call.url, headers: call.headers, body: call.body }, expected.call, `payload ${i}`);
  }
}, { db: null }));

test('renderExamEmail with the original signature is byte-identical to the original template', () => {
  renderCalls.forEach((call, i) => assert.equal(renderExamEmail(call), snapshots.renders[i]));
});

test('physics: 27 answers are emailed once, with the same Resend key, sender and teacher as garden', () => withServer(async ({ submit, calls }) => {
  assert.equal((await submit(legacyPayloads[0])).status, 200);
  // The finish time is the server's clock, not the page's: a started-40-minutes-ago exam lasts 40 minutes even if the
  // page claims it finished in 2020 (docs/TESTING.md §6).
  const response = await submit({ ...physicsPayload(), startedAt: new Date(Date.now() - 40 * 60000).toISOString(), finishedAt: '2020-01-01T00:00:00.000Z' });
  assert.equal(response.status, 200);
  // Table exams also report the AI grading outcome; this payload has no open questions, so it is 'none'.
  // With database writes on it also returns `submissionRef`, the dedupe key (64 hex characters) for /api/grade-open.
  const body = await response.json();
  assert.match(body.submissionRef, /^[0-9a-f]{64}$/);
  assert.deepEqual(body, { success: true, grading: { status: 'none', scores: {} }, submissionRef: body.submissionRef });
  assert.equal(calls.length, 2);
  const [garden, physics] = calls;
  assert.equal(physics.url, 'https://api.resend.com/emails');
  assert.equal(physics.headers.Authorization, garden.headers.Authorization);
  assert.equal(physics.headers.Authorization, 'Bearer test-secret');
  assert.equal(physics.body.from, garden.body.from);
  assert.deepEqual(physics.body.to, garden.body.to);
  assert.deepEqual(physics.body.to, ['345287@gmail.com']);
  assert.equal(physics.body.subject, 'תשובות למשימת הערכה במדידות - פיזיקה - כיתה ז׳ · PHY-001');
  assert.notEqual(physics.body.subject, garden.body.subject);
  const { text, html } = physics.body;
  assert.match(text, /^מבחן: PHY-001\nשם התלמיד\/ה: תלמידת פיזיקה <i>\n/);
  assert.match(text, /משך: 40 דקות/);
  const { earned, pending } = honestScore(physicsPayload());
  assert.match(text, new RegExp(`ציון חלקי: ${earned} מתוך ${100 - pending} · ${pending} נקודות ממתינות לבדיקה בשאלות פתוחות`));
  assert.doesNotMatch(text, /הדפדפן דיווח/); // an honest page produces no mismatch lines
  assert.match(text, /\n27\. /);
  assert.match(text, /1\. ✓ תלמידים מכינים תערוכה/);
  assert.match(text, /2\. ✕ /);
  assert.match(text, /\n6\. שני תלמידים דיווחו/); // written task: no mark in the text part
  assert.match(text, /\n   325\n   דרך חישוב: חישוב <b>11<\/b>/); // student text is indented in the plain-text part
  assert.match(html, /<h1[^>]*>תשובות למשימת הערכה במדידות<\/h1>/);
  assert.match(html, /פיזיקה · כיתה ז׳2 · שי עגנון, נתניה/);
  assert.doesNotMatch(html, /הבנת הנקרא/);
  assert.equal(html.match(/✎ ממתינה לבדיקת המורה/g).length, 7);
  assert.equal(html.match(/✓ נכון|✕ שגוי/g).length, 20);
  assert.match(html, /תלמידת פיזיקה &lt;i&gt;/);
  assert.match(html, /חישוב &lt;b&gt;11&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<b>11/);
  assert.match(html, /https:\/\/hitech\.agnon\.online\/assets\/branding\/prepx-logo\.png/);
}));

test('physics needs exactly 27 answers; a payload without exam still needs exactly 20', () => withServer(async ({ submit, calls }) => {
  const physics = physicsPayload();
  for (const answers of [physics.answers.slice(1), [...physics.answers, physics.answers[0]], physics.answers.slice(0, 20)]) {
    const response = await submit({ ...physics, answers });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'Name and all 27 answers are required' });
  }
  const { exam, ...noExam } = physics;
  const response = await submit(noExam);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Name and all 20 answers are required' });
  assert.equal((await submit({ ...physics, name: ' ' })).status, 400);
  assert.equal(calls.length, 0);
}));

test('unknown exam values are rejected before anything is sent', () => withServer(async ({ submit, calls }) => {
  for (const exam of ['nope', '', null, 5, true, ['physics-v1-assessment'], {}, '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'hebrew-v3-nothing']) {
    const response = await submit({ ...legacyPayloads[1], exam });
    assert.equal(response.status, 400, JSON.stringify(exam));
    assert.deepEqual(await response.json(), { error: 'Unknown exam' });
  }
  assert.equal(calls.length, 0);
  assert.deepEqual(Object.keys(exams), ['hebrew-v1-garden', 'hebrew-v2-library', 'physics-v1-assessment', 'bible-v1-samuel', 'science-v1-measurements', 'science-v2-measurements', 'english-v1-practice']);
}));

test('physics idempotency key is stable per payload, per student, and never equal to the garden key', () => withServer(async ({ submit, calls }) => {
  const physics = physicsPayload();
  await submit(physics); await submit(physics);
  await submit(physicsPayload('תלמיד אחר'));
  const { exam, ...same } = physics;
  await submit({ ...same, answers: same.answers.slice(0, 20) }); // the same content without exam: the garden rules
  const keys = calls.map((c) => c.headers['Idempotency-Key']);
  assert.equal(keys[0], keys[1]);
  assert.match(keys[0], /^physics-exam\/[0-9a-f]{64}$/);
  assert.notEqual(keys[0], keys[2]);
  assert.match(keys[3], /^garden-exam\/[0-9a-f]{64}$/);
  assert.notEqual(keys[0].split('/')[1], keys[3].split('/')[1]);
}));

test('physics follows the same origin, content-type, size, config and rate-limit rules', async () => {
  await withServer(async ({ submit, calls }) => {
    assert.equal((await submit(physicsPayload(), { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await submit(physicsPayload(), { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await submit({ ...physicsPayload(), name: 'x'.repeat(250001) })).status, 413);
    assert.equal(calls.length, 0);
    for (let i = 0; i < 150; i++) assert.equal((await submit(i % 2 ? physicsPayload() : legacyPayloads[1])).status, 200);
    assert.equal((await submit(physicsPayload())).status, 429); // one shared per-client budget (150 an hour) for every exam
  });
  await withServer(async ({ submit, calls }) => {
    assert.equal((await submit(physicsPayload())).status, 503);
    assert.equal(calls.length, 0);
  }, { env: {} });
});

test('physics submissions reach the database layer with their exam id; garden ones without it', () => withServer(async ({ submit, stored }) => {
  await submit(physicsPayload());
  await submit(legacyPayloads[1]);
  assert.equal(stored[0].examId, 'physics-v1-assessment');
  assert.equal(stored[0].answers.length, 27);
  assert.equal(stored[0].answers[0].correct, true);
  assert.equal('examId' in stored[1], false);
}));

test('physics email render: title, subtitle, marks, pending labels and escaping', () => {
  const html = renderExamEmail({
    name: 'א', origin: 'https://hitech.agnon.online', title: 'כותרת <x>', subtitle: 'משנה & co', markPending: true,
    answers: [{ question: 'q1', answer: 'a', correct: true }, { question: 'q2', answer: 'b', correct: false }, { question: 'q3', answer: 'c' }]
  });
  assert.match(html, /<h1[^>]*>כותרת &lt;x&gt;<\/h1><p[^>]*>משנה &amp; co<\/p>/);
  assert.match(html, /שאלה 1 · <span style="color:#2b8a3e;">✓ נכון<\/span>/);
  assert.match(html, /שאלה 2 · <span style="color:#c92a2a;">✕ שגוי<\/span>/);
  assert.match(html, /שאלה 3 · <span style="color:#1587c2;">✎ ממתינה לבדיקת המורה<\/span>/);
  assert.doesNotMatch(renderExamEmail({ name: 'א', origin: 'x', answers: [{ question: 'q', answer: 'a' }] }), /ממתינה/);
});

// docs/TESTING.md §1, §6, §8: permanent test codes, attempt numbers, and the full email content.
test('every table exam has a unique permanent code, shown in the subject, the text and the html with the attempt number', () => withServer(async ({ submit, calls }) => {
  assert.deepEqual(Object.fromEntries(Object.entries(exams).map(([id, e]) => [id, e.code])),
    { 'hebrew-v1-garden': 'HEB-001', 'hebrew-v2-library': 'HEB-002', 'physics-v1-assessment': 'PHY-001', 'english-v1-practice': 'ENG-001', 'bible-v1-samuel': 'BIB-001', 'science-v1-measurements': 'SCI-001', 'science-v2-measurements': 'SCI-002' });
  assert.equal(new Set(Object.values(exams).map((e) => e.code)).size, Object.keys(exams).length);
  const library = { ...legacyPayloads[1], exam: 'hebrew-v2-library', attempt: 3 };
  assert.equal((await submit(library)).status, 200);
  const { subject, text, html } = calls[0].body;
  assert.match(subject, /· HEB-002 · ניסיון 3$/);
  assert.match(text, /^מבחן: HEB-002 · ניסיון 3\n/);
  assert.match(html, />HEB-002 · ניסיון 3</);
  assert.equal((await submit({ ...library, exam: 'hebrew-v1-garden', attempt: undefined })).status, 200);
  assert.match(calls[1].body.subject, /· HEB-001$/);
}, { db: null }));

test('attempt number: a retaken exam with identical answers is emailed again; the same attempt sent twice is not', () => withServer(async ({ submit, calls }) => {
  const base = { ...legacyPayloads[1], exam: 'hebrew-v2-library' };
  await submit({ ...base, attempt: 1 }); await submit({ ...base, attempt: 1 }); await submit({ ...base, attempt: 2 });
  const keys = calls.map((c) => c.headers['Idempotency-Key']);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
  assert.match(keys[0], /^library-exam\/[0-9a-f]{64}$/);
  for (const attempt of [0, 100, 1.5, '2', null, -1]) assert.equal((await submit({ ...base, attempt })).status, 400, String(attempt));
}, { db: null }));

test('the email shows every option, the correct answer and the reference of each question, escaped', () => withServer(async ({ submit, calls }) => {
  const payload = { ...legacyPayloads[1], exam: 'hebrew-v2-library', attempt: 1 };
  payload.answers[0] = { question: 'שאלה <b>1</b>', answer: 'ב', correct: false, options: ['א', 'ב <i>', 'ג'], correctAnswer: 'א', reference: 'פסקה 2' };
  assert.equal((await submit(payload)).status, 200);
  const { text, html } = calls[0].body;
  // Not a known question: the browser's details are used, the answer is indented, and the email says it was not verified.
  assert.match(text, /1\. ✕ שאלה <b>1<\/b>\n• א\n• ב <i>\n• ג\nמקור: פסקה 2\n   ב\n⚠ לא זוהתה שאלה[^\n]*\nתשובה נכונה: א/);
  assert.match(html, /• א<br>• ב &lt;i&gt;<br>• ג/);
  assert.match(html, /תשובה נכונה: א/);
  assert.match(html, /מקור: פסקה 2/);
  assert.doesNotMatch(html, /<i>/);
  for (const bad of [{ options: 'x' }, { options: Array(13).fill('x') }, { options: [''] }, { correctAnswer: 5 }, { reference: 'x'.repeat(201) }]) {
    assert.equal((await submit({ ...payload, answers: [{ ...payload.answers[0], ...bad }, ...payload.answers.slice(1)] })).status, 400, JSON.stringify(bad));
  }
}, { db: null }));

test('payloads without exam ignore attempt and answer details, so legacy emails stay byte-identical', () => withServer(async ({ submit, calls }) => {
  const legacy = { ...legacyPayloads[1], attempt: 5, answers: legacyPayloads[1].answers.map((a) => ({ ...a, options: ['x'], correctAnswer: 'y', reference: 'z' })) };
  await submit(legacy); await submit(legacyPayloads[1]);
  assert.deepEqual(calls[0].body, calls[1].body);
  assert.equal(calls[0].headers['Idempotency-Key'], calls[1].headers['Idempotency-Key']);
}, { db: null }));

test('table exams measure the duration with the server clock; legacy payloads keep both page times', () => withServer(async ({ submit, calls }) => {
  const start = new Date(Date.now() - 12 * 60000).toISOString();
  await submit({ ...legacyPayloads[1], exam: 'hebrew-v2-library', startedAt: start, finishedAt: start }); // the page says: instant
  assert.match(calls[0].body.text, /משך: 12 דקות/);
  await submit({ ...legacyPayloads[1], exam: 'hebrew-v2-library', name: 'עתיד', startedAt: new Date(Date.now() + 3600000).toISOString() }); // a start in the future
  assert.doesNotMatch(calls[1].body.text, /משך:/);
  await submit({ ...legacyPayloads[0], finishedAt: '2026-10-28T10:31:00.000Z' }); // legacy: the page's times as sent
  assert.match(calls[2].body.text, /משך: 31 דקות/);
}, { db: null }));


test('English: exactly 20 answers use the shared teacher pipeline and preserve the named exam', () => withServer(async ({ submit, calls, stored }) => {
  const rows = extractContent().questions.filter(q => q.exam_id === 'english-v1-practice');
  const payload = { exam: 'english-v1-practice', name: 'QA English', answers: rows.map(q => ({ question: q.prompt, answer: q.choices ? q.choices[q.correct] : 'Original written response', ...(q.choices ? { correct: true } : {}) })) };
  assert.equal((await submit({ ...payload, answers: payload.answers.slice(1) })).status, 400);
  assert.equal((await submit({ ...payload, answers: [...payload.answers, payload.answers[0]] })).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await submit(payload)).status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.Authorization, 'Bearer test-secret');
  assert.equal(calls[0].body.from, env.RESEND_FROM_EMAIL);
  assert.deepEqual(calls[0].body.to, ['345287@gmail.com']);
  assert.match(calls[0].body.subject, /ENG-001/);
  assert.match(calls[0].body.text, /20\. /);
  assert.match(calls[0].headers['Idempotency-Key'], /^english-exam\//);
  assert.equal(stored[0].examId, 'english-v1-practice');
}));

test('Bible: rejects incomplete or oversized submissions, then uses the shared teacher and sender', () => withServer(async ({ submit, calls }) => {
  const exam = 'bible-v1-samuel';
  const answers = extractContent().questions.filter(q => q.exam_id === exam).slice(0, 20).map(q => ({
    question: q.prompt,
    answer: q.type === 'open' ? 'תשובת בדיקה' : q.type === 'checkbox' ? q.correct.map(i => q.choices[i]).join(' · ') : q.choices[q.correct]
  }));
  const payload = { exam, name: 'Synthetic QA', answers };
  for (const invalid of [answers.slice(0, -1), [...answers, answers[0]]]) {
    assert.equal((await submit({ ...payload, answers: invalid })).status, 400);
  }
  assert.equal(calls.length, 0);
  assert.equal((await submit(legacyPayloads[0])).status, 200);
  assert.equal((await submit(payload)).status, 200);
  const [legacy, bible] = calls;
  assert.equal(bible.headers.Authorization, legacy.headers.Authorization);
  assert.equal(bible.body.from, legacy.body.from);
  assert.deepEqual(bible.body.to, legacy.body.to);
  assert.match(bible.headers['Idempotency-Key'], /^bible-exam\/[0-9a-f]{64}$/);
  assert.match(bible.body.subject, /BIB-001/);
  assert.match(bible.body.text, /^20\./m);
}, { db: null }));

test('Science: grades all 15 questions and uses the existing teacher email pipeline', () => withServer(async ({ submit, calls, stored }) => {
  const exam = 'science-v1-measurements';
  const rows = extractContent().questions.filter(q => q.exam_id === exam);
  const answers = rows.toReversed().map(q => ({
    questionId: q.id,
    question: q.prompt,
    answer: q.choices ? q.choices[q.correct] : String(q.correct.value),
    correct: false
  }));
  const payload = { exam, name: 'Science QA', attempt: 2, resultToken: '0123456789abcdef0123456789abcdef', answers };
  for (const invalid of [answers.slice(1), [...answers, answers[0]]]) {
    assert.equal((await submit({ ...payload, answers: invalid })).status, 400);
  }
  assert.equal(calls.length, 0);
  assert.equal((await submit(legacyPayloads[0])).status, 200);
  const response = await submit(payload);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).grading.finalScore, 100);
  const [legacy, science] = calls;
  assert.equal(science.headers.Authorization, legacy.headers.Authorization);
  assert.equal(science.body.from, legacy.body.from);
  assert.deepEqual(science.body.to, legacy.body.to);
  assert.match(science.headers['Idempotency-Key'], /^science-measurements-exam\/[0-9a-f]{64}$/);
  assert.match(science.body.subject, /SCI-001 · ניסיון 2$/);
  assert.match(science.body.text, /^15\./m);
  assert.ok(science.body.text.includes('סיכום הכנה במדעים, מדידת נפח'));
  assert.equal(stored.at(-1).examId, exam);
}));

test('Science bank rejects repeated or missing common questions and scores only the assigned twenty', () => withServer(async ({ submit, calls, stored }) => {
  const { ScienceRound } = globalThis;
  const exam = ScienceRound.examId;
  const bank = extractContent().questions.filter(q => q.exam_id === exam);
  const ids = ScienceRound.select(bank);
  const rows = ids.map(id => bank.find(q => q.id === id));
  const answer = q => ({ question: q.prompt, answer: q.choices ? q.choices[q.correct] : String(q.correct.value) });
  const common = rows.find(q => ScienceRound.commonIds.includes(q.id));
  const eligible = bank.find(q => q.difficulty === common.difficulty && !ids.includes(q.id));
  const payload = { exam, name: 'QA Science Bank', resultToken: '0123456789abcdef0123456789abcdef' };
  assert.equal((await submit({ ...payload, answers: [...rows.slice(1), rows[1]].map(answer) })).status, 400);
  assert.equal((await submit({ ...payload, answers: rows.map(q => answer(q === common ? eligible : q)) })).status, 400);
  assert.equal((await submit({ ...payload, answers: rows.slice(1).map(answer) })).status, 400);
  assert.equal(calls.length, 0);
  assert.equal(stored.length, 0);
  const response = await submit({ ...payload, answers: rows.map(answer) });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).grading.finalScore, 100);
  assert.match(calls[0].body.subject, /SCI-002/);
  assert.match(calls[0].body.text, /^20\./m);
}));
