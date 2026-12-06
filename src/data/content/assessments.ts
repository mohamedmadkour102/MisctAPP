import type { LText, QOption } from '../types';
import type { AssessmentSeed, ExerciseSeed } from './seedTypes';

const L = (en: string, ar: string): LText => ({ en, ar });
/** Same text in both languages (mathematical and chemical notation). */
const S = (s: string): LText => ({ en: s, ar: s });
/** Options a, b, c, d in the order given. */
const opts = (...texts: LText[]): QOption[] => texts.map((text, i) => ({ id: String.fromCharCode(97 + i), text }));
const TF: QOption[] = [
  { id: 'true', text: L('True', 'صح') },
  { id: 'false', text: L('False', 'خطأ') },
];

/* ───────────── Mathematics ───────────── */

const asMath1: AssessmentSeed = {
  id: 'as-math-1',
  courseId: 'c-math',
  chapterId: 'ch-math-1',
  title: L('Limits & Continuity Quiz', 'اختبار قصير: النهايات والاتصال'),
  kind: 'quiz',
  description: L(
    'Check your understanding of limits and continuity before moving on to derivatives.',
    'تحقّق من فهمك للنهايات والاتصال قبل الانتقال إلى المشتقات.',
  ),
  instructions: [
    L('The quiz has 8 questions and a time limit of 10 minutes.', 'يتكوّن الاختبار من 8 أسئلة ومدّته 10 دقائق.'),
    L('Work on paper first; give exact answers such as 1/4 where a value is requested.', 'حُلّ على الورق أولاً، واكتب الإجابة الدقيقة مثل 1/4 عندما يُطلب منك إيجاد قيمة.'),
    L('You need 60% to pass and you have 3 attempts.', 'علامة النجاح 60%، ولك 3 محاولات.'),
    L('Passing this quiz unlocks the Derivatives chapter.', 'النجاح في هذا الاختبار يفتح لك وحدة المشتقات.'),
  ],
  timeLimitSec: 600,
  passPercent: 60,
  maxAttempts: 3,
  xp: 60,
  questions: [
    {
      id: 'as-math-1-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is lim x→2 (3x + 1)?', 'ما قيمة lim x→2 (3x + 1)؟'),
      options: opts(S('6'), S('7'), S('8'), S('9')),
      correctOptionIds: ['b'],
      explanation: L(
        'A polynomial is continuous everywhere, so substitute directly: 3(2) + 1 = 7.',
        'كثيرة الحدود متصلة عند كلّ عدد، فنعوّض مباشرة: 3(2) + 1 = 7.',
      ),
    },
    {
      id: 'as-math-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is lim x→3 (x² − 9)/(x − 3)?', 'ما قيمة lim x→3 (x² − 9)/(x − 3)؟'),
      options: opts(S('0'), S('3'), S('6'), L('The limit does not exist', 'النهاية غير موجودة')),
      correctOptionIds: ['c'],
      explanation: L(
        'Substitution gives 0/0, so factor: (x − 3)(x + 3)/(x − 3) = x + 3 for x ≠ 3. The limit is 3 + 3 = 6.',
        'التعويض المباشر يعطي 0/0، فنحلّل البسط: (x − 3)(x + 3)/(x − 3) = x + 3 عندما x ≠ 3. إذن النهاية 3 + 3 = 6.',
      ),
      hint: L('Factor the numerator as a difference of two squares.', 'حلّل البسط بوصفه فرقاً بين مربّعين.'),
    },
    {
      id: 'as-math-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'If f(2) is undefined, then lim x→2 f(x) cannot exist.',
        'إذا كانت f(2) غير معرّفة فإنّ lim x→2 f(x) غير موجودة حتماً.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'A limit depends on the values of f near 2, not at 2. For example, (x² − 4)/(x − 2) is undefined at x = 2, yet its limit there is 4.',
        'تعتمد النهاية على قيم f قرب 2 لا عند 2 نفسها. فمثلاً (x² − 4)/(x − 2) غير معرّفة عند x = 2، ومع ذلك نهايتها هناك تساوي 4.',
      ),
    },
    {
      id: 'as-math-1-q4',
      type: 'mcq',
      points: 1,
      stem: L('What is lim x→0 (sin x)/x, with x in radians?', 'ما قيمة lim x→0 (sin x)/x حيث x بالراديان؟'),
      options: opts(S('0'), S('1'), S('∞'), L('The limit does not exist', 'النهاية غير موجودة')),
      correctOptionIds: ['b'],
      explanation: L(
        'This is a standard limit: as x approaches 0, sin x and x become almost equal, so the ratio approaches 1.',
        'هذه نهاية أساسية معروفة: عندما تقترب x من الصفر تتقارب قيمتا sin x و x، فتقترب النسبة بينهما من 1.',
      ),
    },
    {
      id: 'as-math-1-q5',
      type: 'mcq',
      points: 1,
      stem: L('What is lim x→∞ (2x² + 1)/(x² − 3)?', 'ما قيمة lim x→∞ (2x² + 1)/(x² − 3)؟'),
      options: opts(S('0'), S('1'), S('2'), S('∞')),
      correctOptionIds: ['c'],
      explanation: L(
        'Divide the numerator and the denominator by x²: (2 + 1/x²)/(1 − 3/x²). As x grows, 1/x² and 3/x² approach 0, leaving 2/1 = 2.',
        'نقسم البسط والمقام على x²: (2 + 1/x²)/(1 − 3/x²). وعندما تكبر x يقترب 1/x² و 3/x² من الصفر، فيبقى 2/1 = 2.',
      ),
      hint: L('Divide every term by the highest power of x.', 'اقسم كلّ حدّ على أعلى قوة للمتغيّر x.'),
    },
    {
      id: 'as-math-1-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'If f(a) is defined and lim x→a f(x) = f(a), then f is continuous at x = a.',
        'إذا كانت f(a) معرّفة وكانت lim x→a f(x) = f(a) فإنّ f متصلة عند x = a.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'This is exactly the definition of continuity at a point: the value exists, the limit exists and the two are equal.',
        'هذا هو تعريف الاتصال عند نقطة: القيمة معرّفة، والنهاية موجودة، والاثنتان متساويتان.',
      ),
    },
    {
      id: 'as-math-1-q7',
      type: 'mcq',
      points: 1,
      stem: L(
        'Let f(x) = (x² − 1)/(x − 1) for x ≠ 1 and f(1) = k. Which value of k makes f continuous at x = 1?',
        'لتكن f(x) = (x² − 1)/(x − 1) عندما x ≠ 1 و f(1) = k. ما قيمة k التي تجعل f متصلة عند x = 1؟',
      ),
      options: opts(S('−1'), S('0'), S('1'), S('2')),
      correctOptionIds: ['d'],
      explanation: L(
        'For x ≠ 1 the function simplifies to x + 1, so the limit as x approaches 1 is 2. Continuity requires f(1) to equal the limit, so k = 2.',
        'عندما x ≠ 1 تُختصر الدالة إلى x + 1، فتكون النهاية عندما تقترب x من 1 مساوية 2. والاتصال يقتضي أن تساوي f(1) هذه النهاية، إذن k = 2.',
      ),
      hint: L('Find the limit as x approaches 1 first.', 'أوجد أولاً النهاية عندما تقترب x من 1.'),
    },
    {
      id: 'as-math-1-q8',
      type: 'short',
      points: 2,
      stem: L(
        'Evaluate lim x→4 (√x − 2)/(x − 4). Give your answer as a fraction or a decimal.',
        'أوجد lim x→4 (√x − 2)/(x − 4). اكتب الإجابة على صورة كسر أو عدد عشري.',
      ),
      acceptedAnswers: ['1/4', '0.25', '.25', '0,25', '¼'],
      explanation: L(
        'Multiply by the conjugate √x + 2: the expression becomes (x − 4)/[(x − 4)(√x + 2)] = 1/(√x + 2). At x = 4 this is 1/(2 + 2) = 1/4.',
        'نضرب في المرافق √x + 2 فيصبح المقدار (x − 4)/[(x − 4)(√x + 2)] = 1/(√x + 2). وعند x = 4 تكون القيمة 1/(2 + 2) = 1/4.',
      ),
      hint: L('Multiply the numerator and the denominator by √x + 2.', 'اضرب البسط والمقام في √x + 2.'),
    },
  ],
};

const asMath2: AssessmentSeed = {
  id: 'as-math-2',
  courseId: 'c-math',
  chapterId: 'ch-math-2',
  title: L('Derivatives Quiz', 'اختبار قصير: المشتقات'),
  kind: 'quiz',
  description: L(
    'Practise the power, product, quotient and chain rules on ten short questions.',
    'تدرّب على قواعد القوة والضرب والقسمة وقاعدة السلسلة في عشرة أسئلة قصيرة.',
  ),
  instructions: [
    L('The quiz has 10 questions and a time limit of 12 minutes.', 'يتكوّن الاختبار من 10 أسئلة ومدّته 12 دقيقة.'),
    L('One question has more than one correct answer; select all that apply.', 'في أحد الأسئلة أكثر من إجابة صحيحة، فاختر جميع الإجابات الصحيحة.'),
    L('You need 60% to pass and you have 3 attempts.', 'علامة النجاح 60%، ولك 3 محاولات.'),
    L('Passing this quiz unlocks the Applications of Derivatives chapter.', 'النجاح في هذا الاختبار يفتح لك وحدة تطبيقات المشتقات.'),
  ],
  timeLimitSec: 720,
  passPercent: 60,
  maxAttempts: 3,
  xp: 60,
  questions: [
    {
      id: 'as-math-2-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of f(x) = x⁵?', 'ما مشتقة الدالة f(x) = x⁵؟'),
      options: opts(S('5x⁴'), S('x⁴'), S('5x⁵'), S('4x⁵')),
      correctOptionIds: ['a'],
      explanation: L(
        'Power rule: bring the exponent down and reduce it by one, so the derivative of x⁵ is 5x⁴.',
        'قاعدة القوة: نضرب في الأُسّ ثم نُنقص الأُسّ واحداً، فمشتقة x⁵ هي 5x⁴.',
      ),
    },
    {
      id: 'as-math-2-q2',
      type: 'mcq',
      points: 1,
      stem: L('If f(x) = 3x² − 4x + 7, what is f′(x)?', 'إذا كانت f(x) = 3x² − 4x + 7 فما f′(x)؟'),
      options: opts(S('3x − 4'), S('6x − 4'), S('6x + 7'), S('6x² − 4')),
      correctOptionIds: ['b'],
      explanation: L(
        'Differentiate term by term: 3x² gives 6x, −4x gives −4 and the constant 7 gives 0.',
        'نشتقّ حدّاً حدّاً: مشتقة 3x² هي 6x، ومشتقة −4x هي −4، ومشتقة الثابت 7 صفر.',
      ),
    },
    {
      id: 'as-math-2-q3',
      type: 'tf',
      points: 1,
      stem: L('The derivative of a constant function is zero.', 'مشتقة الدالة الثابتة تساوي صفراً.'),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'A constant does not change, so its rate of change is 0 everywhere.',
        'الثابت لا يتغيّر، فمعدّل تغيّره يساوي صفراً عند كلّ نقطة.',
      ),
    },
    {
      id: 'as-math-2-q4',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of sin x?', 'ما مشتقة sin x؟'),
      options: opts(S('−cos x'), S('cos x'), S('−sin x'), S('tan x')),
      correctOptionIds: ['b'],
      explanation: L(
        'The derivative of sin x is cos x. The negative sign appears when differentiating cos x, whose derivative is −sin x.',
        'مشتقة sin x هي cos x. أما الإشارة السالبة فتظهر عند اشتقاق cos x، فمشتقتها −sin x.',
      ),
    },
    {
      id: 'as-math-2-q5',
      type: 'mcq',
      points: 1,
      stem: L('If f(x) = x²·sin x, what is f′(x)?', 'إذا كانت f(x) = x²·sin x فما f′(x)؟'),
      options: opts(S('2x·cos x'), S('x²·cos x'), S('2x·sin x + x²·cos x'), S('2x·sin x − x²·cos x')),
      correctOptionIds: ['c'],
      explanation: L(
        'Product rule: (x²)′·sin x + x²·(sin x)′ = 2x·sin x + x²·cos x.',
        'قاعدة الضرب: (x²)′·sin x + x²·(sin x)′ = 2x·sin x + x²·cos x.',
      ),
      hint: L('Use (f·g)′ = f′·g + f·g′.', 'استخدم القاعدة (f·g)′ = f′·g + f·g′.'),
    },
    {
      id: 'as-math-2-q6',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of (2x + 1)³?', 'ما مشتقة (2x + 1)³؟'),
      options: opts(S('3(2x + 1)²'), S('6(2x + 1)²'), S('6(2x + 1)³'), S('2(2x + 1)²')),
      correctOptionIds: ['b'],
      explanation: L(
        'Chain rule: differentiate the cube to get 3(2x + 1)², then multiply by the derivative of the inside, 2. The result is 6(2x + 1)².',
        'قاعدة السلسلة: نشتقّ التكعيب فنحصل على 3(2x + 1)²، ثم نضرب في مشتقة الدالة الداخلية وهي 2، فالناتج 6(2x + 1)².',
      ),
      hint: L('Do not forget the derivative of the inside function.', 'لا تنسَ الضرب في مشتقة الدالة الداخلية.'),
    },
    {
      id: 'as-math-2-q7',
      type: 'tf',
      points: 1,
      stem: L(
        'The derivative of a product f(x)·g(x) is always f′(x)·g′(x).',
        'مشتقة حاصل الضرب f(x)·g(x) تساوي دائماً f′(x)·g′(x).',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'The product rule is (f·g)′ = f′·g + f·g′. For example, the derivative of x·x = x² is 2x, not 1·1 = 1.',
        'قاعدة الضرب هي (f·g)′ = f′·g + f·g′. فمثلاً مشتقة x·x = x² هي 2x وليست 1·1 = 1.',
      ),
    },
    {
      id: 'as-math-2-q8',
      type: 'multi',
      points: 2,
      stem: L(
        'Select all the functions whose derivative is 2x.',
        'اختر جميع الدوال التي مشتقتها 2x.',
      ),
      options: opts(S('x²'), S('x² + 5'), S('2x²'), S('x² − 3')),
      correctOptionIds: ['a', 'b', 'd'],
      explanation: L(
        'Adding or subtracting a constant does not change the derivative, so x², x² + 5 and x² − 3 all have derivative 2x. The derivative of 2x² is 4x.',
        'إضافة ثابت أو طرحه لا يغيّر المشتقة، فمشتقة كلٍّ من x² و x² + 5 و x² − 3 هي 2x. أما مشتقة 2x² فهي 4x.',
      ),
      hint: L('What happens to a constant term when you differentiate?', 'ماذا يحدث للحدّ الثابت عند الاشتقاق؟'),
    },
    {
      id: 'as-math-2-q9',
      type: 'mcq',
      points: 1,
      stem: L(
        'What is the slope of the tangent to the curve y = x² − 3x at x = 2?',
        'ما ميل المماس للمنحنى y = x² − 3x عند x = 2؟',
      ),
      options: opts(S('−1'), S('0'), S('1'), S('2')),
      correctOptionIds: ['c'],
      explanation: L(
        'The slope of the tangent is the derivative: y′ = 2x − 3. At x = 2 this is 2(2) − 3 = 1.',
        'ميل المماس هو قيمة المشتقة: y′ = 2x − 3. وعند x = 2 يكون الميل 2(2) − 3 = 1.',
      ),
      hint: L('Differentiate first, then substitute x = 2.', 'اشتقّ أولاً ثم عوّض x = 2.'),
    },
    {
      id: 'as-math-2-q10',
      type: 'short',
      points: 2,
      stem: L('If f(x) = x³ − 2x, find f′(2).', 'إذا كانت f(x) = x³ − 2x فأوجد f′(2).'),
      acceptedAnswers: ['10', '10.0', '+10'],
      explanation: L(
        'f′(x) = 3x² − 2, so f′(2) = 3(4) − 2 = 10.',
        'f′(x) = 3x² − 2، إذن f′(2) = 3(4) − 2 = 10.',
      ),
    },
  ],
};

