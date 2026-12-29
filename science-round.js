(function (root) {
  const examId = 'science-v2-measurements';
  const referenceId = 'science-measurements-bank-study';
  const count = 20;
  const difficultyCounts = { easy: 8, medium: 8, hard: 4 };
  const commonIds = Object.freeze([
    'science-bank-01', 'science-bank-03', 'science-bank-07', 'science-bank-10', 'science-bank-13'
  ]);

  const additionalQuestions = [
    {
      id: 'science-bank-16', topic: 'מסה', difficulty: 'easy', type: 'truefalse',
      prompt: 'גרם הוא יחידה שמתאימה למדידת מסה של מחברת.',
      choices: ['נכון', 'לא נכון'], correct: 0,
      he: 'אפשר לציין את המסה של מחברת בגרמים.'
    },
    {
      id: 'science-bank-17', topic: 'מצבי צבירה', difficulty: 'easy', type: 'truefalse',
      prompt: 'קוביית עץ שומרת על צורתה כשמעבירים אותה מקופסה עגולה לקופסה מרובעת.',
      choices: ['נכון', 'לא נכון'], correct: 0,
      he: 'עץ הוא מוצק. צורתו נשמרת כאשר מעבירים אותו לכלי אחר.'
    },
    {
      id: 'science-bank-18', topic: 'מצבי צבירה', difficulty: 'easy', type: 'truefalse',
      prompt: 'אוויר בבקבוק סגור תופס מקום רק בחלק התחתון של הבקבוק.',
      choices: ['נכון', 'לא נכון'], correct: 1,
      he: 'אוויר הוא גז. הוא ממלא את כל המקום הפנוי בבקבוק.'
    },
    {
      id: 'science-bank-19', topic: 'נפח', difficulty: 'easy', type: 'truefalse',
      prompt: 'כשכתוב על בקבוק שהוא מכיל חצי ליטר מים, חצי ליטר הוא נפח המים בבקבוק.',
      choices: ['נכון', 'לא נכון'], correct: 0,
      he: 'ליטר הוא יחידת נפח, ולכן חצי ליטר מציין את המקום שתופסים המים.'
    },
    {
      id: 'science-bank-20', topic: 'מדידת נפח', difficulty: 'easy', type: 'truefalse',
      prompt: 'אם הקריאה על דופן המשורה היא 60 מ״ל, נפח המים במשורה הוא 60 מ״ל.',
      choices: ['נכון', 'לא נכון'], correct: 0,
      he: 'הסימונים על המשורה מאפשרים לקרוא את נפח המים במיליליטרים.'
    },
    {
      id: 'science-bank-21', topic: 'מצבי צבירה', difficulty: 'easy', type: 'truefalse',
      prompt: 'כאשר קוביית קרח ניתכת לגמרי בצלחת, מתקבל גז.',
      choices: ['נכון', 'לא נכון'], correct: 1,
      he: 'בהתכה, הקרח המוצק הופך למים נוזליים.'
    },
    {
      id: 'science-bank-22', topic: 'מצבי צבירה', difficulty: 'easy', type: 'mcq',
      prompt: 'איזה מהפריטים נמצא במצב צבירה נוזלי בתנאי החדר?',
      choices: ['שמן בבקבוק', 'אוויר בצמיג', 'כף מתכת', 'קליפת תפוז'], correct: 0,
      he: 'שמן הוא נוזל. הוא מקבל את צורת הבקבוק שבתוכו הוא נמצא.'
    },
    {
      id: 'science-bank-23', topic: 'המרת יחידות מידה', difficulty: 'easy', type: 'mcq',
      prompt: 'מהו הנפח ששווה בדיוק ל־1,000 מ״ל?',
      choices: ['100 ליטרים', '1 ליטר', '10 ליטרים', 'חצי ליטר'], correct: 1,
      he: 'אלף מיליליטרים שווים לליטר אחד.'
    },
    {
      id: 'science-bank-24', topic: 'המרת יחידות מידה', difficulty: 'medium', type: 'fill',
      prompt: 'מסת קופסה היא 3,000 גרם. מה המסה בקילוגרמים?',
      correct: { value: 3, tolerance: 1e-8, unit: 'ק״ג' },
      he: 'כל 1,000 גרם הם קילוגרם אחד. 3,000 גרם הם 3 ק״ג.'
    },
    {
      id: 'science-bank-25', topic: 'המרת יחידות מידה', difficulty: 'medium', type: 'fill',
      prompt: 'מסת חבילת פסטה היא חצי קילוגרם. מה המסה בגרמים?',
      correct: { value: 500, tolerance: 1e-8, unit: 'גרם' },
      he: 'בקילוגרם אחד יש 1,000 גרם, ולכן בחצי קילוגרם יש 500 גרם.'
    },
    {
      id: 'science-bank-26', topic: 'המרת יחידות מידה', difficulty: 'medium', type: 'fill',
      prompt: 'בקנקן יש 1,500 מ״ל מים. מה נפח המים בליטרים?',
      correct: { value: 1.5, tolerance: 1e-8, unit: 'ליטר' },
      he: 'מחלקים 1,500 ב־1,000, ומקבלים 1.5 ליטר.'
    },
    {
      id: 'science-bank-27', topic: 'מדידת מסה', difficulty: 'medium', type: 'fill',
      prompt: 'מסת קערה ריקה היא 55 גרם. כשהקערה מלאה בגרעינים, המסה הכוללת היא 180 גרם. מה מסת הגרעינים בגרמים?',
      correct: { value: 125, tolerance: 1e-8, unit: 'גרם' },
      he: 'מחסרים את מסת הקערה הריקה מן המסה הכוללת. 180 פחות 55 הם 125 גרם.'
    },
    {
      id: 'science-bank-28', topic: 'מצבי צבירה', difficulty: 'medium', type: 'mcq',
      prompt: 'פתחו את המחיצה בין שני תאים בכלי סגור. לפני הפתיחה היה אוויר בתא אחד בלבד. איפה יהיה האוויר לאחר הפתיחה?',
      choices: ['רק בתא הראשון', 'בשני התאים', 'רק בתא השני', 'רק ליד המחיצה'], correct: 1,
      he: 'גז ממלא את כל המקום הפנוי שעומד לרשותו. כשהמחיצה נפתחת, האוויר מתפשט לשני התאים.'
    },
    {
      id: 'science-bank-29', topic: 'מדידת נפח', difficulty: 'medium', type: 'mcq',
      prompt: 'כדי למדוד את נפח האבן בעזרת משורה, צריך להשוות בין קריאת המים לפני הכנסת האבן ובין הקריאה אחרי הכנסתה. איזה תנאי צריך להתקיים?',
      choices: ['האבן שוקעת כולה ולא נשפכים מים', 'חצי מהאבן נשאר מחוץ למים', 'חלק מהמים נשפכים בזמן ההכנסה', 'קוראים את המשורה רק לאחר שמוציאים את האבן'], correct: 0,
      he: 'כשכל האבן שקועה ולא נשפכים מים, העלייה בקריאה שווה לנפח כל האבן.'
    },
    {
      id: 'science-bank-30', topic: 'מדידת נפח', difficulty: 'medium', type: 'mcq',
      prompt: 'תלמידה מכסה את פתח המזרק כדי לשמור את האוויר בתוכו. על מה עליה להסתכל כדי לדעת את נפח האוויר?',
      choices: ['על צבע המזרק', 'על רוחב הפתח', 'על המקום של הבוכנה ביחס לסימוני הנפח', 'על אורך כל המזרק'], correct: 2,
      he: 'מיקום הבוכנה מול הסימונים מראה את נפח האוויר הכלוא במזרק.'
    },
    {
      id: 'science-bank-31', topic: 'מדידת מסה', difficulty: 'medium', type: 'truefalse',
      prompt: 'מעבירים את אותם 80 גרם אורז משקית לקערה בלי לשפוך גרגרים. מסת האורז לבדו נשארת 80 גרם.',
      choices: ['נכון', 'לא נכון'], correct: 0,
      he: 'המסה של האורז נשארת זהה כי העברנו את כל האורז. תוצאת שקילה שכוללת את הכלי יכולה להשתנות.'
    },
    {
      id: 'science-bank-32', topic: 'מדידת מסה', difficulty: 'hard', type: 'fill',
      prompt: 'בצנצנת שמסתה 90 גרם יש 240 גרם קמח. מה יראו המאזניים אם שוקלים את הצנצנת עם הקמח? ענו בגרמים.',
      correct: { value: 330, tolerance: 1e-8, unit: 'גרם' },
      he: 'השקילה כוללת גם את הצנצנת וגם את הקמח. 90 ועוד 240 הם 330 גרם.'
    },
    {
      id: 'science-bank-33', topic: 'מדידת נפח', difficulty: 'hard', type: 'mcq',
      prompt: 'בשתי משורות היו 40 מ״ל מים. אחרי שהכניסו אבן א׳ למשורה הראשונה, הקריאה הייתה 50 מ״ל. אחרי שהכניסו אבן ב׳ לשנייה, הקריאה הייתה 55 מ״ל. האבנים שקעו לגמרי ולא נשפכו מים. למי יש נפח גדול יותר?',
      choices: ['לאבן א׳', 'לאבן ב׳', 'לשתי האבנים אותו נפח', 'הקריאות לא מספיקות להשוואה'], correct: 1,
      he: 'שתי המשורות התחילו באותו נפח. האבן שגרמה לעלייה גדולה יותר בקריאה, אבן ב׳, תופסת יותר מקום.'
    },
    {
      id: 'science-bank-34', topic: 'מדידת מסה', difficulty: 'hard', type: 'mcq',
      prompt: 'שקלו שתי כוסות עם מים, אחת צרה ואחת רחבה. לשתי הכוסות אותה מסה כשהן ריקות. בכוס הרחבה קו המים נמוך יותר, אבל המאזניים מראים אותה מסה כוללת בשתי השקילות. מה אפשר לקבוע על מסת המים?',
      choices: ['בכוס הרחבה מסת המים קטנה יותר', 'בכוס הצרה מסת המים קטנה יותר', 'מסת המים זהה בשתי הכוסות', 'צריך לדעת את גובה הכוסות כדי להשוות את המסות'], correct: 2,
      he: 'בשתי השקילות מחסרים אותה מסה של כוס ריקה מאותה מסה כוללת, ולכן מסת המים זהה.'
    },
    {
      id: 'science-bank-35', topic: 'מדידת נפח', difficulty: 'hard', type: 'fill',
      prompt: 'במזרק סגור יש תחילה 35 מ״ל אוויר. לאחר לחיצה על הבוכנה הקריאה היא 20 מ״ל, ולא יצא אוויר. בכמה מ״ל קטן נפח האוויר?',
      correct: { value: 15, tolerance: 1e-8, unit: 'מ״ל' },
      he: 'מחסרים את הקריאה הסופית מהקריאה ההתחלתית. 35 פחות 20 הם 15 מ״ל.'
    }
  ];

  function bank(originalQuestions) {
    return [
      ...originalQuestions.map(q => ({
        ...q, id: q.id.replace('science-measurements-', 'science-bank-'),
        ref: { id: referenceId, part: q.ref.part }
      })),
      ...additionalQuestions.map(({ he, ...q }) => ({
        ...q, explanation: { he }, ref: { id: referenceId, part: q.topic }
      }))
    ];
  }

  function select(questions, previousIds = []) {
    const previous = new Set(previousIds);
    const { shuffled } = root.QuizCore;
    const shared = questions.filter(q => commonIds.includes(q.id));
    const variablePools = Object.groupBy(questions.filter(q => !commonIds.includes(q.id)), q => q.difficulty);
    const variable = Object.entries(difficultyCounts).flatMap(([difficulty, total]) => {
      const need = total - shared.filter(q => q.difficulty === difficulty).length;
      const candidates = shuffled(variablePools[difficulty]);
      // Randomize within each group and draw from unused questions first.
      const unseen = candidates.filter(q => !previous.has(q.id));
      const seen = candidates.filter(q => previous.has(q.id));
      return [...unseen, ...seen].slice(0, need);
    });
    return shuffled([...shared, ...variable]).map(q => q.id);
  }

  function isValid(questions, order) {
    if (!Array.isArray(order) || order.length !== count || new Set(order).size !== count) return false;
    if (!commonIds.every(id => order.includes(id))) return false;
    const byId = new Map(questions.map(q => [q.id, q]));
    const selected = order.map(id => byId.get(id));
    if (!selected.every(Boolean)) return false;
    return Object.entries(difficultyCounts).every(([difficulty, total]) =>
      selected.filter(q => q.difficulty === difficulty).length === total);
  }

  root.ScienceRound = { examId, referenceId, count, commonIds, bank, select, isValid };
})(globalThis);
