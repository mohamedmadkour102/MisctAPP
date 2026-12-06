import type { LText } from '../types';
import type { BookmarkSeed, CertificateSeed, NoteSeed, SharedNoteSeed } from './seedTypes';

const L = (en: string, ar: string): LText => ({ en, ar });

/* ───────────── The learner's own notes ───────────── */

export const noteSeeds: NoteSeed[] = [
  {
    id: 'note-1',
    courseId: 'c-math',
    lessonId: 'l-math-02',
    atSec: 215,
    body: L(
      '0/0 does NOT mean the limit doesn’t exist. Factor first, cancel, then substitute again. If there is a square root → multiply by the conjugate. (Lost marks on this in the worksheet, Q6 and Q9.)',
      'الصيغة 0/0 لا تعني أنّ النهاية غير موجودة. أحلّل أولاً ثم أختصر ثم أعوّض من جديد. وإذا وُجد جذر تربيعي ← أضرب في المرافق. (خسرت علامات بسببها في ورقة العمل، السؤالان 6 و 9.)',
    ),
    important: true,
    at: { d: -19, t: '17:30' },
    sharedWith: [{ id: 't-math', name: L('Mr. Sami Haddad', 'أ. سامي حداد'), role: 'teacher' }],
  },
  {
    id: 'note-2',
    courseId: 'c-math',
    lessonId: 'l-math-05',
    atSec: 340,
    body: L(
      'Product: (f·g)′ = f′·g + f·g′\nQuotient: (f/g)′ = (f′·g − f·g′) / g²\nOrder matters in the quotient: derivative of the TOP first.',
      'الضرب: (f·g)′ = f′·g + f·g′\nالقسمة: (f/g)′ = (f′·g − f·g′) / g²\nالترتيب مهمّ في القسمة: أبدأ بمشتقة البسط.',
    ),
    important: true,
    at: { d: -30, t: '18:25' },
  },
  {
    id: 'note-3',
    courseId: 'c-math',
    lessonId: 'l-math-06',
    atSec: 310,
    body: L(
      'Chain rule = derivative of the outside × derivative of the inside.\n(2x + 1)³ → 3(2x + 1)²·2 = 6(2x + 1)². I forgot the ×2 in the quiz, twice!',
      'قاعدة السلسلة = مشتقة الدالة الخارجية × مشتقة الدالة الداخلية.\n(2x + 1)³ ← 3(2x + 1)²·2 = 6(2x + 1)². نسيت الضرب في 2 في الاختبار مرّتين!',
    ),
    important: false,
    at: { d: -10, t: '20:05' },
  },
  {
    id: 'note-4',
    courseId: 'c-math',
    lessonId: 'l-math-07',
    atSec: 400,
    body: L(
      'f′ > 0 increasing, f′ < 0 decreasing. Critical points: f′ = 0 or f′ undefined. Always draw the sign chart: + to − is a max, − to + is a min.',
      'f′ > 0 متزايدة، f′ < 0 متناقصة. النقاط الحرجة: f′ = 0 أو المشتقة غير موجودة. أرسم جدول الإشارات دائماً: من + إلى − قيمة عظمى، ومن − إلى + قيمة صغرى.',
    ),
    important: false,
    at: { d: -2, t: '18:40' },
    sharedWith: [{ id: 'cm-3', name: L('Adam S.', 'آدم س.'), role: 'classmate' }],
  },
  {
    id: 'note-5',
    courseId: 'c-phys',
    lessonId: 'l-phys-01',
    atSec: 260,
    body: L(
      'Coulomb: F = k·q₁·q₂ / r², k = 9 × 10⁹ N·m²/C².\nDouble r → F/4. Double one charge → 2F.\nConvert μC to C before substituting (1 μC = 10⁻⁶ C).',
      'قانون كولوم: F = k·q₁·q₂ / r²، k = 9 × 10⁹ N·m²/C².\nمضاعفة r ← F/4. مضاعفة إحدى الشحنتين ← 2F.\nأحوّل μC إلى C قبل التعويض (1 μC = 10⁻⁶ C).',
    ),
    important: true,
    at: { d: -40, t: '16:45' },
  },
  {
    id: 'note-6',
    courseId: 'c-phys',
    lessonId: 'l-phys-03',
    atSec: 150,
    body: L(
      'V = U/q, 1 V = 1 J/C. Potential difference = work per unit charge. The field points from HIGH potential to LOW potential. Uniform field: E = ΔV/d.',
      'V = U/q، 1 V = 1 J/C. فرق الجهد = الشغل لكلّ وحدة شحنة. المجال يتّجه من الجهد الأعلى إلى الجهد الأدنى. في المجال المنتظم: E = ΔV/d.',
    ),
    important: false,
    at: { d: -25, t: '18:00' },
  },
  {
    id: 'note-7',
    courseId: 'c-chem',
    lessonId: 'l-chem-01',
    atSec: 300,
    body: L(
      'Alkanes: CₙH₂ₙ₊₂, single bonds only (saturated).\nmeth- 1, eth- 2, prop- 3, but- 4, pent- 5, hex- 6.\nComplete combustion → CO₂ + H₂O.',
      'الألكانات: CₙH₂ₙ₊₂، روابط أحادية فقط (مشبعة).\nميث 1، إيث 2، بروب 3، بيوت 4، بنت 5، هكس 6.\nالاحتراق التامّ ← CO₂ + H₂O.',
    ),
    important: false,
    at: { d: -20, t: '17:25' },
  },
  {
    id: 'note-8',
    courseId: 'c-ar',
    lessonId: 'l-ar-01',
    atSec: 330,
    body: L(
      'Explicit metaphor: the image is stated and the thing compared is dropped (“I saw a lion addressing the crowd”). Implicit metaphor: the image is dropped and one of its attributes remains (“The morning smiled”).',
      'الاستعارة التصريحية: يُذكر المشبَّه به ويُحذف المشبَّه («رأيتُ أسداً يخطب في الناس»). الاستعارة المكنية: يُحذف المشبَّه به ويبقى شيء من لوازمه («ابتسم الصباحُ»).',
    ),
    important: false,
    at: { d: -18, t: '17:55' },
  },
];