const asMath3: AssessmentSeed = {
  id: 'as-math-3',
  courseId: 'c-math',
  chapterId: 'ch-math-3',
  title: L('Applications of Derivatives Quiz', 'اختبار قصير: تطبيقات المشتقات'),
  kind: 'quiz',
  description: L(
    'Use derivatives to study the behaviour of functions and to solve optimization and motion problems.',
    'وظّف المشتقات في دراسة سلوك الدوال وحلّ مسائل القيم القصوى والحركة.',
  ),
  instructions: [
    L('The quiz has 10 questions and a time limit of 15 minutes.', 'يتكوّن الاختبار من 10 أسئلة ومدّته 15 دقيقة.'),
    L('It includes multiple-choice, true/false, multi-select, short-answer and matching questions.', 'يتضمّن أسئلة اختيار من متعدّد، وصح أو خطأ، واختيار أكثر من إجابة، وإجابة قصيرة، ومطابقة.'),
    L('You can flag a question and come back to it before you submit.', 'يمكنك وضع علامة على أيّ سؤال والعودة إليه قبل التسليم.'),
    L('You need 60% to pass and you have 3 attempts; your best score is recorded.', 'علامة النجاح 60%، ولك 3 محاولات، وتُعتمد أعلى علامة تحصل عليها.'),
  ],
  timeLimitSec: 900,
  passPercent: 60,
  maxAttempts: 3,
  xp: 80,
  questions: [
    {
      id: 'as-math-3-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'At which value of x does f(x) = x² − 4x + 1 have a critical point?',
        'عند أيّ قيمة للمتغيّر x تكون للدالة f(x) = x² − 4x + 1 نقطة حرجة؟',
      ),
      options: opts(S('x = −2'), S('x = 1'), S('x = 4'), S('x = 2')),
      correctOptionIds: ['d'],
      explanation: L(
        'f′(x) = 2x − 4. Setting f′(x) = 0 gives x = 2, which is the only critical point.',
        'f′(x) = 2x − 4. وبمساواة المشتقة بالصفر نحصل على x = 2، وهي النقطة الحرجة الوحيدة.',
      ),
      hint: L('Critical points occur where f′(x) = 0.', 'تقع النقاط الحرجة حيث f′(x) = 0.'),
    },
    {
      id: 'as-math-3-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'A differentiable function f is increasing on an interval when, for every x in that interval,',
        'تكون الدالة القابلة للاشتقاق f متزايدة على فترة إذا تحقّق لكلّ x في تلك الفترة أنّ',
      ),
      options: opts(S('f′(x) > 0'), S('f′(x) < 0'), S('f″(x) = 0'), S('f(x) > 0')),
      correctOptionIds: ['a'],
      explanation: L(
        'A positive first derivative means the tangent slopes upward, so the function is increasing. The sign of f(x) itself says nothing about increase or decrease.',
        'المشتقة الأولى الموجبة تعني أنّ ميل المماس موجب، فالدالة متزايدة. أما إشارة f(x) نفسها فلا تدلّ على التزايد أو التناقص.',
      ),
    },
    {
      id: 'as-math-3-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'Every critical point of a function is either a local maximum or a local minimum.',
        'كلّ نقطة حرجة للدالة هي قيمة عظمى محلية أو قيمة صغرى محلية.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'A critical point can be neither. For f(x) = x³, f′(0) = 0 but the function keeps increasing through x = 0, so there is no maximum or minimum there.',
        'قد لا تكون النقطة الحرجة عظمى ولا صغرى. ففي f(x) = x³ نجد f′(0) = 0، لكنّ الدالة تبقى متزايدة عند x = 0، فلا قيمة عظمى ولا صغرى هناك.',
      ),
      hint: L('Think about the graph of y = x³ at the origin.', 'فكّر في منحنى y = x³ عند نقطة الأصل.'),
    },
    {
      id: 'as-math-3-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'At which value of x does f(x) = x³ − 3x have a local minimum?',
        'عند أيّ قيمة للمتغيّر x تكون للدالة f(x) = x³ − 3x قيمة صغرى محلية؟',
      ),
      options: opts(S('x = −1'), S('x = 0'), S('x = 1'), S('x = 3')),
      correctOptionIds: ['c'],
      explanation: L(
        'f′(x) = 3x² − 3 = 0 gives x = −1 and x = 1. Since f″(x) = 6x, f″(1) = 6 > 0, so there is a local minimum at x = 1; f″(−1) = −6 < 0 gives a local maximum at x = −1.',
        'f′(x) = 3x² − 3 = 0 تعطي x = −1 و x = 1. وبما أنّ f″(x) = 6x فإنّ f″(1) = 6 > 0، فللدالة قيمة صغرى محلية عند x = 1، أما f″(−1) = −6 < 0 فتدلّ على قيمة عظمى محلية عند x = −1.',
      ),
      hint: L('Find the critical points, then test each one with f″.', 'أوجد النقاط الحرجة ثم اختبر كلّاً منها بالمشتقة الثانية.'),
    },
    {
      id: 'as-math-3-q5',
      type: 'tf',
      points: 1,
      stem: L(
        'If f′(c) = 0 and f″(c) < 0, then f has a local maximum at x = c.',
        'إذا كانت f′(c) = 0 و f″(c) < 0 فإنّ للدالة f قيمة عظمى محلية عند x = c.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'This is the second derivative test: a horizontal tangent on a graph that is concave down marks the top of a hill.',
        'هذا هو اختبار المشتقة الثانية: مماس أفقي على منحنى مقعّر إلى الأسفل يعني أننا عند قمّة.',
      ),
    },
    {
      id: 'as-math-3-q6',
      type: 'mcq',
      points: 1,
      stem: L(
        'A rectangle has a perimeter of 40 m. What is the largest possible area of the rectangle?',
        'مستطيل محيطه 40 m. ما أكبر مساحة ممكنة له؟',
      ),
      options: opts(S('80 m²'), S('100 m²'), S('96 m²'), S('120 m²')),
      correctOptionIds: ['b'],
      explanation: L(
        'If the length is x, the width is 20 − x and A(x) = x(20 − x) = 20x − x². A′(x) = 20 − 2x = 0 gives x = 10, so the maximum area is 10 × 10 = 100 m².',
        'إذا كان الطول x فالعرض 20 − x والمساحة A(x) = x(20 − x) = 20x − x². وبمساواة A′(x) = 20 − 2x بالصفر نجد x = 10، فأكبر مساحة 10 × 10 = 100 m².',
      ),
      hint: L('Write the area as a function of one side only.', 'اكتب المساحة دالةً في أحد البعدين فقط.'),
    },
    {
      id: 'as-math-3-q7',
      type: 'mcq',
      points: 1,
      stem: L(
        'The position of a particle is s(t) = t³ − 6t² + 9t, where s is in metres and t in seconds. What is its velocity at t = 2 s?',
        'موقع جسيم يُعطى بالعلاقة s(t) = t³ − 6t² + 9t، حيث s بالمتر و t بالثانية. ما سرعته المتجهة عند t = 2 s؟',
      ),
      options: opts(S('9 m/s'), S('−3 m/s'), S('0 m/s'), S('3 m/s')),
      correctOptionIds: ['b'],
      explanation: L(
        'Velocity is the derivative of position: v(t) = 3t² − 12t + 9. At t = 2, v = 12 − 24 + 9 = −3 m/s; the negative sign means the particle is moving in the negative direction.',
        'السرعة المتجهة هي مشتقة الموقع: v(t) = 3t² − 12t + 9. وعند t = 2 تكون v = 12 − 24 + 9 = −3 m/s، والإشارة السالبة تعني أنّ الجسيم يتحرّك في الاتجاه السالب.',
      ),
    },
    {
      id: 'as-math-3-q8',
      type: 'multi',
      points: 2,
      stem: L(
        'Select all the values of x at which f(x) = x³ − 12x has a critical point.',
        'اختر جميع قيم x التي تكون عندها للدالة f(x) = x³ − 12x نقطة حرجة.',
      ),
      options: opts(S('x = −2'), S('x = 0'), S('x = 2'), S('x = 12')),
      correctOptionIds: ['a', 'c'],
      explanation: L(
        'f′(x) = 3x² − 12 = 3(x − 2)(x + 2), which is zero at x = −2 and x = 2 only.',
        'f′(x) = 3x² − 12 = 3(x − 2)(x + 2)، وهي تساوي صفراً عند x = −2 و x = 2 فقط.',
      ),
      hint: L('Solve 3x² − 12 = 0.', 'حُلّ المعادلة 3x² − 12 = 0.'),
    },
    {
      id: 'as-math-3-q9',
      type: 'short',
      points: 2,
      stem: L(
        'A farmer has 60 m of fencing to enclose a rectangular field along a straight river; no fence is needed on the river side. What is the maximum area of the field, in m²?',
        'لدى مزارع سياج طوله 60 m يريد أن يحيط به حقلاً مستطيلاً يقع أحد أضلاعه على ضفّة نهر مستقيمة، فلا يحتاج ذلك الضلع إلى سياج. ما أكبر مساحة ممكنة للحقل بوحدة m²؟',
      ),
      acceptedAnswers: ['450', '450 m²', '450 m2', '450m²', '450m2', '450 م²', '450 م2', '450 متر مربع', '450.0'],
      explanation: L(
        'Let x be each side perpendicular to the river; the side parallel to it is 60 − 2x. A(x) = x(60 − 2x) = 60x − 2x², and A′(x) = 60 − 4x = 0 gives x = 15. The field is 15 m by 30 m, so the maximum area is 450 m².',
        'ليكن x طول كلٍّ من الضلعين العموديين على النهر، فيكون الضلع الموازي له 60 − 2x. A(x) = x(60 − 2x) = 60x − 2x²، وبمساواة A′(x) = 60 − 4x بالصفر نجد x = 15. فأبعاد الحقل 15 m و 30 m، وأكبر مساحة 450 m².',
      ),
      hint: L('Only three sides are fenced: 2x + y = 60.', 'السياج يحيط بثلاثة أضلاع فقط: 2x + y = 60.'),
    },
    {
      id: 'as-math-3-q10',
      type: 'matching',
      points: 2,
      stem: L('Match each function with its derivative.', 'طابق كلّ دالة مع مشتقتها.'),
      pairs: [
        { id: 'p1', left: S('x³'), right: S('3x²') },
        { id: 'p2', left: S('sin x'), right: S('cos x') },
        { id: 'p3', left: S('e^(2x)'), right: S('2e^(2x)') },
        { id: 'p4', left: S('ln x'), right: S('1/x') },
      ],
      explanation: L(
        'x³ follows the power rule, the derivative of sin x is cos x, e^(2x) needs the chain rule, giving 2e^(2x), and the derivative of ln x is 1/x.',
        'نشتقّ x³ بقاعدة القوة، ومشتقة sin x هي cos x، ونشتقّ e^(2x) بقاعدة السلسلة فنحصل على 2e^(2x)، ومشتقة ln x هي 1/x.',
      ),
    },
  ],
};

