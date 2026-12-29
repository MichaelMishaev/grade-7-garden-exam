(() => {
  const questions = [
    {"id": "science-measurements-01", "topic": "מדידת מסה", "difficulty": "easy", "prompt": "בשיעור ביקשו למדוד את המסה של תפוח. באיזה כלי משתמשים?", "type": "mcq", "choices": ["משורה", "מאזניים", "סרגל", "שעון עצר"], "correct": 1, "explanation": {"he": "מאזניים משמשים למדידת מסה."}, "ref": {"id": "science-measurements-study", "part": "מדידת מסה"}},
    {"id": "science-measurements-02", "topic": "נפח", "difficulty": "easy", "prompt": "מהו נפח?", "type": "mcq", "choices": ["טמפרטורת הגוף", "אורך הגוף", "מידת המקום שהגוף תופס", "מסת הגוף"], "correct": 2, "explanation": {"he": "נפח מתאר כמה מקום גוף תופס."}, "ref": {"id": "science-measurements-study", "part": "נפח"}},
    {"id": "science-measurements-03", "topic": "מצבי צבירה", "difficulty": "easy", "prompt": "מהו מצב הצבירה של קוביית קרח במקפיא?", "type": "mcq", "choices": ["מוצק", "נוזל", "גז"], "correct": 0, "explanation": {"he": "קרח הוא מים במצב מוצק."}, "ref": {"id": "science-measurements-study", "part": "מצבי צבירה"}},
    {"id": "science-measurements-04", "topic": "נפח", "difficulty": "easy", "prompt": "כשמעבירים כמות של מים מכוס צרה לכוס רחבה בלי לשפוך, הנפח של המים נשאר זהה.", "type": "truefalse", "choices": ["נכון", "לא נכון"], "correct": 0, "explanation": {"he": "המים מקבלים את צורת הכלי, אבל נפחם נשאר זהה כשהם מועברים בלי לאבד מים."}, "ref": {"id": "science-measurements-study", "part": "נפח"}},
    {"id": "science-measurements-05", "topic": "מסה", "difficulty": "easy", "prompt": "מאזניים הראו שמסת קוביית עץ היא 35. איזו יחידה מתאימה לתוצאה?", "type": "mcq", "choices": ["מ״ל", "ס״מ", "מעלות צלזיוס", "גרם"], "correct": 3, "explanation": {"he": "גרם וקילוגרם הם יחידות מסה."}, "ref": {"id": "science-measurements-study", "part": "מסה"}},
    {"id": "science-measurements-06", "topic": "מדידת נפח", "difficulty": "easy", "prompt": "באיזה כלי אפשר למדוד ישירות את נפח המים שבכוס?", "type": "mcq", "choices": ["מד חום", "משורה", "מאזניים", "סרגל"], "correct": 1, "explanation": {"he": "קוראים את נפח המים לפי הסימון המתאים על המשורה."}, "ref": {"id": "science-measurements-study", "part": "מדידת נפח"}},
    {"id": "science-measurements-07", "topic": "המרת יחידות מידה", "difficulty": "medium", "prompt": "מסת שקית אורז היא 2 ק״ג. מה המסה בגרמים?", "type": "fill", "correct": {"value": 2000, "tolerance": 1e-08, "unit": "גרם"}, "explanation": {"he": "קילוגרם אחד הוא 1,000 גרם, לכן 2 כפול 1,000 הם 2,000 גרם."}, "ref": {"id": "science-measurements-study", "part": "המרת יחידות מידה"}},
    {"id": "science-measurements-08", "topic": "המרת יחידות מידה", "difficulty": "medium", "prompt": "בקבוק מכיל 3 ליטרים של מים. מה נפח המים במ״ל?", "type": "fill", "correct": {"value": 3000, "tolerance": 1e-08, "unit": "מ״ל"}, "explanation": {"he": "ליטר אחד הוא 1,000 מ״ל, לכן 3 כפול 1,000 הם 3,000 מ״ל."}, "ref": {"id": "science-measurements-study", "part": "המרת יחידות מידה"}},
    {"id": "science-measurements-09", "topic": "מדידת מסה", "difficulty": "medium", "prompt": "מסת כוס ריקה היא 40 גרם. מסת אותה כוס עם מיץ היא 160 גרם. מה מסת המיץ בגרמים?", "type": "fill", "correct": {"value": 120, "tolerance": 1e-08, "unit": "גרם"}, "explanation": {"he": "מחסרים את מסת הכוס הריקה מהמסה הכוללת. 160 פחות 40 הם 120 גרם."}, "ref": {"id": "science-measurements-study", "part": "מדידת מסה"}},
    {"id": "science-measurements-10", "topic": "מדידת מסה", "difficulty": "medium", "prompt": "מאזניים רגישים הראו שמסת כדור סגור אחרי הוספת אוויר גדולה ממסתו לפני ההוספה. מה המדידה מראה על האוויר שנוסף?", "type": "mcq", "choices": ["יש לו מסה", "אין לו מסה", "המסה שלו שווה למסה הכוללת של הכדור המנופח", "אפשר לדעת רק את הנפח שלו"], "correct": 0, "explanation": {"he": "העלייה במסה אחרי הוספת האוויר מראה שלאוויר שנוסף יש מסה."}, "ref": {"id": "science-measurements-study", "part": "מדידת מסה"}},
    {"id": "science-measurements-11", "topic": "מצבי צבירה", "difficulty": "medium", "prompt": "כשקרח נמס והופך למים, הוא עובר ממצב מוצק למצב נוזלי.", "type": "truefalse", "choices": ["נכון", "לא נכון"], "correct": 0, "explanation": {"he": "התכה היא מעבר ממוצק לנוזל."}, "ref": {"id": "science-measurements-study", "part": "מצבי צבירה"}},
    {"id": "science-measurements-12", "topic": "מדידת נפח", "difficulty": "medium", "prompt": "מזרק סגור מכיל אוויר. כשלוחצים על הבוכנה בלי שאוויר יוצא, נפח האוויר נשאר זהה.", "type": "truefalse", "choices": ["נכון", "לא נכון"], "correct": 1, "explanation": {"he": "האוויר נדחס ותופס פחות מקום. קריאת הנפח יורדת."}, "ref": {"id": "science-measurements-study", "part": "מדידת נפח"}},
    {"id": "science-measurements-13", "topic": "מדידת נפח", "difficulty": "hard", "prompt": "במשורה יש 50 מ״ל מים. מכניסים אבן קטנה ששוקעת כולה, בלי שיישפכו מים. הקריאה עולה ל־65 מ״ל. מה נפח האבן במ״ל?", "type": "fill", "correct": {"value": 15, "tolerance": 1e-08, "unit": "מ״ל"}, "explanation": {"he": "נפח האבן שווה לעלייה בקריאה. 65 פחות 50 הם 15 מ״ל."}, "ref": {"id": "science-measurements-study", "part": "מדידת נפח"}},
    {"id": "science-measurements-14", "topic": "מדידת נפח", "difficulty": "hard", "prompt": "מזרק סגור מכיל 20 מ״ל אוויר. לוחצים על הבוכנה עד שהקריאה היא 10 מ״ל. שום אוויר לא יוצא. מה קרה למסה ולנפח של האוויר שבמזרק?", "type": "mcq", "choices": ["המסה קטנה והנפח נשאר זהה", "המסה והנפח קטנו", "המסה נשארה זהה והנפח קטן", "המסה והנפח נשארו זהים"], "correct": 2, "explanation": {"he": "אותה כמות אוויר נשארה במזרק. לכן המסה נשארה זהה. הקריאה ירדה מ־20 ל־10 מ״ל."}, "ref": {"id": "science-measurements-study", "part": "מדידת נפח"}},
    {"id": "science-measurements-15", "topic": "מדידת נפח", "difficulty": "hard", "prompt": "במשורה יש 100 מ״ל מים. לאחר שמכניסים גוף מוצק ששוקע כולו, בלי שיישפכו מים, הקריאה היא 135 מ״ל. נפח הגוף הוא 135 מ״ל.", "type": "truefalse", "choices": ["נכון", "לא נכון"], "correct": 1, "explanation": {"he": "הקריאה הסופית כוללת את המים. נפח הגוף שווה להפרש בין הקריאות. 135 פחות 100 הם 35 מ״ל."}, "ref": {"id": "science-measurements-study", "part": "מדידת נפח"}}
  ];
  const $ = id => document.getElementById(id);
  const inlineQuestions = questions;
  const contentApi = window.ContentApi;
  (contentApi && contentApi.useApi()
    ? contentApi.loadContent('exams/science-v1-measurements', null, { valid: exam => contentApi.examFromApi(exam, inlineQuestions) !== null })
      .then(exam => (exam && contentApi.examFromApi(exam, inlineQuestions)) || inlineQuestions, () => inlineQuestions)
    : Promise.resolve(inlineQuestions)
  ).then(questions => {
  const storageKey = 'science-measurements-exam-draft-v1';
  const examId = 'science-v1-measurements';
  const referenceTitle = 'סיכום הכנה במדעים';
  // Test details for the teacher's email (docs/TESTING.md §8) and the attempt number for this name (docs/TESTING.md §1).
  const attemptKey = 'prepx-attempts-v1';
  const attemptNumber = (id, name) => { try { return (JSON.parse(localStorage.getItem(attemptKey) || '{}')[`${id}/${name.toLowerCase()}`] || 0) + 1; } catch (_) { return 1; } };
  const countAttempt = (id, name) => { try { const all = JSON.parse(localStorage.getItem(attemptKey) || '{}'); all[`${id}/${name.toLowerCase()}`] = attemptNumber(id, name); localStorage.setItem(attemptKey, JSON.stringify(all)); } catch (_) {} };
  const correctText = q => q.choices ? q.choices[q.correct] : `${q.correct.value} ${q.correct.unit}`;
  const answerDetails = q => ({
    ...(q.choices ? { options: q.choices } : {}),
    correctAnswer: correctText(q),
    reference: `${referenceTitle}, ${q.ref.part}`
  });
  const total = questions.length;
  const ids = new Set(questions.map(q => q.id));
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch (_) {}
  const known = obj => obj && typeof obj === 'object' && !Array.isArray(obj) ? Object.fromEntries(Object.entries(obj).filter(([id]) => ids.has(id))) : {};
  const validOrder = Array.isArray(saved.order) && saved.order.length === total && new Set(saved.order).size === total && saved.order.every(id => ids.has(id));
  const order = validOrder ? saved.order : QuizCore.shuffled(questions).map(q => q.id);
  const ordered = order.map(id => questions.find(q => q.id === id));
  const choiceOrders = {};
  ordered.filter(q => q.choices).forEach(q => {
    const previous = validOrder && saved.choiceOrders?.[q.id];
    choiceOrders[q.id] = Array.isArray(previous) && previous.length === q.choices.length && new Set(previous).size === previous.length && previous.every(i => Number.isInteger(i) && i >= 0 && i < q.choices.length) ? previous : QuizCore.shuffled(q.choices.map((_, i) => i));
  });
  const answers = known(saved.answers);
  const work = known(saved.work);
  let current = Number.isInteger(saved.current) ? Math.max(0, Math.min(total - 1, saved.current)) : 0;
  let finished = saved.finished === true;
  const validStamp = v => typeof v === 'string' && Number.isFinite(Date.parse(v));
  let startedAt = validStamp(saved.startedAt) ? saved.startedAt : '';
  let finishedAt = finished && validStamp(saved.finishedAt) ? saved.finishedAt : '';
  let sending = false;
  // A choice locks immediately. Numeric answers lock on confirmation.
  const locked = new Set(Array.isArray(saved.locked) ? saved.locked.filter(id => ids.has(id)) : []);
  let sent = saved.sent === true;
  let resultToken = finished ? saved.resultToken : undefined;
  let grading = saved.grading && typeof saved.grading === 'object' ? saved.grading : { status: 'none', scores: {} };
  let advanceTimer = 0;
  if (!$('student-name').value) $('student-name').value = typeof saved.name === 'string' ? saved.name.slice(0, 100) : '';
  $('article-copy').innerHTML = $('article').innerHTML;
  const answered = q => q.choices
    ? Number.isInteger(answers[q.id]) && answers[q.id] >= 0 && answers[q.id] < q.choices.length
    : typeof answers[q.id] === 'string' && answers[q.id].trim().length > 0;
  const isCorrect = q => q.choices
    ? answers[q.id] === q.correct
    : NumericAnswer.checkNumber(answers[q.id], q.correct) === true;
  // The number goes on the first line so the server can verify it independently.
  const answerText = q => {
    if (!answered(q)) return 'לא נכתבה תשובה';
    if (q.choices) return q.choices[answers[q.id]];
    const steps = typeof work[q.id] === 'string' ? work[q.id].trim() : '';
    return steps ? `${answers[q.id].trim()}\nדרך חישוב: ${steps}` : answers[q.id].trim();
  };
  const isLocked = q => q.choices ? answered(q) : locked.has(q.id);
  function persist() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ name: $('student-name').value, order, choiceOrders, answers, work, locked: [...locked], current, finished, sent, grading, startedAt, finishedAt, resultToken })); } catch (_) {}
  }
  // Visible timer (docs/TESTING.md §6): counts up from the stored start time, so a reload keeps it running.
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  setInterval(() => { if (startedAt && !finished) $('timer').textContent = clock(Date.now() - Date.parse(startedAt)); }, 1000);
  // After a submitted answer the verdict stays on screen for a moment, then the next question opens.
  const advance = q => { clearTimeout(advanceTimer); advanceTimer = setTimeout(() => { if (ordered[current] === q) current === total - 1 ? review() : questionAt(current + 1); }, 1500); };
  function show(id, focusId) {
    document.querySelectorAll('.stage').forEach(el => el.classList.toggle('active', el.id === id));
    window.scrollTo(0, 0);
    if (focusId) $(focusId).focus({ preventScroll: true });
  }
  const countAnswered = () => { $('answered').textContent = `${ordered.filter(isLocked).length} תשובות מולאו`; };
  function showVerdict(ok, q) {
    const verdict = ok ? '✓ נכון מאוד!' : `✕ לא נכון. התשובה הנכונה: ${correctText(q)}.`;
    $('choice-feedback').textContent = `${verdict} ${q.explanation.he}`;
    $('choice-feedback').classList.toggle('incorrect', !ok);
    $('choice-feedback').hidden = false;
  }
  // Instant feedback: once a choice is picked the question locks, so the shown answer can't be swapped for the right one.
  function showFeedback(q) {
    const ok = answers[q.id] === q.correct;
    document.querySelectorAll('#choices .choice').forEach(label => {
      const input = label.querySelector('input'); const i = Number(input.value);
      input.disabled = true;
      label.classList.toggle('correct', i === q.correct);
      label.classList.toggle('incorrect', i === answers[q.id] && !ok);
    });
    showVerdict(ok, q);
  }
  function syncConfirm(q) {
    $('confirm').hidden = q.type !== 'fill';
    $('confirm').disabled = isLocked(q) || !answered(q);
  }
  function showNumberFeedback(q) {
    $('number-answer').disabled = true;
    $('work').disabled = true;
    showVerdict(isCorrect(q), q);
  }
  function confirmAnswer() {
    const q = ordered[current];
    if (q.type !== 'fill' || isLocked(q) || !answered(q)) return;
    locked.add(q.id);
    persist();
    countAnswered();
    syncConfirm(q);
    showNumberFeedback(q);
    advance(q);
  }
  function questionAt(index) {
    clearTimeout(advanceTimer);
    current = index;
    const q = ordered[index];
    if (startedAt && !finished) $('timer').textContent = clock(Date.now() - Date.parse(startedAt));
    $('counter').textContent = `שאלה ${index + 1} מתוך ${total}`;
    countAnswered();
    $('progress').style.width = `${(index + 1) / total * 100}%`;
    $('progress-bar').setAttribute('aria-valuenow', index + 1);
    $('question-topic').textContent = q.topic;
    $('question-title').textContent = q.prompt;
    $('choices').replaceChildren();
    $('choice-feedback').hidden = true;
    $('choices').hidden = q.type === 'fill';
    $('number-answer-box').hidden = q.type !== 'fill';
    if (q.type === 'fill') {
      $('number-answer').value = typeof answers[q.id] === 'string' ? answers[q.id] : '';
      $('number-answer').disabled = isLocked(q);
      if (isLocked(q)) showNumberFeedback(q);
      $('work').value = typeof work[q.id] === 'string' ? work[q.id] : '';
      $('work').disabled = isLocked(q);
    } else choiceOrders[q.id].forEach(i => {
      const label = document.createElement('label'); label.className = 'choice';
      const radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'choice'; radio.value = i; radio.checked = answers[q.id] === i;
      const text = document.createElement('span'); text.textContent = q.choices[i];
      radio.disabled = isLocked(q);
      radio.addEventListener('change', () => { if (isLocked(q)) return; answers[q.id] = i; persist(); countAnswered(); showFeedback(q); advance(q); });
      label.append(radio, text); $('choices').append(label);
    });
    if (q.choices && answered(q)) showFeedback(q);
    syncConfirm(q);
    $('previous').textContent = index === 0 ? 'חזרה לחומר הלימוד' : 'לשאלה הקודמת';
    $('next').textContent = index === total - 1 ? 'לסיום המבחן' : 'לשאלה הבאה';
    persist(); show('question-stage', 'question-title');
  }
  function review() {
    clearTimeout(advanceTimer);
    const missing = ordered.filter(q => !isLocked(q)).length;
    ExamResult.renderCompletion(missing);
    show('review', 'review-title');
  }
  function results() {
    const fractions = Object.fromEntries(questions.map(q => [q.id, isCorrect(q) ? 1 : 0]));
    const score = QuizCore.scoreQuiz(questions, fractions);
    $('score').textContent = ExamResult.scoreText(grading, score.earned, []);
    $('done-banner').hidden = !sent;
    $('retry').hidden = !sent;
    const queued = grading.status === 'pending' || grading.emailSent === false;
    $('done-banner').querySelector('strong').textContent = queued ? 'סיימתם! התשובות נשמרו.' : 'סיימתם! התשובות נשלחו למורה.';
    if (startedAt && finishedAt) {
      const mins = Math.max(1, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60000));
      $('score').textContent += ` זמן המבחן: ${mins === 1 ? 'דקה אחת' : mins + ' דקות'}.`;
    }
    $('topics').replaceChildren();
    for (const [topic, group] of Object.entries(Object.groupBy(questions, q => q.topic))) {
      const item = document.createElement('li');
      item.textContent = `${topic}: ${group.filter(q => fractions[q.id]).length} מתוך ${group.length} תשובות נכונות`;
      $('topics').append(item);
    }
    ExamResult.renderQuestions($('explanations'), ordered.map(q => ({
      id: q.id, question: q.prompt, answer: answerText(q),
      correct: fractions[q.id] ? true : correctText(q), explanation: q.explanation.he,
      source: `מקור: ${referenceTitle}, ${q.ref.part}`
    })), grading.scores);
    if (!$('results').classList.contains('active')) show('results', 'results-title');
  }
  $('student-name').addEventListener('input', persist);
  $('begin').addEventListener('click', () => {
    if (!$('student-name').value.trim()) { $('name-error').textContent = 'יש לכתוב שם לפני שמתחילים.'; $('student-name').focus(); return; }
    $('name-error').textContent = ''; if (!startedAt) startedAt = new Date().toISOString(); persist(); questionAt(current);
  });
  $('number-answer').addEventListener('input', () => { const q = ordered[current]; if (isLocked(q)) return; answers[q.id] = $('number-answer').value; persist(); syncConfirm(q); });
  $('number-answer').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); confirmAnswer(); } });
  $('work').addEventListener('input', () => { const q = ordered[current]; if (isLocked(q)) return; work[q.id] = $('work').value; persist(); });
  $('confirm').addEventListener('click', confirmAnswer);
  $('previous').addEventListener('click', () => current === 0 ? show('start', 'page-title') : questionAt(current - 1));
  $('next').addEventListener('click', () => current === total - 1 ? review() : questionAt(current + 1));
  $('back-to-questions').addEventListener('click', () => questionAt(current));
  $('finish').addEventListener('click', () => {
    if (ordered.some(q => !isLocked(q))) { $('review-error').textContent = 'יש להשלים את כל התשובות לפני הסיום. אפשר לחזור לשאלות ולהשלים את החסר.'; return; }
    // Finishing sends at once and locks everything (docs/TESTING.md §6): there is no way back to edit.
    resultToken = ExamResult.newToken();
    finished = true; if (!finishedAt) finishedAt = new Date().toISOString(); persist(); sendExam();
  });
  $('retry').addEventListener('click', () => { if (sending) return; try { sessionStorage.removeItem(storageKey); } catch (_) {} location.reload(); });
  $('send').addEventListener('click', () => sendExam());
  async function sendExam() {
    if (sending || sent) return;
    sending = true;
    ExamResult.startSubmission();
    show('review', 'review-title');
    const lastScore = QuizCore.scoreQuiz(questions, Object.fromEntries(questions.map(q => [q.id, isCorrect(q) ? 1 : 0])));
    try {
      const response = await fetch(location.hostname === 'michaelmishaev.github.io' ? 'https://hitech.agnon.online/api/submit-exam' : '/api/submit-exam', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ exam: examId, name: $('student-name').value.trim(), resultToken, attempt: attemptNumber(examId, $('student-name').value.trim()), answers: ordered.map(q => ({ questionId: q.id, question: q.prompt, answer: answerText(q), ...answerDetails(q), correct: isCorrect(q) })), score: { earned: lastScore.earned, pending: lastScore.pending }, ...(startedAt && finishedAt ? { startedAt, finishedAt } : {}) }), signal: AbortSignal.timeout(45000)
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error('Submission failed');
      countAttempt(examId, $('student-name').value.trim());
      // Keep the saved attempt as a locked summary, including its private result receipt.
      sent = true;
      grading = data.grading && typeof data.grading === 'object' ? { ...data.grading, scores: data.grading.scores || {}, submissionRef: typeof data.submissionRef === 'string' ? data.submissionRef : '' } : { status: 'none', scores: {} };
      try { sessionStorage.setItem('science-measurements-exam-result-v1', JSON.stringify({ exam: examId, startedAt, finishedAt, total, score: { earned: lastScore.earned, pending: lastScore.pending } })); } catch (_) {}
      persist(); results(); watchResult();
    } catch (_) {
      $('submission-status').textContent = 'לא התקבל אישור שליחה. הטיוטה נשמרה. בקשו מהמורה לבדוק אם ההודעה הגיעה לפני ניסיון נוסף.';
      $('send').hidden = false;
    } finally { sending = false; }
  }
  function watchResult() {
    ExamResult.watch(grading, resultToken, result => { grading = result; persist(); results(); });
  }
  if (finished && ordered.every(isLocked) && $('student-name').value.trim()) { if (sent) { results(); watchResult(); } else sendExam(); }
  });
})();