/* ───────────── Notes shared with the learner ───────────── */

export const sharedNoteSeeds: SharedNoteSeed[] = [
  {
    id: 'sn-1',
    from: { name: L('Mr. Sami Haddad', 'أ. سامي حداد'), role: 'teacher' },
    courseId: 'c-math',
    lessonId: 'l-math-09',
    body: L(
      'Optimization checklist:\n1. Draw a diagram and name the variables.\n2. Write the quantity to optimise as a function of ONE variable.\n3. Differentiate and solve f′(x) = 0.\n4. Confirm with f″ or the endpoints.\n5. Answer the question in words, with units.',
      'خطوات حلّ مسائل القيم القصوى:\n1. ارسم شكلاً توضيحيّاً وسمِّ المتغيّرات.\n2. اكتب الكمية المطلوبة دالةً في متغيّر واحد.\n3. اشتقّ وحُلّ المعادلة f′(x) = 0.\n4. تحقّق بالمشتقة الثانية أو بطرفَي الفترة.\n5. اكتب الجواب في جملة مع الوحدات.',
    ),
    at: { d: -1, t: '15:10' },
  },
  {
    id: 'sn-2',
    from: { name: L('Lina K.', 'لينا ك.'), role: 'classmate' },
    courseId: 'c-phys',
    lessonId: 'l-phys-06',
    body: L(
      'Series: same current, resistances add, voltage is shared.\nParallel: same voltage, currents add, 1/R = 1/R₁ + 1/R₂.\nQuick check: the parallel total must be smaller than the smallest resistor (6 Ω and 3 Ω give 2 Ω).',
      'التوالي: التيار نفسه، المقاومات تُجمع، الجهد يتوزّع.\nالتوازي: الجهد نفسه، التيارات تُجمع، 1/R = 1/R₁ + 1/R₂.\nللتحقّق السريع: المقاومة المكافئة في التوازي أصغر من أصغر مقاومة (6 Ω و 3 Ω تعطيان 2 Ω).',
    ),
    at: { d: -3, t: '19:20' },
  },
  {
    id: 'sn-3',
    from: { name: L('Yousef H.', 'يوسف ح.'), role: 'classmate' },
    courseId: 'c-chem',
    lessonId: 'l-chem-02',
    body: L(
      'From the lab session you missed: bromine water stays orange with hexane (an alkane) but turns colourless with hexene (an alkene), because bromine adds across the C=C bond. Ms. Rana said this will be in the quiz.',
      'من حصة التجربة التي فاتتك: يبقى ماء البروم برتقاليّاً مع الهكسان (ألكان)، ويزول لونه مع الهكسين (ألكين) لأنّ البروم يُضاف إلى الرابطة C=C. وقالت أ. رنا إنّ هذا سيرد في الاختبار.',
    ),
    at: { d: -6, t: '21:30' },
  },
];