const asMath4: AssessmentSeed = {
  id: 'as-math-4',
  courseId: 'c-math',
  chapterId: 'ch-math-4',
  title: L('Integrals Test', 'اختبار: التكامل'),
  kind: 'test',
  description: L(
    'A chapter test on antiderivatives, definite integrals and areas under curves.',
    'اختبار الوحدة في الدالة الأصلية والتكامل المحدود والمساحة تحت المنحنى.',
  ),
  instructions: [
    L('The test has 8 questions and a time limit of 15 minutes.', 'يتكوّن الاختبار من 8 أسئلة ومدّته 15 دقيقة.'),
    L('The test opens at the scheduled time; make sure your connection is stable before you start.', 'يُفتح الاختبار في موعده المحدّد، فتأكّد من استقرار اتصالك بالإنترنت قبل البدء.'),
    L('You need 60% to pass and you have 2 attempts.', 'علامة النجاح 60%، ولك محاولتان.'),
  ],
  timeLimitSec: 900,
  passPercent: 60,
  maxAttempts: 2,
  xp: 80,
  questions: [
    {
      id: 'as-math-4-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is ∫ x² dx?', 'ما ناتج ∫ x² dx؟'),
      options: opts(S('x³/3 + C'), S('2x + C'), S('x³ + C'), S('3x³ + C')),
      correctOptionIds: ['a'],
      explanation: L(
        'Power rule for integration: raise the exponent by one and divide by the new exponent, giving x³/3 + C.',
        'قاعدة القوة في التكامل: نزيد الأُسّ واحداً ونقسم على الأُسّ الجديد، فنحصل على x³/3 + C.',
      ),
    },
    {
      id: 'as-math-4-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is ∫ (4x³ − 2x) dx?', 'ما ناتج ∫ (4x³ − 2x) dx؟'),
      options: opts(S('12x² − 2 + C'), S('x⁴ − x² + C'), S('x⁴ − 2x² + C'), S('4x⁴ − x² + C')),
      correctOptionIds: ['b'],
      explanation: L(
        'Integrate term by term: 4x³ gives 4·x⁴/4 = x⁴ and 2x gives 2·x²/2 = x², so the result is x⁴ − x² + C.',
        'نكامل حدّاً حدّاً: تكامل 4x³ هو 4·x⁴/4 = x⁴، وتكامل 2x هو 2·x²/2 = x²، فالناتج x⁴ − x² + C.',
      ),
      hint: L('Check your answer by differentiating it.', 'تحقّق من إجابتك باشتقاقها.'),
    },
    {
      id: 'as-math-4-q3',
      type: 'tf',
      points: 1,
      stem: L('∫ cos x dx = sin x + C', '∫ cos x dx = sin x + C'),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'The derivative of sin x is cos x, so sin x + C is the antiderivative of cos x.',
        'مشتقة sin x هي cos x، فتكون sin x + C هي الدالة الأصلية للدالة cos x.',
      ),
    },
    {
      id: 'as-math-4-q4',
      type: 'mcq',
      points: 1,
      stem: L('What is the value of the definite integral of 3x² from x = 0 to x = 2?', 'ما قيمة التكامل المحدود للدالة 3x² من x = 0 إلى x = 2؟'),
      options: opts(S('4'), S('8'), S('6'), S('12')),
      correctOptionIds: ['b'],
      explanation: L(
        'An antiderivative of 3x² is x³. Evaluating from 0 to 2 gives 2³ − 0³ = 8.',
        'الدالة الأصلية للدالة 3x² هي x³. وبالتعويض من 0 إلى 2 نحصل على 2³ − 0³ = 8.',
      ),
      hint: L('Use F(b) − F(a).', 'استخدم F(b) − F(a).'),
    },
    {
      id: 'as-math-4-q5',
      type: 'mcq',
      points: 1,
      stem: L('For x > 0, what is ∫ (1/x) dx?', 'عندما x > 0، ما ناتج ∫ (1/x) dx؟'),
      options: opts(S('−1/x² + C'), S('1/x² + C'), S('x·ln x + C'), S('ln x + C')),
      correctOptionIds: ['d'],
      explanation: L(
        'The power rule fails for n = −1. Because the derivative of ln x is 1/x, the integral of 1/x is ln x + C for x > 0.',
        'لا تصلح قاعدة القوة عندما n = −1. ولأنّ مشتقة ln x هي 1/x، فإنّ تكامل 1/x هو ln x + C عندما x > 0.',
      ),
    },
    {
      id: 'as-math-4-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'The value of a definite integral always includes an arbitrary constant C.',
        'قيمة التكامل المحدود تتضمّن دائماً ثابتاً اختياريّاً C.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'A definite integral is a number. The constant cancels when we calculate F(b) − F(a); only indefinite integrals carry + C.',
        'التكامل المحدود عدد. ويُختصر الثابت عند حساب F(b) − F(a)، ولا يظهر + C إلا في التكامل غير المحدود.',
      ),
    },
    {
      id: 'as-math-4-q7',
      type: 'mcq',
      points: 1,
      stem: L(
        'What is the area between the line y = 2x + 1 and the x-axis from x = 0 to x = 3?',
        'ما المساحة المحصورة بين المستقيم y = 2x + 1 ومحور x من x = 0 إلى x = 3؟',
      ),
      options: opts(L('9 square units', '9 وحدات مربّعة'), L('10 square units', '10 وحدات مربّعة'), L('12 square units', '12 وحدة مربّعة'), L('15 square units', '15 وحدة مربّعة')),
      correctOptionIds: ['c'],
      explanation: L(
        'The line is above the x-axis on [0, 3], so the area is the integral of 2x + 1: [x² + x] from 0 to 3 = 9 + 3 = 12.',
        'المستقيم يقع فوق محور x على الفترة [0, 3]، فالمساحة هي تكامل 2x + 1: [x² + x] من 0 إلى 3 = 9 + 3 = 12.',
      ),
      hint: L('An antiderivative of 2x + 1 is x² + x.', 'الدالة الأصلية للدالة 2x + 1 هي x² + x.'),
    },
    {
      id: 'as-math-4-q8',
      type: 'short',
      points: 2,
      stem: L('Evaluate the definite integral of 2x from x = 1 to x = 4.', 'أوجد قيمة التكامل المحدود للدالة 2x من x = 1 إلى x = 4.'),
      acceptedAnswers: ['15', '15.0', '+15'],
      explanation: L(
        'An antiderivative of 2x is x². Evaluating from 1 to 4 gives 4² − 1² = 16 − 1 = 15.',
        'الدالة الأصلية للدالة 2x هي x². وبالتعويض من 1 إلى 4 نحصل على 4² − 1² = 16 − 1 = 15.',
      ),
      hint: L('Remember to subtract the value at the lower limit.', 'تذكّر أن تطرح القيمة عند الحدّ السفلي.'),
    },
  ],
};

/* ───────────── Physics ───────────── */

const asPhys1: AssessmentSeed = {
  id: 'as-phys-1',
  courseId: 'c-phys',
  chapterId: 'ch-phys-1',
  title: L('Electric Fields Quiz', 'اختبار قصير: المجال الكهربائي'),
  kind: 'quiz',
  description: L(
    'Review electric charge, Coulomb’s law, field strength and field lines.',
    'راجع الشحنة الكهربائية وقانون كولوم وشدّة المجال وخطوط المجال.',
  ),
  instructions: [
    L('The quiz has 8 questions and a time limit of 10 minutes.', 'يتكوّن الاختبار من 8 أسئلة ومدّته 10 دقائق.'),
    L('A calculator is allowed. Take k = 9 × 10⁹ N·m²/C² where needed.', 'يُسمح باستخدام الآلة الحاسبة. اعتبر k = 9 × 10⁹ N·m²/C² عند الحاجة.'),
    L('You need 60% to pass and you have 3 attempts.', 'علامة النجاح 60%، ولك 3 محاولات.'),
    L('Passing this quiz unlocks the Electric Circuits chapter.', 'النجاح في هذا الاختبار يفتح لك وحدة الدارات الكهربائية.'),
  ],
  timeLimitSec: 600,
  passPercent: 60,
  maxAttempts: 3,
  xp: 60,
  questions: [
    {
      id: 'as-phys-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'The distance between two point charges is doubled. The electric force between them becomes',
        'إذا ضوعفت المسافة بين شحنتين نقطيتين فإنّ القوة الكهربائية المتبادلة بينهما تصبح',
      ),
      options: opts(
        L('half as large', 'نصف قيمتها الأصلية'),
        L('one quarter as large', 'ربع قيمتها الأصلية'),
        L('twice as large', 'ضعف قيمتها الأصلية'),
        L('four times as large', 'أربعة أمثال قيمتها الأصلية'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'Coulomb’s force is proportional to 1/r². Doubling r makes r² four times larger, so the force falls to one quarter.',
        'القوة في قانون كولوم تتناسب مع 1/r². ومضاعفة r تجعل r² أربعة أمثالها، فتنخفض القوة إلى الربع.',
      ),
      hint: L('The force depends on the square of the distance.', 'القوة تعتمد على مربّع المسافة.'),
    },
    {
      id: 'as-phys-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is the SI unit of electric charge?', 'ما وحدة قياس الشحنة الكهربائية في النظام الدولي؟'),
      options: opts(L('Coulomb', 'الكولوم'), L('Ampere', 'الأمبير'), L('Volt', 'الفولت'), L('Newton', 'النيوتن')),
      correctOptionIds: ['a'],
      explanation: L(
        'Charge is measured in coulombs (C). The ampere measures current, the volt measures potential difference and the newton measures force.',
        'تُقاس الشحنة بالكولوم (C). أما الأمبير فوحدة التيار، والفولت وحدة فرق الجهد، والنيوتن وحدة القوة.',
      ),
    },
    {
      id: 'as-phys-1-q3',
      type: 'tf',
      points: 1,
      stem: L('Two charges of the same sign attract each other.', 'الشحنتان المتشابهتان في النوع تتجاذبان.'),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'Like charges repel; only charges of opposite sign attract.',
        'الشحنات المتشابهة تتنافر، ولا تتجاذب إلا الشحنات المختلفة في النوع.',
      ),
    },
    {
      id: 'as-phys-1-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'A charge of 2 × 10⁻⁶ C experiences a force of 6 × 10⁻³ N in an electric field. What is the field strength at that point?',
        'شحنة مقدارها 2 × 10⁻⁶ C تتأثّر بقوة مقدارها 6 × 10⁻³ N في مجال كهربائي. ما شدّة المجال عند تلك النقطة؟',
      ),
      options: opts(S('300 N/C'), S('3000 N/C'), S('3 N/C'), S('1.2 × 10⁻⁸ N/C')),
      correctOptionIds: ['b'],
      explanation: L(
        'E = F/q = (6 × 10⁻³) ÷ (2 × 10⁻⁶) = 3 × 10³ N/C = 3000 N/C.',
        'E = F/q = (6 × 10⁻³) ÷ (2 × 10⁻⁶) = 3 × 10³ N/C = 3000 N/C.',
      ),
      hint: L('Use E = F/q and take care with the powers of ten.', 'استخدم E = F/q وانتبه لقوى العشرة.'),
    },
    {
      id: 'as-phys-1-q5',
      type: 'mcq',
      points: 1,
      stem: L('In which direction do electric field lines point?', 'في أيّ اتجاه تتّجه خطوط المجال الكهربائي؟'),
      options: opts(
        L('Toward positive charges and away from negative charges', 'نحو الشحنات الموجبة ومبتعدةً عن الشحنات السالبة'),
        L('In closed circles around every charge', 'في دوائر مغلقة حول كلّ شحنة'),
        L('Always vertically upward', 'إلى الأعلى رأسيّاً دائماً'),
        L('Away from positive charges and toward negative charges', 'مبتعدةً عن الشحنات الموجبة ونحو الشحنات السالبة'),
      ),
      correctOptionIds: ['d'],
      explanation: L(
        'The field direction is defined as the direction of the force on a positive test charge, which is pushed away from positive charges and pulled toward negative ones.',
        'يُعرَّف اتجاه المجال بأنه اتجاه القوة المؤثّرة في شحنة اختبار موجبة، وهذه الشحنة تتنافر مع الشحنات الموجبة وتنجذب إلى السالبة.',
      ),
    },
    {
      id: 'as-phys-1-q6',
      type: 'tf',
      points: 1,
      stem: L('Electric field lines never cross each other.', 'خطوط المجال الكهربائي لا تتقاطع أبداً.'),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'If two lines crossed, the field would have two different directions at the same point, which is impossible.',
        'لو تقاطع خطّان لكان للمجال اتجاهان مختلفان عند النقطة نفسها، وهذا غير ممكن.',
      ),
    },
    {
      id: 'as-phys-1-q7',
      type: 'mcq',
      points: 1,
      stem: L(
        'Two point charges exert a force F on each other. If one of the charges is doubled and the distance stays the same, the force becomes',
        'تؤثّر شحنتان نقطيتان إحداهما في الأخرى بقوة F. إذا ضوعف مقدار إحدى الشحنتين مع ثبات المسافة فإنّ القوة تصبح',
      ),
      options: opts(S('F/2'), S('F'), S('2F'), S('4F')),
      correctOptionIds: ['c'],
      explanation: L(
        'The force is proportional to the product q₁·q₂. Doubling one charge doubles the product, so the force becomes 2F.',
        'القوة تتناسب طرديّاً مع حاصل الضرب q₁·q₂. ومضاعفة إحدى الشحنتين تضاعف حاصل الضرب، فتصبح القوة 2F.',
      ),
      hint: L('Look at how F depends on q₁ and q₂ in Coulomb’s law.', 'تأمّل كيف تعتمد F على q₁ و q₂ في قانون كولوم.'),
    },
    {
      id: 'as-phys-1-q8',
      type: 'matching',
      points: 2,
      stem: L('Match each physical quantity with its SI unit.', 'طابق كلّ كمية فيزيائية مع وحدة قياسها في النظام الدولي.'),
      pairs: [
        { id: 'p1', left: L('Electric charge', 'الشحنة الكهربائية'), right: L('coulomb (C)', 'كولوم (C)') },
        { id: 'p2', left: L('Electric field strength', 'شدّة المجال الكهربائي'), right: L('newton per coulomb (N/C)', 'نيوتن لكلّ كولوم (N/C)') },
        { id: 'p3', left: L('Electric potential', 'الجهد الكهربائي'), right: L('volt (V)', 'فولت (V)') },
        { id: 'p4', left: L('Force', 'القوة'), right: L('newton (N)', 'نيوتن (N)') },
      ],
      explanation: L(
        'Charge is measured in coulombs, field strength in newtons per coulomb (force per unit charge), potential in volts (joules per coulomb) and force in newtons.',
        'تُقاس الشحنة بالكولوم، وشدّة المجال بالنيوتن لكلّ كولوم (قوة لكلّ وحدة شحنة)، والجهد بالفولت (جول لكلّ كولوم)، والقوة بالنيوتن.',
      ),
    },
  ],
};

