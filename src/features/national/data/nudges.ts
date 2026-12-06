import type { LText } from '@/data/types';
import { tx } from './subjects';
import type { NNudge, NSubjectId } from './types';

/** Short recommendations from subject teachers. Each one deep-links into the module. */
export const nudges: NNudge[] = [
  {
    id: 'ng-welcome',
    teacherId: 't-math',
    body: tx(
      'Welcome to your national exam preparation, Ahmed. Start with the Diagnostic Test — it takes 15 minutes and shows us both where to focus first.',
      'أهلاً بك في الاستعداد للامتحان الوطني يا أحمد. ابدأ بالاختبار التشخيصي؛ مدته 15 دقيقة ويبيّن لنا معاً من أين نبدأ.',
    ),
    actionLabel: tx('Open the test', 'افتح الاختبار'),
    link: '/national/exams/diag',
  },
  {
    id: 'ng-int-practice',
    teacherId: 't-math',
    body: tx(
      'Your integration answers show the method is not secure yet. Do the five-question practice set before our revision class on Thursday.',
      'إجاباتك في التكامل تدلّ على أن الطريقة لم تثبت بعد. حلّ مجموعة التدريب المكوّنة من خمسة أسئلة قبل حصة المراجعة يوم الخميس.',
    ),
    actionLabel: tx('Practise integration', 'تدرّب على التكامل'),
    link: '/national/practice/m-int',
  },
  {
    id: 'ng-elec-read',
    teacherId: 't-phys',
    body: tx(
      'Most of your lost marks in the Physics mock were in circuits. Read the short review on series and parallel resistors, then try the questions again.',
      'معظم علاماتك المفقودة في امتحان الفيزياء التجريبي كانت في الدارات. اقرأ المراجعة القصيرة عن التوصيل على التوالي والتوازي ثم أعد المحاولة.',
    ),
    actionLabel: tx('Read the review', 'اقرأ المراجعة'),
    link: '/national/references/ref-p-elec',
  },
  {
    id: 'ng-chem-mock',
    teacherId: 't-chem',
    body: tx(
      'You have not taken Chemistry Mock Exam 1 yet. It takes 20 minutes — sit it this week so we can plan your revision.',
      'لم تتقدّم بعد للامتحان التجريبي الأول في الكيمياء. مدته 20 دقيقة؛ أدِّه هذا الأسبوع لنخطط لمراجعتك.',
    ),
    actionLabel: tx('View the exam', 'عرض الامتحان'),
    link: '/national/exams/chem-mock-1',
  },
  {
    id: 'ng-eng-mock',
    teacherId: 't-eng',
    body: tx(
      'Good start in English on the diagnostic. Take the English Language Mock to confirm your level across grammar and reading.',
      'بداية جيدة في اللغة الإنجليزية في الاختبار التشخيصي. تقدّم للامتحان التجريبي لتتأكد من مستواك في القواعد والقراءة.',
    ),
    actionLabel: tx('View the exam', 'عرض الامتحان'),
    link: '/national/exams/eng-mock',
  },
  {
    id: 'ng-gaps-plan',
    teacherId: 't-math',
    body: tx(
      'Your diagnostic result shows gaps in several chapters. Open Knowledge gaps and follow the plan one step at a time — start today with ten minutes.',
      'نتيجة اختبارك التشخيصي تُظهر فجوات في وحدات عدة. افتح «فجوات المعرفة» واتبع الخطة خطوة خطوة، وابدأ اليوم بعشر دقائق.',
    ),
    actionLabel: tx('Open my gaps', 'افتح فجواتي'),
    link: '/national/gaps',
  },
  {
    id: 'ng-acid-practice',
    teacherId: 't-chem',
    body: tx(
      'pH calculations cost you marks. Read the acids and bases review, then practise the chapter — it is quicker than you think.',
      'حسابات الرقم الهيدروجيني أفقدتك علامات. اقرأ مراجعة الحموض والقواعد ثم تدرّب على الوحدة؛ الأمر أسرع مما تتوقع.',
    ),
    actionLabel: tx('Practise the chapter', 'تدرّب على الوحدة'),
    link: '/national/practice/c-acid',
  },
  {
    id: 'ng-challenge',
    teacherId: 't-phys',
    body: tx(
      'Excellent results, Ahmed. To keep your speed up, try a three-minute challenge and see if you can beat your own best.',
      'نتائج ممتازة يا أحمد. لتحافظ على سرعتك جرّب تحدّياً مدته ثلاث دقائق وحاول أن تتجاوز أفضل نتيجة لك.',
    ),
    actionLabel: tx('Start a challenge', 'ابدأ تحدّياً'),
    link: '/national/challenge',
  },
  {
    id: 'ng-guidance',
    teacherId: 't-math',
    body: tx(
      'With results like these it is time to choose a target. Look at the university guidance and set the major you are aiming for.',
      'بمثل هذه النتائج حان وقت تحديد الهدف. اطّلع على التوجيه الجامعي وحدّد التخصص الذي تطمح إليه.',
    ),
    actionLabel: tx('Open guidance', 'افتح التوجيه'),
    link: '/national/guidance',
  },
];