/* ───────────── Bookmarks ───────────── */

export const bookmarkSeeds: BookmarkSeed[] = [
  { id: 'bm-1', lessonId: 'l-math-09', at: { d: -1, t: '21:20' } },
  { id: 'bm-2', lessonId: 'l-phys-05', at: { d: -3, t: '20:25' } },
  { id: 'bm-3', lessonId: 'l-chem-02', at: { d: -7, t: '19:45' } },
  { id: 'bm-4', lessonId: 'l-ar-02', at: { d: -11, t: '17:30' } },
  { id: 'bm-5', lessonId: 'l-math-06', at: { d: -12, t: '16:40' } },
];

/* ───────────── Certificates ───────────── */

const courseCertificate = (suffix: string, en: string, ar: string): CertificateSeed => ({
  id: `cert-${suffix}`,
  kind: 'course',
  courseId: `c-${suffix}`,
  title: L(`Certificate of Completion — ${en}`, `شهادة إتمام — ${ar}`),
  description: L(
    `Awarded for completing every lesson and passing the chapter assessments of “${en}”.`,
    `تُمنح لمن أكمل جميع دروس مادة «${ar}» ونجح في اختبارات وحداتها.`,
  ),
});

export const certificateSeeds: CertificateSeed[] = [
  courseCertificate('math', 'Calculus: Limits, Derivatives & Integrals', 'التفاضل والتكامل: النهايات والمشتقات والتكاملات'),
  courseCertificate('phys', 'Physics: Electricity & Magnetism', 'الفيزياء: الكهرباء والمغناطيسية'),
  courseCertificate('chem', 'Organic Chemistry Essentials', 'أساسيات الكيمياء العضوية'),
  courseCertificate('bio', 'Genetics & Heredity', 'الوراثة وعلم الجينات'),
  courseCertificate('eng', 'Academic Writing in English', 'الكتابة الأكاديمية باللغة الإنجليزية'),
  courseCertificate('ar', 'Arabic Literature & Rhetoric', 'الأدب العربي والبلاغة'),
  courseCertificate('cs', 'Programming Fundamentals with Python', 'أساسيات البرمجة بلغة بايثون'),
  {
    id: 'cert-honor',
    kind: 'achievement',
    title: L('First-Term Honor Roll', 'لوحة الشرف للفصل الأول'),
    description: L(
      'Awarded to students who keep a high average, hand in all their work on time and attend live sessions regularly during the first term.',
      'تُمنح للطلبة الذين يحافظون على معدّل مرتفع ويسلّمون جميع واجباتهم في موعدها ويواظبون على حضور الحصص المباشرة في الفصل الأول.',
    ),
    // ids match the rules that re-derive these requirements in the store
    requirements: [
      { id: 'avg', label: L('Keep an overall average of 85% or higher', 'حافظ على معدّل عام 85% أو أعلى') },
      { id: 'overdue', label: L('Have no overdue assignments', 'لا تترك واجبات متأخّرة') },
      { id: 'attendance', label: L('Attend at least 90% of live sessions', 'احضر 90% على الأقلّ من الحصص المباشرة') },
    ],
  },
  {
    id: 'cert-national',
    kind: 'achievement',
    title: L('National Exam Readiness', 'الجاهزية للامتحان الوطني'),
    description: L(
      'Awarded when your mock exams and gap practice show that you are ready for the national examination.',
      'تُمنح عندما تدلّ نتائجك في الامتحانات التجريبية وتدريبات معالجة الفجوات على جاهزيتك للامتحان الوطني.',
    ),
    requirements: [
      { id: 'mock', label: L('Complete a full mock national exam', 'أكمل امتحاناً وطنيّاً تجريبيّاً كاملاً') },
      { id: 'mastery', label: L('Reach 75% average mastery', 'حقّق متوسّط إتقان 75%') },
      { id: 'gaps', label: L('Close every weak chapter with gap practice', 'عالج جميع الوحدات الضعيفة بتدريبات الفجوات') },
    ],
  },
];