const asPhys2: AssessmentSeed = {
  id: 'as-phys-2',
  courseId: 'c-phys',
  chapterId: 'ch-phys-2',
  title: L('Electric Circuits Test', 'اختبار: الدارات الكهربائية'),
  kind: 'test',
  description: L(
    'A chapter test on Ohm’s law, series and parallel circuits and electrical power.',
    'اختبار الوحدة في قانون أوم ودارات التوالي والتوازي والقدرة الكهربائية.',
  ),
  instructions: [
    L('The test has 10 questions and a time limit of 15 minutes.', 'يتكوّن الاختبار من 10 أسئلة ومدّته 15 دقيقة.'),
    L('A calculator is allowed. Write numerical answers with their unit where possible.', 'يُسمح باستخدام الآلة الحاسبة. اكتب الإجابات العددية مع وحدتها ما أمكن.'),
    L('The test opens at the scheduled time and closes automatically when the timer ends.', 'يُفتح الاختبار في موعده المحدّد ويُغلق تلقائيّاً عند انتهاء الوقت.'),
    L('You need 60% to pass and you have 2 attempts.', 'علامة النجاح 60%، ولك محاولتان.'),
  ],
  timeLimitSec: 900,
  passPercent: 60,
  maxAttempts: 2,
  xp: 80,
  questions: [
    {
      id: 'as-phys-2-q1',
      type: 'mcq',
      points: 1,
      stem: L('Which equation expresses Ohm’s law?', 'أيّ العلاقات الآتية تعبّر عن قانون أوم؟'),
      options: opts(S('V = I / R'), S('V = R / I'), S('V = I·R'), S('V = I²·R')),
      correctOptionIds: ['c'],
      explanation: L(
        'Ohm’s law states that the voltage across a conductor equals the current through it multiplied by its resistance: V = I·R.',
        'ينصّ قانون أوم على أنّ فرق الجهد بين طرفَي موصل يساوي حاصل ضرب التيار المارّ فيه في مقاومته: V = I·R.',
      ),
    },
    {
      id: 'as-phys-2-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is the unit of electrical resistance?', 'ما وحدة قياس المقاومة الكهربائية؟'),
      options: opts(L('Watt (W)', 'الواط (W)'), L('Volt (V)', 'الفولت (V)'), L('Ampere (A)', 'الأمبير (A)'), L('Ohm (Ω)', 'الأوم (Ω)')),
      correctOptionIds: ['d'],
      explanation: L(
        'Resistance is measured in ohms: 1 Ω = 1 V/A. The watt measures power, the volt potential difference and the ampere current.',
        'تُقاس المقاومة بالأوم: 1 Ω = 1 V/A. أما الواط فوحدة القدرة، والفولت وحدة فرق الجهد، والأمبير وحدة التيار.',
      ),
    },
    {
      id: 'as-phys-2-q3',
      type: 'short',
      points: 2,
      stem: L(
        'A 12 V battery is connected across a 4 Ω resistor. What is the current in the resistor, in amperes?',
        'وُصلت بطارية جهدها 12 V بمقاومة مقدارها 4 Ω. ما شدّة التيار المارّ في المقاومة بوحدة الأمبير؟',
      ),
      acceptedAnswers: ['3', '3 A', '3A', '3.0', '3.0 A', '3 amperes', '3 amps', '3 أمبير'],
      explanation: L(
        'I = V/R = 12 ÷ 4 = 3 A.',
        'I = V/R = 12 ÷ 4 = 3 A.',
      ),
      hint: L('Rearrange V = I·R to find I.', 'أعد ترتيب العلاقة V = I·R لإيجاد I.'),
    },
    {
      id: 'as-phys-2-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'A 6 Ω resistor and a 3 Ω resistor are connected in series. What is their total resistance?',
        'وُصلت مقاومتان 6 Ω و 3 Ω على التوالي. ما المقاومة المكافئة لهما؟',
      ),
      options: opts(S('2 Ω'), S('9 Ω'), S('3 Ω'), S('18 Ω')),
      correctOptionIds: ['b'],
      explanation: L(
        'In series the resistances add: R = 6 + 3 = 9 Ω.',
        'في التوصيل على التوالي تُجمع المقاومات: R = 6 + 3 = 9 Ω.',
      ),
    },
    {
      id: 'as-phys-2-q5',
      type: 'mcq',
      points: 1,
      stem: L(
        'The same 6 Ω and 3 Ω resistors are now connected in parallel. What is their total resistance?',
        'وُصلت المقاومتان نفساهما 6 Ω و 3 Ω على التوازي. ما المقاومة المكافئة لهما؟',
      ),
      options: opts(S('2 Ω'), S('4.5 Ω'), S('9 Ω'), S('18 Ω')),
      correctOptionIds: ['a'],
      explanation: L(
        '1/R = 1/6 + 1/3 = 1/6 + 2/6 = 3/6, so R = 2 Ω. The total is smaller than the smallest branch.',
        '1/R = 1/6 + 1/3 = 1/6 + 2/6 = 3/6، إذن R = 2 Ω. والمقاومة المكافئة أصغر من أصغر مقاومة في الفروع.',
      ),
      hint: L('Use 1/R = 1/R₁ + 1/R₂.', 'استخدم العلاقة 1/R = 1/R₁ + 1/R₂.'),
    },
    {
      id: 'as-phys-2-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'In a series circuit the current is the same through every component.',
        'في دارة التوالي يكون التيار متساوياً في جميع العناصر.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'There is only one path, so all the charge that passes through one component must pass through the next.',
        'في دارة التوالي مسار واحد فقط، فكلّ الشحنة التي تمرّ في عنصر تمرّ في العنصر الذي يليه.',
      ),
    },
    {
      id: 'as-phys-2-q7',
      type: 'tf',
      points: 1,
      stem: L(
        'Adding more resistors in parallel increases the total resistance of a circuit.',
        'إضافة مقاومات أخرى على التوازي تزيد المقاومة المكافئة للدارة.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'Each new parallel branch gives the current an extra path, so the total resistance decreases.',
        'كلّ فرع جديد على التوازي يتيح للتيار مساراً إضافيّاً، فتقلّ المقاومة المكافئة.',
      ),
    },
    {
      id: 'as-phys-2-q8',
      type: 'mcq',
      points: 1,
      stem: L(
        'A resistor carries a current of 2 A when the voltage across it is 10 V. How much power does it dissipate?',
        'يمرّ في مقاومة تيار شدّته 2 A عندما يكون فرق الجهد بين طرفيها 10 V. ما القدرة التي تستهلكها؟',
      ),
      options: opts(S('5 W'), S('12 W'), S('20 W'), S('40 W')),
      correctOptionIds: ['c'],
      explanation: L(
        'P = I·V = 2 × 10 = 20 W.',
        'P = I·V = 2 × 10 = 20 W.',
      ),
      hint: L('Power equals current multiplied by voltage.', 'القدرة تساوي حاصل ضرب التيار في فرق الجهد.'),
    },
    {
      id: 'as-phys-2-q9',
      type: 'multi',
      points: 2,
      stem: L(
        'Select all the statements that are true for a parallel circuit.',
        'اختر جميع العبارات الصحيحة في دارة التوازي.',
      ),
      options: opts(
        L('The voltage across every branch is the same.', 'فرق الجهد متساوٍ على جميع الفروع.'),
        L('The total current equals the sum of the branch currents.', 'التيار الكلّي يساوي مجموع تيارات الفروع.'),
        L('The current is the same in every branch, whatever its resistance.', 'التيار متساوٍ في جميع الفروع مهما اختلفت مقاوماتها.'),
        L('If one branch is opened, the other branches keep working.', 'إذا فُتح أحد الفروع استمرّت الفروع الأخرى في العمل.'),
      ),
      correctOptionIds: ['a', 'b', 'd'],
      explanation: L(
        'Every branch is connected directly across the supply, so the voltages are equal and the branches work independently; the currents add at the junction. The branch currents are equal only if the resistances are equal.',
        'يتّصل كلّ فرع مباشرة بطرفَي المصدر، فتتساوى الجهود وتعمل الفروع مستقلّة بعضها عن بعض، وتُجمع التيارات عند نقطة التفرّع. ولا تتساوى تيارات الفروع إلا إذا تساوت مقاوماتها.',
      ),
      hint: L('Think about how the lamps in a house are wired.', 'فكّر في طريقة توصيل المصابيح في المنزل.'),
    },
    {
      id: 'as-phys-2-q10',
      type: 'mcq',
      points: 1,
      stem: L(
        'How should an ammeter be connected to measure the current through a component?',
        'كيف يوصَل الأميتر لقياس التيار المارّ في عنصر كهربائي؟',
      ),
      options: opts(
        L('In parallel with the component', 'على التوازي مع العنصر'),
        L('In series with the component', 'على التوالي مع العنصر'),
        L('Directly across the battery terminals', 'بين قطبَي البطارية مباشرة'),
        L('It makes no difference', 'لا فرق بين طرق التوصيل'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'The current to be measured must flow through the ammeter, so it is connected in series. A voltmeter, in contrast, is connected in parallel.',
        'يجب أن يمرّ التيار المراد قياسه في الأميتر نفسه، ولذلك يوصَل على التوالي. أما الفولتميتر فيوصَل على التوازي.',
      ),
    },
  ],
};

/* ───────────── Chemistry ───────────── */