export const nudgeById: Record<string, NNudge> = Object.fromEntries(nudges.map((n) => [n.id, n]));

/** Rule-based replies used when the learner writes to a subject teacher. */
export const teacherReplies: Record<NSubjectId, LText[]> = {
  math: [
    tx('Thanks, Ahmed. Write the substitution on its own line before you integrate — that is where the step usually goes missing. Try the practice set again and send me your working if it still does not come out.', 'شكراً يا أحمد. اكتب التعويض في سطر مستقل قبل أن تكامل؛ فهناك تضيع الخطوة عادةً. أعد مجموعة التدريب وأرسل لي خطوات حلّك إن لم تصل إلى الناتج.'),
    tx('Good question. Check your answer by differentiating it — if you do not get the original function back, the mistake is in the last step. We will go through it together on Thursday.', 'سؤال جيد. تحقّق من ناتجك باشتقاقه؛ فإن لم تعد إلى الدالة الأصلية فالخطأ في الخطوة الأخيرة. سنراجعه معاً يوم الخميس.'),
  ],
  physics: [
    tx('Start every circuit question by deciding: series or parallel? In parallel the equivalent resistance must come out smaller than the smallest resistor — use that as a quick check.', 'ابدأ كل سؤال في الدارات بتحديد نوع التوصيل: توالٍ أم توازٍ؟ في التوازي يجب أن تكون المقاومة المكافئة أصغر من أصغر مقاومة؛ اجعل ذلك وسيلة تحقق سريعة.'),
    tx('I looked at it. Your method is right, the slip is in the units. Write the unit next to every number and it will not happen again.', 'اطّلعت عليه. طريقتك صحيحة والهفوة في الوحدات. اكتب الوحدة بجانب كل عدد ولن يتكرر الخطأ.'),
  ],
  chemistry: [
    tx('Always convert to moles first — mass, volume or concentration, everything goes through moles. Read the review on the mole and try the question once more.', 'حوّل إلى مولات أولاً دائماً؛ الكتلة والحجم والتركيز كلها تمرّ عبر المول. اقرأ مراجعة المول ثم جرّب السؤال مرة أخرى.'),
    tx('Good that you asked. For a strong acid the hydrogen ion concentration equals the acid concentration, so the pH is just the power of ten. Tell me if the weak-acid case is unclear too.', 'أحسنت بالسؤال. في الحمض القوي يساوي تركيز أيون الهيدروجين تركيز الحمض، فيكون الرقم الهيدروجيني هو أسّ العشرة. أخبرني إن كانت حالة الحمض الضعيف غير واضحة أيضاً.'),
  ],
  biology: [
    tx('Draw the Punnett square every time, even when the cross looks easy. It takes twenty seconds and prevents most genetics mistakes.', 'ارسم مربع بانيت في كل مرة حتى لو بدا التزاوج سهلاً؛ يأخذ عشرين ثانية ويمنع معظم أخطاء الوراثة.'),
    tx('I will add a short note on this to the next lesson. Until then, compare the two hormones side by side in a table: where each is made and what it does.', 'سأضيف ملاحظة قصيرة عن هذا في الدرس القادم. إلى ذلك الحين قارن بين الهرمونين في جدول: أين يُفرز كل منهما وما وظيفته.'),
  ],
  english: [
    tx('Look at the time expression first — it usually tells you the tense. “By the time” plus a past verb almost always needs the past perfect.', 'انظر أولاً إلى تعبير الزمن؛ فهو يدلّك غالباً على الزمن المطلوب. عبارة By the time مع فعل ماضٍ تستدعي الماضي التام في أغلب الحالات.'),
    tx('Nice question. Read the whole sentence aloud with each option; the wrong ones usually sound wrong once you reach the end.', 'سؤال لطيف. اقرأ الجملة كاملة بصوت مسموع مع كل بديل؛ فالبدائل الخاطئة يتّضح خطؤها غالباً عند بلوغ نهاية الجملة.'),
  ],
  arabic: [
    tx('Start from the type of sentence: verbal or nominal? Then look for what entered it — «كان» and «إنّ» change the case of what follows in opposite ways.', 'ابدأ من نوع الجملة: فعلية أم اسمية؟ ثم ابحث عمّا دخل عليها؛ فـ«كان» و«إنّ» تغيّران إعراب ما بعدهما على نحو متعاكس.'),
    tx('Identify the two terms first. If both are mentioned it is a simile; if one is dropped it is a metaphor. We will practise more examples in class.', 'حدّد الطرفين أولاً: إن ذُكرا معاً فهو تشبيه، وإن حُذف أحدهما فهي استعارة. سنتدرّب على أمثلة أكثر في الحصة.'),
  ],
};
