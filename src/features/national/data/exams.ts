import type { LText } from '@/data/types';
import { tx } from './subjects';
import type { NExam } from './types';

const common: LText[] = [
  tx('Each question has four options and exactly one correct answer.', 'لكل سؤال أربعة بدائل، واحد منها فقط صحيح.'),
  tx('You may answer the questions in any order and change an answer at any time before you submit.', 'يمكنك الإجابة عن الأسئلة بأي ترتيب، وتغيير إجابتك في أي وقت قبل التسليم.'),
  tx('Flag a question you are unsure about and come back to it from the question navigator.', 'ضع علامة مراجعة على السؤال الذي تتردد فيه وارجع إليه من متصفّح الأسئلة.'),
  tx('Unanswered questions are marked as incorrect.', 'تُحتسب الأسئلة غير المُجاب عنها إجابات خاطئة.'),
];

export const exams: NExam[] = [
  {
    id: 'diag',
    type: 'diagnostic',
    title: tx('Diagnostic Test', 'الاختبار التشخيصي'),
    description: tx(
      'A short test across all six subjects. It gives you a first picture of your level and tells the app where your knowledge gaps are.',
      'اختبار قصير يشمل المواد الست، يعطيك صورة أولية عن مستواك ويحدّد للتطبيق مواضع فجوات المعرفة لديك.',
    ),
    durationMin: 15,
    passMark: 50,
    maxAttempts: 2,
    xp: 40,
    questionIds: ['m-diff-1', 'm-int-2', 'p-mech-2', 'p-elec-2', 'c-stoich-2', 'c-acid-2', 'b-gen-2', 'b-phys-2', 'e-gram-1', 'e-read-2', 'a-gram-1', 'a-rhet-1'],
    instructions: [
      tx('The test has two questions from each subject: Mathematics, Physics, Chemistry, Biology, English and Arabic.', 'في الاختبار سؤالان من كل مادة: الرياضيات والفيزياء والكيمياء والأحياء واللغة الإنجليزية واللغة العربية.'),
      ...common,
      tx('Answer honestly and do not guess at random — the result is used to build your practice plan.', 'أجب بصدق ولا تخمّن عشوائياً، فالنتيجة تُستخدم لبناء خطة تدريبك.'),
    ],
    tracks: ['scientific', 'literary'],
  },
  {
    id: 'math-mock-1',
    type: 'mock',
    subjectId: 'math',
    title: tx('Mathematics Mock Exam 1', 'امتحان تجريبي في الرياضيات 1'),
    description: tx(
      'A timed mock exam covering differentiation, integration, algebra and functions, and probability and statistics.',
      'امتحان تجريبي موقوت يغطي التفاضل والتكامل والجبر والدوال والاحتمالات والإحصاء.',
    ),
    durationMin: 25,
    passMark: 60,
    maxAttempts: 3,
    xp: 80,
    questionIds: ['m-diff-1', 'm-diff-2', 'm-diff-3', 'm-diff-4', 'm-int-1', 'm-int-2', 'm-int-3', 'm-int-4', 'm-alg-1', 'm-alg-2', 'm-alg-3', 'm-alg-4', 'm-prob-1', 'm-prob-2', 'm-prob-3'],
    instructions: [
      tx('The exam has 15 questions grouped by chapter, from differentiation to probability.', 'في الامتحان 15 سؤالاً مرتبة بحسب الوحدات، من التفاضل إلى الاحتمالات.'),
      ...common,
      tx('Keep rough paper and a pen next to you. A calculator is not needed.', 'جهّز ورقة وقلماً للمسودة. لا تحتاج إلى آلة حاسبة.'),
    ],
    tracks: ['scientific'],
  },
  {
    id: 'math-calc',
    type: 'chapter',
    subjectId: 'math',
    title: tx('Mathematics Chapter Test: Calculus', 'اختبار وحدة في الرياضيات: التفاضل والتكامل'),
    description: tx(
      'Ten focused questions on differentiation and integration: rules, tangents, turning points, definite integrals and areas.',
      'عشرة أسئلة مركّزة في التفاضل والتكامل: القواعد، والمماسات، والقيم القصوى، والتكامل المحدود، والمساحات.',
    ),
    durationMin: 18,
    passMark: 60,
    maxAttempts: 3,
    xp: 50,
    questionIds: ['m-diff-2', 'm-diff-3', 'm-diff-4', 'm-diff-5', 'm-diff-6', 'm-int-1', 'm-int-2', 'm-int-3', 'm-int-4', 'm-int-5'],
    instructions: [
      tx('The test has 5 questions on differentiation followed by 5 on integration.', 'في الاختبار 5 أسئلة في التفاضل تليها 5 أسئلة في التكامل.'),
      ...common,
      tx('Write out your working on paper — most mistakes in calculus are slips in the steps, not in the idea.', 'اكتب خطوات حلّك على الورق؛ فمعظم أخطاء التفاضل والتكامل هفوات في الخطوات لا في الفكرة.'),
    ],
    tracks: ['scientific'],
  },
  {
    id: 'phys-mock-1',
    type: 'mock',
    subjectId: 'physics',
    title: tx('Physics Mock Exam 1', 'امتحان تجريبي في الفيزياء 1'),
    description: tx(
      'A timed mock exam covering mechanics, electricity and magnetism, and waves and modern physics.',
      'امتحان تجريبي موقوت يغطي الميكانيكا والكهرباء والمغناطيسية والموجات والفيزياء الحديثة.',
    ),
    durationMin: 25,
    passMark: 60,
    maxAttempts: 3,
    xp: 80,
    questionIds: ['p-mech-1', 'p-mech-2', 'p-mech-3', 'p-mech-4', 'p-mech-5', 'p-mech-6', 'p-elec-1', 'p-elec-2', 'p-elec-3', 'p-elec-4', 'p-elec-5', 'p-wave-1', 'p-wave-2', 'p-wave-4', 'p-wave-5'],
    instructions: [
      tx('The exam has 15 questions: 6 on mechanics, 5 on electricity and 4 on waves and modern physics.', 'في الامتحان 15 سؤالاً: 6 في الميكانيكا و 5 في الكهرباء و 4 في الموجات والفيزياء الحديثة.'),
      ...common,
      tx('Use g = 10 m/s² unless a question says otherwise, and always check the unit of your answer.', 'استخدم g = 10 م/ث² ما لم يُذكر غير ذلك، وتحقّق دائماً من وحدة إجابتك.'),
    ],
    tracks: ['scientific'],
  },
  {
    id: 'chem-mock-1',
    type: 'mock',
    subjectId: 'chemistry',
    title: tx('Chemistry Mock Exam 1', 'امتحان تجريبي في الكيمياء 1'),
    description: tx(
      'A timed mock exam covering the mole and stoichiometry, acids, bases and equilibrium, and organic chemistry.',
      'امتحان تجريبي موقوت يغطي المول والحسابات الكيميائية والحموض والقواعد والاتزان والكيمياء العضوية.',
    ),
    durationMin: 20,
    passMark: 60,
    maxAttempts: 3,
    xp: 70,
    questionIds: ['c-stoich-1', 'c-stoich-2', 'c-stoich-3', 'c-stoich-4', 'c-acid-1', 'c-acid-2', 'c-acid-3', 'c-acid-4', 'c-org-1', 'c-org-2', 'c-org-3', 'c-org-4'],
    instructions: [
      tx('The exam has 12 questions: 4 from each of the three chapters.', 'في الامتحان 12 سؤالاً: 4 أسئلة من كل وحدة من الوحدات الثلاث.'),
      ...common,
      tx('Atomic masses are given in the question whenever you need them.', 'تُعطى الكتل الذرية في نص السؤال كلما احتجت إليها.'),
    ],
    tracks: ['scientific'],
  },
  {
    id: 'eng-mock',
    type: 'mock',
    subjectId: 'english',
    title: tx('English Language Mock', 'امتحان تجريبي في اللغة الإنجليزية'),
    description: tx(
      'Ten questions on grammar and structure, vocabulary and reading for meaning.',
      'عشرة أسئلة في القواعد والتراكيب والمفردات وفهم المقروء.',
    ),
    durationMin: 15,
    passMark: 60,
    maxAttempts: 3,
    xp: 60,
    questionIds: ['e-gram-1', 'e-gram-2', 'e-gram-3', 'e-gram-4', 'e-gram-5', 'e-read-1', 'e-read-2', 'e-read-3', 'e-read-4', 'e-read-5'],
    instructions: [
      tx('The exam has 5 grammar questions followed by 5 vocabulary and reading questions.', 'في الامتحان 5 أسئلة في القواعد تليها 5 أسئلة في المفردات والقراءة.'),
      ...common,
      tx('Read each sentence to the end before you choose — the clue is often in the second half.', 'اقرأ كل جملة حتى نهايتها قبل الاختيار؛ فالقرينة تكون غالباً في نصفها الثاني.'),
    ],
    tracks: ['scientific', 'literary'],
  },
  {
    id: 'ar-mock',
    type: 'mock',
    subjectId: 'arabic',
    title: tx('Arabic Language Mock', 'امتحان تجريبي في اللغة العربية'),
    description: tx(
      'Ten questions on grammar and morphology, rhetoric and literary analysis.',
      'عشرة أسئلة في النحو والصرف والبلاغة والتحليل الأدبي.',
    ),
    durationMin: 15,
    passMark: 60,
    maxAttempts: 3,
    xp: 60,
    questionIds: ['a-gram-1', 'a-gram-2', 'a-gram-3', 'a-gram-4', 'a-gram-5', 'a-rhet-1', 'a-rhet-2', 'a-rhet-3', 'a-rhet-4', 'a-rhet-5'],
    instructions: [
      tx('The exam has 5 questions on grammar and morphology followed by 5 on rhetoric.', 'في الامتحان 5 أسئلة في النحو والصرف تليها 5 أسئلة في البلاغة.'),
      ...common,
      tx('Pay attention to the vowel marks at the ends of words — they point to the grammatical case.', 'انتبه إلى حركات أواخر الكلمات؛ فهي تدلّ على الموقع الإعرابي.'),
    ],
    tracks: ['scientific', 'literary'],
  },
];

export const examById: Record<string, NExam> = Object.fromEntries(exams.map((e) => [e.id, e]));
export const DIAGNOSTIC_ID = 'diag';