const asChem1: AssessmentSeed = {
  id: 'as-chem-1',
  courseId: 'c-chem',
  chapterId: 'ch-chem-1',
  title: L('Hydrocarbons Quiz', 'اختبار قصير: الهيدروكربونات'),
  kind: 'quiz',
  description: L(
    'Test your knowledge of alkanes, alkenes, their formulas, names and reactions.',
    'اختبر معرفتك بالألكانات والألكينات وصيغها وأسمائها وتفاعلاتها.',
  ),
  instructions: [
    L('The quiz has 10 questions and a time limit of 10 minutes.', 'يتكوّن الاختبار من 10 أسئلة ومدّته 10 دقائق.'),
    L('Complete all three lessons of the Hydrocarbons chapter before you start.', 'أكمل دروس وحدة الهيدروكربونات الثلاثة قبل البدء.'),
    L('You need 60% to pass and you have 3 attempts.', 'علامة النجاح 60%، ولك 3 محاولات.'),
    L('Passing this quiz unlocks the Functional Groups chapter.', 'النجاح في هذا الاختبار يفتح لك وحدة المجموعات الوظيفية.'),
  ],
  timeLimitSec: 600,
  passPercent: 60,
  maxAttempts: 3,
  xp: 60,
  questions: [
    {
      id: 'as-chem-1-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is the general formula of the alkanes?', 'ما الصيغة العامة للألكانات؟'),
      options: opts(S('CₙH₂ₙ'), S('CₙH₂ₙ₊₂'), S('CₙH₂ₙ₋₂'), S('CₙHₙ')),
      correctOptionIds: ['b'],
      explanation: L(
        'Alkanes are saturated, so they hold the maximum number of hydrogen atoms: CₙH₂ₙ₊₂. CₙH₂ₙ is the formula of alkenes and CₙH₂ₙ₋₂ that of alkynes.',
        'الألكانات مشبعة، فهي تحمل أكبر عدد ممكن من ذرّات الهيدروجين: CₙH₂ₙ₊₂. أما CₙH₂ₙ فصيغة الألكينات، و CₙH₂ₙ₋₂ صيغة الألكاينات.',
      ),
    },
    {
      id: 'as-chem-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is the name of the alkane C₃H₈?', 'ما اسم الألكان C₃H₈؟'),
      options: opts(L('Ethane', 'الإيثان'), L('Butane', 'البيوتان'), L('Propane', 'البروبان'), L('Propene', 'البروبين')),
      correctOptionIds: ['c'],
      explanation: L(
        'Three carbon atoms give the prefix prop-, and the ending -ane shows that all bonds are single: propane.',
        'ثلاث ذرّات كربون يدلّ عليها المقطع «بروب»، والنهاية «ان» تدلّ على أنّ جميع الروابط أحادية: بروبان.',
      ),
      hint: L('Count the carbon atoms: meth-, eth-, prop-, but-.', 'عُدّ ذرّات الكربون: ميث، إيث، بروب، بيوت.'),
    },
    {
      id: 'as-chem-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'Alkenes contain at least one carbon–carbon double bond.',
        'تحتوي الألكينات على رابطة ثنائية واحدة على الأقلّ بين ذرّتَي كربون.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'The C=C double bond is what defines the alkene family and makes these compounds unsaturated.',
        'الرابطة الثنائية C=C هي ما يميّز عائلة الألكينات ويجعل مركّباتها غير مشبعة.',
      ),
    },
    {
      id: 'as-chem-1-q4',
      type: 'mcq',
      points: 1,
      stem: L('What is the molecular formula of ethene?', 'ما الصيغة الجزيئية للإيثين؟'),
      options: opts(S('C₂H₆'), S('C₂H₂'), S('CH₄'), S('C₂H₄')),
      correctOptionIds: ['d'],
      explanation: L(
        'Ethene is the alkene with two carbon atoms. Using CₙH₂ₙ with n = 2 gives C₂H₄. C₂H₆ is ethane and C₂H₂ is ethyne.',
        'الإيثين ألكين فيه ذرّتا كربون. وبتطبيق الصيغة CₙH₂ₙ عند n = 2 نحصل على C₂H₄. أما C₂H₆ فهو الإيثان و C₂H₂ هو الإيثاين.',
      ),
      hint: L('The ending -ene tells you which general formula to use.', 'النهاية «ين» تدلّك على الصيغة العامة المناسبة.'),
    },
    {
      id: 'as-chem-1-q5',
      type: 'mcq',
      points: 1,
      stem: L('Which of the following is an unsaturated hydrocarbon?', 'أيّ المركّبات الآتية هيدروكربون غير مشبع؟'),
      options: opts(L('Propene', 'البروبين'), L('Methane', 'الميثان'), L('Butane', 'البيوتان'), L('Ethane', 'الإيثان')),
      correctOptionIds: ['a'],
      explanation: L(
        'Propene, C₃H₆, has a C=C double bond, so it is unsaturated. Methane, ethane and butane are alkanes with single bonds only.',
        'في البروبين C₃H₆ رابطة ثنائية C=C، فهو غير مشبع. أما الميثان والإيثان والبيوتان فألكانات روابطها أحادية فقط.',
      ),
    },
    {
      id: 'as-chem-1-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'Alkanes quickly decolourise bromine water at room temperature.',
        'تزيل الألكانات لون ماء البروم بسرعة عند درجة حرارة الغرفة.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'It is alkenes that decolourise bromine water, by an addition reaction across the double bond. Alkanes have no double bond and leave the solution orange.',
        'الألكينات هي التي تزيل لون ماء البروم بتفاعل إضافة على الرابطة الثنائية. أما الألكانات فلا رابطة ثنائية فيها، ويبقى المحلول برتقاليّاً.',
      ),
      hint: L('Which family is detected with the bromine water test?', 'ما العائلة التي يُكشف عنها بماء البروم؟'),
    },
    {
      id: 'as-chem-1-q7',
      type: 'mcq',
      points: 1,
      stem: L('How many hydrogen atoms are there in one molecule of pentane?', 'كم عدد ذرّات الهيدروجين في جزيء واحد من البنتان؟'),
      options: opts(S('5'), S('10'), S('12'), S('14')),
      correctOptionIds: ['c'],
      explanation: L(
        'Pentane has 5 carbon atoms. From CₙH₂ₙ₊₂, the number of hydrogen atoms is 2(5) + 2 = 12, so pentane is C₅H₁₂.',
        'في البنتان 5 ذرّات كربون. ومن الصيغة CₙH₂ₙ₊₂ يكون عدد ذرّات الهيدروجين 2(5) + 2 = 12، فصيغة البنتان C₅H₁₂.',
      ),
      hint: L('Substitute n = 5 in the general formula of the alkanes.', 'عوّض n = 5 في الصيغة العامة للألكانات.'),
    },
    {
      id: 'as-chem-1-q8',
      type: 'mcq',
      points: 1,
      stem: L(
        'What are the products of the complete combustion of a hydrocarbon in excess oxygen?',
        'ما نواتج الاحتراق التامّ لهيدروكربون في وفرة من الأكسجين؟',
      ),
      options: opts(
        L('Carbon monoxide and hydrogen', 'أول أكسيد الكربون والهيدروجين'),
        L('Carbon dioxide and water', 'ثاني أكسيد الكربون والماء'),
        L('Carbon and water', 'الكربون والماء'),
        L('Carbon dioxide and hydrogen', 'ثاني أكسيد الكربون والهيدروجين'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'With plenty of oxygen, all the carbon is oxidised to CO₂ and all the hydrogen to H₂O. Carbon monoxide and soot form only when oxygen is limited.',
        'عند توافر الأكسجين يتأكسد الكربون كلّه إلى CO₂ والهيدروجين كلّه إلى H₂O. ولا يتكوّن أول أكسيد الكربون أو السخام إلا عند نقص الأكسجين.',
      ),
    },
    {
      id: 'as-chem-1-q9',
      type: 'multi',
      points: 2,
      stem: L('Select all the compounds that are alkanes.', 'اختر جميع المركّبات التي تنتمي إلى الألكانات.'),
      options: opts(S('CH₄'), S('C₂H₄'), S('C₃H₈'), S('C₄H₁₀')),
      correctOptionIds: ['a', 'c', 'd'],
      explanation: L(
        'CH₄, C₃H₈ and C₄H₁₀ all fit CₙH₂ₙ₊₂. C₂H₄ fits CₙH₂ₙ, so it is the alkene ethene.',
        'تنطبق الصيغة CₙH₂ₙ₊₂ على CH₄ و C₃H₈ و C₄H₁₀. أما C₂H₄ فتنطبق عليه الصيغة CₙH₂ₙ، فهو الألكين إيثين.',
      ),
      hint: L('Test each formula against CₙH₂ₙ₊₂.', 'اختبر كلّ صيغة بمقارنتها بالصيغة CₙH₂ₙ₊₂.'),
    },
    {
      id: 'as-chem-1-q10',
      type: 'short',
      points: 2,
      stem: L(
        'Write the name of the straight-chain alkane that has four carbon atoms.',
        'اكتب اسم الألكان ذي السلسلة المستقيمة الذي يحتوي على أربع ذرّات كربون.',
      ),
      acceptedAnswers: ['butane', 'n-butane', 'بيوتان', 'البيوتان', 'بوتان', 'البوتان'],
      explanation: L(
        'Four carbon atoms give the prefix but-, and the ending -ane marks an alkane: butane, C₄H₁₀.',
        'أربع ذرّات كربون يدلّ عليها المقطع «بيوت»، والنهاية «ان» تدلّ على ألكان: بيوتان C₄H₁₀.',
      ),
    },
  ],
};

/* ───────────── Biology ───────────── */

const asBio1: AssessmentSeed = {
  id: 'as-bio-1',
  courseId: 'c-bio',
  chapterId: 'ch-bio-2',
  title: L('Genetics Final', 'الاختبار النهائي: الوراثة'),
  kind: 'exam',
  description: L(
    'The final exam of the course, covering DNA, Mendelian crosses and sex-linked inheritance.',
    'الاختبار النهائي للمادة، ويشمل DNA والتزاوجات المندلية والوراثة المرتبطة بالجنس.',
  ),
  instructions: [
    L('The exam has 10 questions and a time limit of 20 minutes.', 'يتكوّن الاختبار من 10 أسئلة ومدّته 20 دقيقة.'),
    L('Use A for the dominant allele and a for the recessive allele in all crosses.', 'استخدم الرمز A للأليل السائد والرمز a للأليل المتنحّي في جميع التزاوجات.'),
    L('Drawing a Punnett square on paper will help with the cross questions.', 'رسم مربّع بانيت على الورق يساعدك في أسئلة التزاوج.'),
    L('You need 60% to pass and you have 2 attempts.', 'علامة النجاح 60%، ولك محاولتان.'),
  ],
  timeLimitSec: 1200,
  passPercent: 60,
  maxAttempts: 2,
  xp: 100,
  questions: [
    {
      id: 'as-bio-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'An individual that carries two different alleles of a gene is described as',
        'يوصف الفرد الذي يحمل أليلين مختلفين لجين واحد بأنه',
      ),
      options: opts(L('heterozygous', 'غير متماثل الأليلات (هجين)'), L('homozygous', 'متماثل الأليلات (نقيّ)'), L('haploid', 'أحادي المجموعة الكروموسومية'), L('recessive', 'متنحٍّ')),
      correctOptionIds: ['a'],
      explanation: L(
        'Heterozygous means two different alleles (Aa). Homozygous means two identical alleles (AA or aa).',
        'غير متماثل الأليلات يعني أنّ الأليلين مختلفان (Aa). أما متماثل الأليلات فيعني أنهما متماثلان (AA أو aa).',
      ),
    },
    {
      id: 'as-bio-1-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'In the cross Aa × Aa, what fraction of the offspring is expected to show the recessive phenotype?',
        'في التزاوج Aa × Aa، ما نسبة الأبناء المتوقّع أن تظهر عليهم الصفة المتنحّية؟',
      ),
      options: opts(S('0'), S('1/4'), S('1/2'), S('3/4')),
      correctOptionIds: ['b'],
      explanation: L(
        'The Punnett square gives 1 AA : 2 Aa : 1 aa. Only aa shows the recessive phenotype, which is 1 out of 4.',
        'يعطي مربّع بانيت 1 AA : 2 Aa : 1 aa. ولا تظهر الصفة المتنحّية إلا في aa، أي في 1 من كلّ 4.',
      ),
      hint: L('Draw the Punnett square and count the aa boxes.', 'ارسم مربّع بانيت وعُدّ المربّعات التي فيها aa.'),
    },
    {
      id: 'as-bio-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'The phenotype is the combination of alleles that an organism carries.',
        'الطراز الشكلي هو مجموعة الأليلات التي يحملها الكائن الحي.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'The combination of alleles is the genotype. The phenotype is the observable trait that results from it.',
        'مجموعة الأليلات هي الطراز الجيني. أما الطراز الشكلي فهو الصفة الظاهرة الناتجة عنه.',
      ),
    },
    {
      id: 'as-bio-1-q4',
      type: 'mcq',
      points: 1,
      stem: L('In DNA, adenine pairs with which base?', 'في جزيء DNA، بأيّ قاعدة يرتبط الأدينين؟'),
      options: opts(L('Cytosine', 'السايتوسين'), L('Guanine', 'الغوانين'), L('Thymine', 'الثايمين'), L('Uracil', 'اليوراسيل')),
      correctOptionIds: ['c'],
      explanation: L(
        'In DNA, adenine pairs with thymine and cytosine pairs with guanine. Uracil replaces thymine only in RNA.',
        'في DNA يرتبط الأدينين بالثايمين والسايتوسين بالغوانين. ولا يحلّ اليوراسيل محلّ الثايمين إلا في RNA.',
      ),
    },
    {
      id: 'as-bio-1-q5',
      type: 'mcq',
      points: 1,
      stem: L(
        'A homozygous dominant plant (AA) is crossed with a homozygous recessive plant (aa). What is the genotype of the offspring?',
        'أُجري تزاوج بين نبات نقيّ سائد (AA) ونبات نقيّ متنحٍّ (aa). ما الطراز الجيني للأبناء؟',
      ),
      options: opts(L('All AA', 'جميعهم AA'), L('All aa', 'جميعهم aa'), L('Half AA and half aa', 'نصفهم AA ونصفهم aa'), L('All Aa', 'جميعهم Aa')),
      correctOptionIds: ['d'],
      explanation: L(
        'One parent gives only A gametes and the other gives only a gametes, so every offspring is Aa and shows the dominant trait.',
        'أحد الأبوين يعطي جاميتات A فقط والآخر يعطي جاميتات a فقط، فيكون جميع الأبناء Aa وتظهر عليهم الصفة السائدة.',
      ),
    },
    {
      id: 'as-bio-1-q6',
      type: 'tf',
      points: 1,
      stem: L('In humans, males have the sex chromosomes XY.', 'في الإنسان يحمل الذكر الكروموسومين الجنسيين XY.'),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'Human males are XY and females are XX.',
        'الذكر في الإنسان XY والأنثى XX.',
      ),
    },
    {
      id: 'as-bio-1-q7',
      type: 'mcq',
      points: 1,
      stem: L('How many chromosomes does a human body cell contain?', 'كم عدد الكروموسومات في خلية جسمية من خلايا الإنسان؟'),
      options: opts(S('23'), S('44'), S('46'), S('48')),
      correctOptionIds: ['c'],
      explanation: L(
        'Human body cells have 46 chromosomes in 23 pairs. Gametes have 23.',
        'في الخلية الجسمية للإنسان 46 كروموسوماً في 23 زوجاً. أما الجاميتات ففيها 23 كروموسوماً.',
      ),
    },
    {
      id: 'as-bio-1-q8',
      type: 'mcq',
      points: 1,
      stem: L(
        'Red–green colour blindness is an X-linked recessive trait. A colour-blind man has children with a woman who is homozygous for normal vision. What is the probability that a son of theirs is colour-blind?',
        'عمى الألوان (الأحمر والأخضر) صفة متنحّية مرتبطة بالكروموسوم X. تزوّج رجل مصاب بعمى الألوان بامرأة سليمة نقيّة الأليلات. ما احتمال أن يكون أحد أبنائهما الذكور مصاباً بعمى الألوان؟',
      ),
      options: opts(S('0%'), S('25%'), S('50%'), S('100%')),
      correctOptionIds: ['a'],
      explanation: L(
        'A son receives his Y chromosome from his father and his X chromosome from his mother. Both of the mother’s X chromosomes carry the normal allele, so no son can be colour-blind.',
        'يأخذ الابن الذكر الكروموسوم Y من أبيه والكروموسوم X من أمّه. وكلا كروموسومَي X عند الأم يحمل الأليل السليم، فلا يُصاب أيّ ابن ذكر بعمى الألوان.',
      ),
      hint: L('From which parent does a son receive his X chromosome?', 'من أيّ الأبوين يأخذ الابن الذكر الكروموسوم X؟'),
    },
    {
      id: 'as-bio-1-q9',
      type: 'multi',
      points: 2,
      stem: L(
        'Select all the components of a DNA nucleotide.',
        'اختر جميع مكوّنات النيوكليوتيد في DNA.',
      ),
      options: opts(
        L('Deoxyribose sugar', 'سكّر الرايبوز منقوص الأكسجين'),
        L('Phosphate group', 'مجموعة فوسفات'),
        L('Uracil', 'اليوراسيل'),
        L('A nitrogenous base (A, T, C or G)', 'قاعدة نيتروجينية (A أو T أو C أو G)'),
      ),
      correctOptionIds: ['a', 'b', 'd'],
      explanation: L(
        'Each DNA nucleotide has a deoxyribose sugar, a phosphate group and one of the bases A, T, C or G. Uracil is found in RNA, not in DNA.',
        'يتكوّن كلّ نيوكليوتيد في DNA من سكّر الرايبوز منقوص الأكسجين ومجموعة فوسفات وإحدى القواعد A أو T أو C أو G. أما اليوراسيل فيوجد في RNA لا في DNA.',
      ),
      hint: L('One of the options belongs to RNA only.', 'أحد الخيارات يوجد في RNA فقط.'),
    },
    {
      id: 'as-bio-1-q10',
      type: 'short',
      points: 2,
      stem: L(
        'In the cross Aa × aa, what percentage of the offspring is expected to be heterozygous? Write a number.',
        'في التزاوج Aa × aa، ما النسبة المئوية المتوقّعة للأبناء غير متماثلي الأليلات (الهجناء)؟ اكتب عدداً.',
      ),
      acceptedAnswers: ['50', '50%', '50 %', '%50', '0.5', '1/2', '50 percent', '50 بالمئة'],
      explanation: L(
        'The Aa parent gives A or a with equal probability and the aa parent always gives a, so half of the offspring are Aa and half are aa: 50%.',
        'يعطي الأب Aa الأليل A أو الأليل a باحتمالين متساويين، ويعطي الأب aa الأليل a دائماً، فيكون نصف الأبناء Aa ونصفهم aa: أي 50%.',
      ),
      hint: L('This is a test cross.', 'هذا تلقيح اختباري.'),
    },
  ],
};

/* ───────────── English ───────────── */

const asEng1: AssessmentSeed = {
  id: 'as-eng-1',
  courseId: 'c-eng',
  chapterId: 'ch-eng-2',
  title: L('Academic Writing Final', 'الاختبار النهائي: الكتابة الأكاديمية'),
  kind: 'exam',
  description: L(
    'The final exam of the course, on essay structure, argument, academic style and the honest use of sources.',
    'الاختبار النهائي للمادة، ويتناول بنية المقال والحِجاج والأسلوب الأكاديمي والأمانة في استخدام المصادر.',
  ),
  instructions: [
    L('The exam has 8 questions and a time limit of 15 minutes.', 'يتكوّن الاختبار من 8 أسئلة ومدّته 15 دقيقة.'),
    L('Read every option carefully; several questions ask for the best answer.', 'اقرأ جميع الخيارات بعناية، فبعض الأسئلة يطلب أفضل إجابة.'),
    L('You need 60% to pass and you have 2 attempts.', 'علامة النجاح 60%، ولك محاولتان.'),
  ],
  timeLimitSec: 900,
  passPercent: 60,
  maxAttempts: 2,
  xp: 100,
  questions: [
    {
      id: 'as-eng-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which sentence states the main argument of a whole essay?',
        'ما الجملة التي تعرض الفكرة الرئيسة (الموقف) للمقال كلّه؟',
      ),
      options: opts(
        L('The topic sentence', 'الجملة الرئيسة للفقرة (topic sentence)'),
        L('The thesis statement', 'جملة الأطروحة (thesis statement)'),
        L('The hook', 'الجملة الافتتاحية الجاذبة (hook)'),
        L('The concluding sentence', 'الجملة الختامية (concluding sentence)'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'The thesis statement gives the writer’s position for the whole essay. A topic sentence does the same job for a single paragraph.',
        'تعرض جملة الأطروحة موقف الكاتب في المقال كلّه. أما الجملة الرئيسة فتؤدّي الدور نفسه في فقرة واحدة.',
      ),
    },
    {
      id: 'as-eng-1-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which sentence is written in the most appropriate academic style?',
        'أيّ الجمل الآتية مكتوبة بالأسلوب الأكاديمي الأنسب؟',
      ),
      options: opts(
        S('Kids these days are totally glued to their phones.'),
        S('Lots of people think phones are really bad.'),
        S('Research suggests that excessive smartphone use may reduce concentration.'),
        S('I reckon phones are a massive distraction.'),
      ),
      correctOptionIds: ['c'],
      explanation: L(
        'The sentence beginning “Research suggests…” is formal, refers to research and uses cautious language (“suggests”, “may”). The others are informal, vague or purely personal.',
        'الجملة التي تبدأ بـ “Research suggests…” رسمية، وتستند إلى الأبحاث، وتستخدم لغة التحفّظ (suggests و may). أما الجمل الأخرى فعامية أو غامضة أو شخصية بحتة.',
      ),
      hint: L('Look for formal vocabulary and hedging.', 'ابحث عن المفردات الرسمية ولغة التحفّظ.'),
    },
    {
      id: 'as-eng-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'A topic sentence usually states the main idea of a paragraph.',
        'تعرض الجملة الرئيسة (topic sentence) في العادة الفكرة الأساسية للفقرة.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'The topic sentence tells the reader what the paragraph is about; the remaining sentences support it.',
        'تبيّن الجملة الرئيسة للقارئ موضوع الفقرة، وتأتي بقيّة الجمل لدعمها.',
      ),
    },
    {
      id: 'as-eng-1-q4',
      type: 'mcq',
      points: 1,
      stem: L('Which linking word introduces a contrast?', 'أيّ أدوات الربط الآتية تفيد التعارض (contrast)؟'),
      options: opts(S('However'), S('Furthermore'), S('Therefore'), S('Similarly')),
      correctOptionIds: ['a'],
      explanation: L(
        '“However” signals a contrast. “Furthermore” adds a point, “therefore” shows a result and “similarly” shows a likeness.',
        'تفيد However التعارض. أما Furthermore فتضيف فكرة، و Therefore تبيّن النتيجة، و Similarly تبيّن التشابه.',
      ),
    },
    {
      id: 'as-eng-1-q5',
      type: 'mcq',
      points: 1,
      stem: L('What does paraphrasing mean?', 'ما المقصود بإعادة الصياغة (paraphrasing)؟'),
      options: opts(
        L('Copying the exact words of a source inside quotation marks', 'نقل كلمات المصدر حرفيّاً بين علامتَي تنصيص'),
        L('Reducing a text to its title and headings', 'اختصار النص إلى عنوانه وعناوينه الفرعية'),
        L('Translating a text into another language', 'ترجمة النص إلى لغة أخرى'),
        L('Restating an idea in your own words, keeping its meaning and citing the source', 'التعبير عن الفكرة بكلماتك مع المحافظة على معناها والإشارة إلى مصدرها'),
      ),
      correctOptionIds: ['d'],
      explanation: L(
        'A paraphrase uses your own wording and sentence structure but keeps the original meaning, and it must still be cited. Copying exact words is quotation.',
        'في إعادة الصياغة تستخدم كلماتك وتراكيبك مع المحافظة على المعنى الأصلي، ويبقى توثيق المصدر واجباً. أما نقل الكلمات حرفيّاً فهو اقتباس.',
      ),
      hint: L('It is different from quoting.', 'إعادة الصياغة تختلف عن الاقتباس الحرفي.'),
    },
    {
      id: 'as-eng-1-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'A good conclusion introduces a new argument that was not discussed in the body of the essay.',
        'الخاتمة الجيّدة تعرض حجّة جديدة لم تُناقَش في فقرات العرض.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'A conclusion restates the thesis and summarises the main points. New arguments belong in the body, where they can be supported.',
        'تعيد الخاتمة صياغة الأطروحة وتلخّص النقاط الرئيسة. أما الحجج الجديدة فمكانها فقرات العرض حيث يمكن دعمها بالأدلة.',
      ),
    },
    {
      id: 'as-eng-1-q7',
      type: 'multi',
      points: 2,
      stem: L(
        'Select all the elements that belong in the introduction of an argumentative essay.',
        'اختر جميع العناصر التي تتضمّنها مقدّمة المقال الجدلي.',
      ),
      options: opts(
        L('A hook or some background to the topic', 'جملة افتتاحية جاذبة أو تمهيد للموضوع'),
        L('The thesis statement', 'جملة الأطروحة'),
        L('Detailed evidence for each supporting point', 'أدلة مفصّلة لكلّ نقطة داعمة'),
        L('A brief outline of the main points', 'عرض موجز للنقاط الرئيسة'),
      ),
      correctOptionIds: ['a', 'b', 'd'],
      explanation: L(
        'An introduction engages the reader, states the thesis and may preview the main points. Detailed evidence is developed in the body paragraphs.',
        'تشدّ المقدّمة انتباه القارئ وتعرض الأطروحة، وقد تمهّد للنقاط الرئيسة. أما الأدلة المفصّلة فتُعرض في فقرات العرض.',
      ),
      hint: L('Where is evidence developed in an essay?', 'في أيّ جزء من المقال تُعرض الأدلة؟'),
    },
    {
      id: 'as-eng-1-q8',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which sentence acknowledges a counter-argument and responds to it?',
        'أيّ الجمل الآتية تعرض رأياً مخالفاً ثم تردّ عليه؟',
      ),
      options: opts(
        S('Homework is good and everybody knows it.'),
        S('Although some argue that homework increases stress, evidence shows that it builds independent study habits.'),
        S('In conclusion, homework is important.'),
        S('Firstly, homework takes time.'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'The sentence beginning “Although some argue…” first concedes the opposing view and then answers it with evidence.',
        'الجملة التي تبدأ بـ “Although some argue…” تعرض الرأي المخالف أولاً ثم تردّ عليه بالدليل.',
      ),
      hint: L('Look for a concession word such as “although”.', 'ابحث عن أداة تفيد التسليم بالرأي الآخر مثل although.'),
    },
  ],
};

/* ───────────── Arabic (the Arabic text is the original) ───────────── */

const asAr1: AssessmentSeed = {
  id: 'as-ar-1',
  courseId: 'c-ar',
  chapterId: 'ch-ar-1',
  title: L('Rhetoric Quiz', 'اختبار البلاغة'),
  kind: 'quiz',
  description: L(
    'A short quiz on simile, metaphor, metonymy and antithesis.',
    'اختبار قصير في التشبيه والاستعارة والكناية والطباق.',
  ),
  instructions: [
    L('The quiz has 8 questions and a time limit of 10 minutes.', 'يتكوّن الاختبار من 8 أسئلة ومدّته 10 دقائق.'),
    L('Read each example carefully and identify the two sides of the comparison before you answer.', 'اقرأ كلّ مثال بتأنٍّ وحدّد طرفَي الصورة قبل أن تجيب.'),
    L('You need 60% to pass and you have 3 attempts.', 'علامة النجاح 60%، ولك 3 محاولات.'),
    L('Passing this quiz unlocks the literature chapter.', 'النجاح في هذا الاختبار يفتح لك وحدة الأدب.'),
  ],
  timeLimitSec: 600,
  passPercent: 60,
  maxAttempts: 3,
  xp: 60,
  questions: [
    {
      id: 'as-ar-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which of the following is not one of the four elements of a simile (tashbīh)?',
        'أيٌّ ممّا يأتي ليس من أركان التشبيه الأربعة؟',
      ),
      options: opts(
        L('The thing compared (al-mushabbah)', 'المشبَّه'),
        L('The rhyme (al-qāfiya)', 'القافية'),
        L('The particle of comparison (adāt al-tashbīh)', 'أداة التشبيه'),
        L('The shared quality (wajh al-shabah)', 'وجه الشبه'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'The four elements are the thing compared, the thing it is compared to, the particle of comparison and the shared quality. Rhyme belongs to the study of poetic form, not to simile.',
        'أركان التشبيه أربعة: المشبَّه، والمشبَّه به، وأداة التشبيه، ووجه الشبه. أما القافية فمن عناصر موسيقى الشعر لا من أركان التشبيه.',
      ),
    },
    {
      id: 'as-ar-1-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'What type of simile is found in “Knowledge is light” (al-ʿilmu nūr)?',
        'ما نوع التشبيه في قولنا: «العلمُ نورٌ»؟',
      ),
      options: opts(
        L('Eloquent simile (tashbīh balīgh)', 'تشبيه بليغ'),
        L('Fully stated simile (mursal mufaṣṣal)', 'تشبيه مرسل مفصّل'),
        L('Representational simile (tamthīlī)', 'تشبيه تمثيلي'),
        L('Implied simile (ḍimnī)', 'تشبيه ضمني'),
      ),
      correctOptionIds: ['a'],
      explanation: L(
        'Both the particle of comparison and the shared quality are omitted, leaving only the two sides, “knowledge” and “light”. That is the eloquent simile.',
        'حُذفت أداة التشبيه ووجه الشبه معاً، ولم يبقَ إلا الطرفان: «العلم» و«نور». وهذا هو التشبيه البليغ.',
      ),
      hint: L('Which of the four elements are missing from the sentence?', 'أيّ الأركان الأربعة غير مذكور في الجملة؟'),
    },
    {
      id: 'as-ar-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'A metaphor (istiʿāra) is a simile from which one of its two sides has been omitted.',
        'الاستعارة تشبيهٌ حُذف أحد طرفيه.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'A metaphor is built on a simile, but either the thing compared or the thing it is compared to is dropped.',
        'تقوم الاستعارة على التشبيه، غير أنه يُحذف منها المشبَّه أو المشبَّه به.',
      ),
    },
    {
      id: 'as-ar-1-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which figure of speech is used in “I saw a lion addressing the crowd”?',
        'ما نوع الصورة البيانية في قولنا: «رأيتُ أسداً يخطب في الناس»؟',
      ),
      options: opts(
        L('Implicit metaphor (istiʿāra makniyya)', 'استعارة مكنية'),
        L('Metonymy (kināya)', 'كناية'),
        L('Explicit metaphor (istiʿāra taṣrīḥiyya)', 'استعارة تصريحية'),
        L('Eloquent simile (tashbīh balīgh)', 'تشبيه بليغ'),
      ),
      correctOptionIds: ['c'],
      explanation: L(
        'A brave man is likened to a lion. The thing compared (the man) is omitted and the image (the lion) is stated outright, which makes it an explicit metaphor. “Addressing the crowd” is the clue that a real lion is not meant.',
        'شُبِّه الرجل الشجاع بالأسد، ثم حُذف المشبَّه (الرجل) وصُرِّح بالمشبَّه به (الأسد)، فهي استعارة تصريحية. والقرينة «يخطب في الناس» تمنع إرادة الأسد الحقيقي.',
      ),
      hint: L('Which side of the comparison is stated, and which is missing?', 'أيّ طرفَي التشبيه مذكور وأيّهما محذوف؟'),
    },
    {
      id: 'as-ar-1-q5',
      type: 'mcq',
      points: 1,
      stem: L(
        'The expression “He has plenty of ashes” (kathīr al-ramād) is a metonymy for',
        'قولنا «فلانٌ كثيرُ الرماد» كناية عن',
      ),
      options: opts(L('miserliness', 'البخل'), L('courage', 'الشجاعة'), L('poverty', 'الفقر'), L('generosity', 'الكرم')),
      correctOptionIds: ['d'],
      explanation: L(
        'Plenty of ashes implies a fire that is always lit, hence much cooking and many guests: the person is generous.',
        'كثرة الرماد تدلّ على كثرة إيقاد النار، وهذه تدلّ على كثرة الطبخ وكثرة الضيوف، فالمقصود أنه كريم.',
      ),
      hint: L('What does a large amount of ash tell you about the household?', 'علامَ تدلّ كثرة الرماد في البيت؟'),
    },
    {
      id: 'as-ar-1-q6',
      type: 'tf',
      points: 1,
      stem: L(
        'Antithesis (ṭibāq) is two words that sound alike but differ in meaning.',
        'الطباق هو تشابه كلمتين في اللفظ مع اختلافهما في المعنى.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        'That definition describes paronomasia (jinās). Antithesis is bringing a word and its opposite together, such as “night” and “day”.',
        'هذا تعريف الجناس. أما الطباق فهو الجمع بين الكلمة وضدّها في الكلام، مثل «الليل» و«النهار».',
      ),
    },
    {
      id: 'as-ar-1-q7',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which embellishment appears in “The hard-working student stays up by night and reaps success by day”?',
        'ما المحسّن البديعي في قولنا: «يسهرُ الطالبُ المجدُّ ليلاً ويحصدُ النجاحَ نهاراً»؟',
      ),
      options: opts(
        L('Antithesis (ṭibāq)', 'طباق'),
        L('Paronomasia (jinās)', 'جناس'),
        L('Rhymed prose (sajʿ)', 'سجع'),
        L('Double entendre (tawriya)', 'تورية'),
      ),
      correctOptionIds: ['a'],
      explanation: L(
        'The sentence brings together two opposites, “by night” and “by day”, which is antithesis.',
        'جمعت الجملة بين كلمتين متضادّتين هما «ليلاً» و«نهاراً»، وهذا طباق.',
      ),
      hint: L('Look for two words with opposite meanings.', 'ابحث عن كلمتين متضادّتين في المعنى.'),
    },
    {
      id: 'as-ar-1-q8',
      type: 'matching',
      points: 2,
      stem: L('Match each example with the figure of speech it contains.', 'طابق كلّ مثال مع اللون البلاغي الذي يتضمّنه.'),
      pairs: [
        { id: 'p1', left: L('“The book is like a friend in loyalty”', '«الكتابُ كالصديقِ في الوفاء»'), right: L('Simile', 'تشبيه') },
        { id: 'p2', left: L('“The morning smiled”', '«ابتسمَ الصباحُ»'), right: L('Implicit metaphor', 'استعارة مكنية') },
        { id: 'p3', left: L('“He is clean-handed”', '«هو نظيفُ اليد»'), right: L('Metonymy', 'كناية') },
        { id: 'p4', left: L('“He laughs and weeps”', '«يضحكُ ويبكي»'), right: L('Antithesis', 'طباق') },
      ],
      explanation: L(
        'The first example states all four elements of a simile. In the second the morning is given a human attribute. The third implies honesty, and the fourth joins two opposites.',
        'في المثال الأول ذُكرت أركان التشبيه الأربعة. وفي الثاني أُسندت إلى الصباح صفة من صفات الإنسان. والثالث كناية عن الأمانة، والرابع جمع بين فعلين متضادّين.',
      ),
    },
  ],
};

/* ───────────── Exercises (untimed practice) ───────────── */

const exMath1: ExerciseSeed = {
  id: 'ex-math-1',
  courseId: 'c-math',
  title: L('Derivative Rules Drill', 'تدريب على قواعد الاشتقاق'),
  description: L(
    'Five quick questions to make the power, product and chain rules automatic.',
    'خمسة أسئلة سريعة تثبّت قواعد القوة والضرب والسلسلة حتى تطبّقها دون تردّد.',
  ),
  difficulty: 'intermediate',
  estimatedMin: 10,
  optionalTimerSec: 480,
  xp: 30,
  questions: [
    {
      id: 'ex-math-1-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of x⁴?', 'ما مشتقة x⁴؟'),
      options: opts(S('4x³'), S('x³'), S('4x⁴'), S('3x⁴')),
      correctOptionIds: ['a'],
      explanation: L('Power rule: multiply by the exponent 4 and reduce the exponent to 3.', 'قاعدة القوة: نضرب في الأُسّ 4 ثم نُنقص الأُسّ إلى 3.'),
    },
    {
      id: 'ex-math-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of 5x³ − 2x + 9?', 'ما مشتقة 5x³ − 2x + 9؟'),
      options: opts(S('15x² − 2x'), S('5x² − 2'), S('15x² − 2'), S('15x³ − 2')),
      correctOptionIds: ['c'],
      explanation: L(
        '5x³ gives 15x², −2x gives −2 and the constant 9 gives 0.',
        'مشتقة 5x³ هي 15x²، ومشتقة −2x هي −2، ومشتقة الثابت 9 صفر.',
      ),
    },
    {
      id: 'ex-math-1-q3',
      type: 'mcq',
      points: 1,
      stem: L('What is the derivative of x·eˣ?', 'ما مشتقة x·eˣ؟'),
      options: opts(S('eˣ'), S('eˣ(x + 1)'), S('x·eˣ'), S('x²·eˣ')),
      correctOptionIds: ['b'],
      explanation: L(
        'Product rule: (x)′·eˣ + x·(eˣ)′ = eˣ + x·eˣ = eˣ(x + 1).',
        'قاعدة الضرب: (x)′·eˣ + x·(eˣ)′ = eˣ + x·eˣ = eˣ(x + 1).',
      ),
      hint: L('This is a product of two functions.', 'هذه دالة مكوّنة من حاصل ضرب دالتين.'),
    },
    {
      id: 'ex-math-1-q4',
      type: 'tf',
      points: 1,
      stem: L('The derivative of cos x is sin x.', 'مشتقة cos x هي sin x.'),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L('The derivative of cos x is −sin x. Do not forget the negative sign.', 'مشتقة cos x هي −sin x. لا تنسَ الإشارة السالبة.'),
    },
    {
      id: 'ex-math-1-q5',
      type: 'short',
      points: 2,
      stem: L('If f(x) = (3x − 1)², find f′(1).', 'إذا كانت f(x) = (3x − 1)² فأوجد f′(1).'),
      acceptedAnswers: ['12', '12.0', '+12'],
      explanation: L(
        'Chain rule: f′(x) = 2(3x − 1)·3 = 6(3x − 1). At x = 1, f′(1) = 6 × 2 = 12.',
        'قاعدة السلسلة: f′(x) = 2(3x − 1)·3 = 6(3x − 1). وعند x = 1 تكون f′(1) = 6 × 2 = 12.',
      ),
      hint: L('Multiply by the derivative of 3x − 1.', 'اضرب في مشتقة 3x − 1.'),
    },
  ],
};

const exPhys1: ExerciseSeed = {
  id: 'ex-phys-1',
  courseId: 'c-phys',
  title: L('Ohm’s Law Practice', 'تدريب على قانون أوم'),
  description: L(
    'Short calculations with V = I·R to prepare for the circuits test.',
    'مسائل حسابية قصيرة على العلاقة V = I·R للاستعداد لاختبار الدارات الكهربائية.',
  ),
  difficulty: 'intermediate',
  estimatedMin: 10,
  optionalTimerSec: 600,
  xp: 30,
  questions: [
    {
      id: 'ex-phys-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'A 9 V battery is connected across a 3 Ω resistor. What is the current?',
        'وُصلت بطارية جهدها 9 V بمقاومة مقدارها 3 Ω. ما شدّة التيار؟',
      ),
      options: opts(S('0.33 A'), S('3 A'), S('12 A'), S('27 A')),
      correctOptionIds: ['b'],
      explanation: L('I = V/R = 9 ÷ 3 = 3 A.', 'I = V/R = 9 ÷ 3 = 3 A.'),
    },
    {
      id: 'ex-phys-1-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'A current of 0.5 A flows through a 20 Ω resistor. What is the voltage across it?',
        'يمرّ تيار شدّته 0.5 A في مقاومة مقدارها 20 Ω. ما فرق الجهد بين طرفيها؟',
      ),
      options: opts(S('10 V'), S('4 V'), S('40 V'), S('20.5 V')),
      correctOptionIds: ['a'],
      explanation: L('V = I·R = 0.5 × 20 = 10 V.', 'V = I·R = 0.5 × 20 = 10 V.'),
    },
    {
      id: 'ex-phys-1-q3',
      type: 'short',
      points: 2,
      stem: L(
        'A lamp carries a current of 2 A when connected to a 24 V supply. What is its resistance, in ohms?',
        'يمرّ في مصباح تيار شدّته 2 A عند وصله بمصدر جهده 24 V. ما مقاومة المصباح بوحدة الأوم؟',
      ),
      acceptedAnswers: ['12', '12 Ω', '12Ω', '12 ohm', '12 ohms', '12.0', '12 أوم'],
      explanation: L('R = V/I = 24 ÷ 2 = 12 Ω.', 'R = V/I = 24 ÷ 2 = 12 Ω.'),
      hint: L('Rearrange V = I·R to find R.', 'أعد ترتيب العلاقة V = I·R لإيجاد R.'),
    },
    {
      id: 'ex-phys-1-q4',
      type: 'tf',
      points: 1,
      stem: L(
        'For a fixed resistance, doubling the voltage doubles the current.',
        'عند ثبوت المقاومة، مضاعفة فرق الجهد تضاعف شدّة التيار.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'From I = V/R, the current is directly proportional to the voltage when R is constant.',
        'من العلاقة I = V/R يتناسب التيار طرديّاً مع فرق الجهد عند ثبوت R.',
      ),
    },
    {
      id: 'ex-phys-1-q5',
      type: 'mcq',
      points: 1,
      stem: L(
        'A 4 Ω resistor and an 8 Ω resistor are connected in series to a 12 V battery. What is the current in the circuit?',
        'وُصلت مقاومتان 4 Ω و 8 Ω على التوالي ببطارية جهدها 12 V. ما شدّة التيار في الدارة؟',
      ),
      options: opts(S('3 A'), S('1.5 A'), S('0.5 A'), S('1 A')),
      correctOptionIds: ['d'],
      explanation: L(
        'The total resistance is 4 + 8 = 12 Ω, so I = V/R = 12 ÷ 12 = 1 A.',
        'المقاومة المكافئة 4 + 8 = 12 Ω، إذن I = V/R = 12 ÷ 12 = 1 A.',
      ),
      hint: L('Find the total resistance first.', 'أوجد المقاومة المكافئة أولاً.'),
    },
  ],
};

const exChem1: ExerciseSeed = {
  id: 'ex-chem-1',
  courseId: 'c-chem',
  title: L('Naming Alkanes', 'تسمية الألكانات'),
  description: L(
    'Practise turning formulas into IUPAC names, from straight chains to a simple branch.',
    'تدرّب على تحويل الصيغ إلى أسماء وفق نظام الأيوباك، من السلاسل المستقيمة إلى تفرّع بسيط.',
  ),
  difficulty: 'beginner',
  estimatedMin: 8,
  xp: 30,
  questions: [
    {
      id: 'ex-chem-1-q1',
      type: 'mcq',
      points: 1,
      stem: L('What is the name of C₂H₆?', 'ما اسم المركّب C₂H₆؟'),
      options: opts(L('Ethene', 'الإيثين'), L('Ethane', 'الإيثان'), L('Ethyne', 'الإيثاين'), L('Methane', 'الميثان')),
      correctOptionIds: ['b'],
      explanation: L(
        'Two carbon atoms give eth-, and C₂H₆ fits CₙH₂ₙ₊₂, so the compound is the alkane ethane.',
        'ذرّتا كربون يدلّ عليهما المقطع «إيث»، والصيغة C₂H₆ تنطبق على CₙH₂ₙ₊₂، فالمركّب هو الألكان إيثان.',
      ),
    },
    {
      id: 'ex-chem-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('Which prefix indicates a chain of six carbon atoms?', 'ما المقطع الذي يدلّ على سلسلة من ستّ ذرّات كربون؟'),
      options: opts(L('pent-', 'بنت'), L('hept-', 'هبت'), L('hex-', 'هكس'), L('oct-', 'أوكت')),
      correctOptionIds: ['c'],
      explanation: L(
        'pent- is 5, hex- is 6, hept- is 7 and oct- is 8.',
        '«بنت» تدلّ على 5، و«هكس» على 6، و«هبت» على 7، و«أوكت» على 8.',
      ),
    },
    {
      id: 'ex-chem-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'The ending -ane shows that all the carbon–carbon bonds in the molecule are single bonds.',
        'تدلّ النهاية «ان» على أنّ جميع الروابط بين ذرّات الكربون في الجزيء أحادية.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'The ending -ane is used for alkanes, which are saturated and contain single bonds only.',
        'تُستخدم النهاية «ان» للألكانات، وهي مركّبات مشبعة روابطها أحادية فقط.',
      ),
    },
    {
      id: 'ex-chem-1-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'What is the IUPAC name of CH₃–CH(CH₃)–CH₂–CH₃?',
        'ما اسم المركّب CH₃–CH(CH₃)–CH₂–CH₃ وفق نظام الأيوباك؟',
      ),
      options: opts(
        L('Pentane', 'بنتان'),
        L('2-Methylbutane', '2-ميثيل بيوتان'),
        L('3-Methylbutane', '3-ميثيل بيوتان'),
        L('2-Ethylpropane', '2-إيثيل بروبان'),
      ),
      correctOptionIds: ['b'],
      explanation: L(
        'The longest chain has four carbon atoms (butane) with a methyl branch. Numbering from the end nearer the branch puts it on carbon 2: 2-methylbutane.',
        'أطول سلسلة فيها أربع ذرّات كربون (بيوتان) وعليها تفرّع ميثيل. وبالترقيم من الطرف الأقرب إلى التفرّع يقع على ذرّة الكربون 2: 2-ميثيل بيوتان.',
      ),
      hint: L('Find the longest chain, then number it from the end nearer the branch.', 'حدّد أطول سلسلة ثم رقّمها من الطرف الأقرب إلى التفرّع.'),
    },
    {
      id: 'ex-chem-1-q5',
      type: 'short',
      points: 2,
      stem: L(
        'Write the name of the straight-chain alkane with the formula C₅H₁₂.',
        'اكتب اسم الألكان ذي السلسلة المستقيمة الذي صيغته C₅H₁₂.',
      ),
      acceptedAnswers: ['pentane', 'n-pentane', 'بنتان', 'البنتان'],
      explanation: L(
        'Five carbon atoms give the prefix pent-, so the alkane is pentane.',
        'خمس ذرّات كربون يدلّ عليها المقطع «بنت»، فالألكان هو البنتان.',
      ),
      hint: L('meth- 1, eth- 2, prop- 3, but- 4, …', 'ميث 1، إيث 2، بروب 3، بيوت 4، …'),
    },
  ],
};

const exAr1: ExerciseSeed = {
  id: 'ex-ar-1',
  courseId: 'c-ar',
  title: L('Figures of Speech Practice', 'تدريب على الصور البيانية'),
  description: L(
    'Practise identifying the elements of a simile and telling metaphor from metonymy.',
    'تدرّب على تحديد أركان التشبيه والتمييز بين الاستعارة والكناية.',
  ),
  difficulty: 'intermediate',
  estimatedMin: 10,
  xp: 30,
  questions: [
    {
      id: 'ex-ar-1-q1',
      type: 'mcq',
      points: 1,
      stem: L(
        'In “The soldier is like a lion in courage” (al-jundiyyu ka-l-asadi fī al-shajāʿa), what is the particle of comparison?',
        'في قولنا «الجنديُّ كالأسدِ في الشجاعة»، ما أداة التشبيه؟',
      ),
      options: opts(L('The soldier', 'الجنديّ'), L('The lion', 'الأسد'), L('“Like” (the letter kāf)', 'الكاف'), L('Courage', 'الشجاعة')),
      correctOptionIds: ['c'],
      explanation: L(
        'The particle is the kāf (“like”). The soldier is the thing compared, the lion is what he is compared to, and courage is the shared quality.',
        'أداة التشبيه هي الكاف. أما «الجنديّ» فالمشبَّه، و«الأسد» المشبَّه به، و«الشجاعة» وجه الشبه.',
      ),
    },
    {
      id: 'ex-ar-1-q2',
      type: 'mcq',
      points: 1,
      stem: L(
        'In “Her face is like the full moon in radiance”, what is the shared quality (wajh al-shabah)?',
        'في قولنا «وجهُها كالبدرِ إشراقاً»، ما وجه الشبه؟',
      ),
      options: opts(L('The face', 'الوجه'), L('The full moon', 'البدر'), L('“Like” (the letter kāf)', 'الكاف'), L('Radiance', 'الإشراق')),
      correctOptionIds: ['d'],
      explanation: L(
        'Radiance is the quality shared by the face and the full moon, so it is the shared quality.',
        'الإشراق هو الصفة المشتركة بين الوجه والبدر، فهو وجه الشبه.',
      ),
    },
    {
      id: 'ex-ar-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'In an eloquent simile (tashbīh balīgh), both the particle of comparison and the shared quality are omitted.',
        'في التشبيه البليغ تُحذف أداة التشبيه ووجه الشبه معاً.',
      ),
      options: TF,
      correctOptionIds: ['true'],
      explanation: L(
        'Only the two sides remain, as in “Knowledge is light”.',
        'لا يبقى فيه إلا الطرفان: المشبَّه والمشبَّه به، كما في «العلمُ نورٌ».',
      ),
    },
    {
      id: 'ex-ar-1-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'Which figure of speech is used in “The earth laughed after the rain”?',
        'ما نوع الصورة البيانية في قولنا: «ضحكت الأرضُ بعد المطر»؟',
      ),
      options: opts(
        L('Implicit metaphor (istiʿāra makniyya)', 'استعارة مكنية'),
        L('Explicit metaphor (istiʿāra taṣrīḥiyya)', 'استعارة تصريحية'),
        L('Metonymy (kināya)', 'كناية'),
        L('Fully stated simile', 'تشبيه مفصّل'),
      ),
      correctOptionIds: ['a'],
      explanation: L(
        'The earth is likened to a person. The person is not mentioned; only one human attribute, laughing, remains to hint at the image.',
        'شُبِّهت الأرض بإنسان، ثم حُذف المشبَّه به (الإنسان) ورُمز إليه بشيء من لوازمه وهو الضحك، فهي استعارة مكنية.',
      ),
      hint: L('Is the thing the earth is compared to actually named?', 'هل ذُكر المشبَّه به صراحةً في الجملة؟'),
    },
    {
      id: 'ex-ar-1-q5',
      type: 'mcq',
      points: 1,
      stem: L(
        'The expression “His door is always open” is a metonymy for',
        'قولنا «بابُه مفتوحٌ دائماً» كناية عن',
      ),
      options: opts(L('carelessness', 'الإهمال'), L('generosity', 'الكرم'), L('wealth', 'الغنى'), L('fear', 'الخوف')),
      correctOptionIds: ['b'],
      explanation: L(
        'An open door implies that guests are always welcome, which points to generosity and hospitality.',
        'الباب المفتوح يدلّ على استقبال الضيوف في كلّ وقت، وهذا يدلّ على الكرم وحسن الضيافة.',
      ),
      hint: L('What does an open door mean for visitors?', 'ماذا يعني الباب المفتوح للزائرين؟'),
    },
  ],
};

const exCs1: ExerciseSeed = {
  id: 'ex-cs-1',
  courseId: 'c-cs',
  title: L('Python Logic Warm-up', 'تمرين تمهيدي في منطق بايثون'),
  description: L(
    'Predict what short pieces of Python code will do before you run them.',
    'توقّع ناتج مقاطع قصيرة من شيفرة بايثون قبل تشغيلها.',
  ),
  difficulty: 'beginner',
  estimatedMin: 8,
  xp: 30,
  questions: [
    {
      id: 'ex-cs-1-q1',
      type: 'mcq',
      points: 1,
      stem: L('What does print(3 + 4 * 2) display?', 'ماذا تعرض التعليمة print(3 + 4 * 2)؟'),
      options: opts(S('14'), S('11'), S('9'), S('342')),
      correctOptionIds: ['b'],
      explanation: L(
        'Multiplication is done before addition: 4 * 2 = 8, then 3 + 8 = 11.',
        'تُنفَّذ عملية الضرب قبل الجمع: 4 * 2 = 8 ثم 3 + 8 = 11.',
      ),
    },
    {
      id: 'ex-cs-1-q2',
      type: 'mcq',
      points: 1,
      stem: L('What is the value of 10 % 3?', 'ما قيمة التعبير 10 % 3؟'),
      options: opts(S('1'), S('3'), S('0'), S('3.33')),
      correctOptionIds: ['a'],
      explanation: L(
        'The % operator gives the remainder of a division: 10 = 3 × 3 + 1, so the result is 1.',
        'يعطي العامل % باقي القسمة: 10 = 3 × 3 + 1، فالناتج 1.',
      ),
      hint: L('% is the remainder operator, not a percentage.', 'العامل % يعني باقي القسمة وليس النسبة المئوية.'),
    },
    {
      id: 'ex-cs-1-q3',
      type: 'tf',
      points: 1,
      stem: L(
        'The expression (5 > 3) and (2 > 4) evaluates to True.',
        'ناتج التعبير (5 > 3) and (2 > 4) هو True.',
      ),
      options: TF,
      correctOptionIds: ['false'],
      explanation: L(
        '5 > 3 is True but 2 > 4 is False, and the operator and gives True only when both sides are True.',
        'التعبير 5 > 3 قيمته True لكنّ 2 > 4 قيمته False، والعامل and لا يعطي True إلا إذا تحقّق الطرفان معاً.',
      ),
    },
    {
      id: 'ex-cs-1-q4',
      type: 'mcq',
      points: 1,
      stem: L(
        'What does this program print?\n\nx = 7\nif x > 10:\n    print("A")\nelif x > 5:\n    print("B")\nelse:\n    print("C")',
        'ماذا يطبع هذا البرنامج؟\n\nx = 7\nif x > 10:\n    print("A")\nelif x > 5:\n    print("B")\nelse:\n    print("C")',
      ),
      options: opts(S('A'), S('C'), S('B'), L('Nothing is printed', 'لا يطبع شيئاً')),
      correctOptionIds: ['c'],
      explanation: L(
        '7 > 10 is False, so Python checks the elif condition; 7 > 5 is True, so it prints B and skips the else block.',
        'الشرط 7 > 10 غير متحقّق، فتنتقل بايثون إلى شرط elif؛ والشرط 7 > 5 متحقّق، فتطبع B وتتجاوز else.',
      ),
      hint: L('Check the conditions in order from the top.', 'افحص الشروط بالترتيب من الأعلى.'),
    },
    {
      id: 'ex-cs-1-q5',
      type: 'short',
      points: 2,
      stem: L(
        'How many times is the print statement executed in this loop?\n\nfor i in range(4):\n    print(i)',
        'كم مرّة تُنفَّذ تعليمة print في هذه الحلقة؟\n\nfor i in range(4):\n    print(i)',
      ),
      acceptedAnswers: ['4', 'four', '4 times', 'four times', 'أربع', 'أربع مرات', 'أربع مرّات', '4 مرات', '4 مرّات'],
      explanation: L(
        'range(4) produces 0, 1, 2 and 3, so the body of the loop runs four times.',
        'تعطي range(4) القيم 0 و 1 و 2 و 3، فتُنفَّذ تعليمات الحلقة أربع مرّات.',
      ),
    },
  ],
};

export const assessmentSeeds: AssessmentSeed[] = [asMath1, asMath2, asMath3, asMath4, asPhys1, asPhys2, asChem1, asBio1, asEng1, asAr1];
export const exerciseSeeds: ExerciseSeed[] = [exMath1, exPhys1, exChem1, exAr1, exCs1];
