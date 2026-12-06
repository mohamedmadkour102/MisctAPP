import type { Classmate, FaqItem, LText } from '../types';
import type { DeviceSeed, TicketSeed } from './seedTypes';

const L = (en: string, ar: string): LText => ({ en, ar });

/* ───────────── Help centre ───────────── */

export const faqSeeds: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'account',
    q: L('How do I change the language of the app?', 'كيف أغيّر لغة التطبيق؟'),
    a: L(
      'Open Account, go to the settings and choose English or Arabic. The app switches at once, including the direction of the layout, and all lesson content is available in both languages.',
      'افتح «حسابي» وانتقل إلى الإعدادات ثم اختر العربية أو الإنجليزية. يتغيّر التطبيق فوراً مع اتجاه العرض، وجميع محتويات الدروس متوفّرة باللغتين.',
    ),
  },
  {
    id: 'faq-2',
    category: 'account',
    q: L('How do I turn on two-factor authentication?', 'كيف أفعّل التحقّق بخطوتين؟'),
    a: L(
      'Open Account, go to Security and switch on two-factor authentication. From then on you will be asked for a verification code whenever you sign in on a new device.',
      'افتح «حسابي» وانتقل إلى «الأمان» ثم فعّل التحقّق بخطوتين. بعدها سيُطلب منك رمز تحقّق في كلّ مرّة تسجّل فيها الدخول من جهاز جديد.',
    ),
  },
  {
    id: 'faq-3',
    category: 'account',
    q: L('How do I sign out of a device I no longer use?', 'كيف أسجّل الخروج من جهاز لم أعد أستخدمه؟'),
    a: L(
      'In Account, open Security and then Devices to see every device that is signed in to your account. Choose the device you want to remove and sign it out.',
      'من «حسابي» افتح «الأمان» ثم «الأجهزة» لترى جميع الأجهزة التي سُجّل منها الدخول إلى حسابك. اختر الجهاز الذي تريد إزالته وسجّل الخروج منه.',
    ),
  },
  {
    id: 'faq-4',
    category: 'courses',
    q: L('How do I join a course from the catalogue?', 'كيف ألتحق بمادة من دليل المواد؟'),
    a: L(
      'Open Explore in the Learning tab. Some courses can be joined straight away; others need your school’s approval, so you send an access request and receive a notification when it is approved.',
      'افتح «استكشاف» في تبويب «التعلّم». بعض المواد يمكنك الالتحاق بها مباشرة، وبعضها يحتاج إلى موافقة المدرسة، فترسل طلب التحاق ويصلك إشعار عند الموافقة عليه.',
    ),
  },
  {
    id: 'faq-5',
    category: 'courses',
    q: L('Why is the next chapter locked?', 'لماذا الوحدة التالية مقفلة؟'),
    a: L(
      'A chapter opens when you pass the assessment at the end of the chapter before it. Complete the lessons and pass the quiz, and the next chapter unlocks automatically.',
      'تُفتح الوحدة عندما تنجح في اختبار نهاية الوحدة التي تسبقها. أكمل الدروس وانجح في الاختبار القصير، فتُفتح الوحدة التالية تلقائيّاً.',
    ),
  },
  {
    id: 'faq-6',
    category: 'courses',
    q: L('How do I get my certificate?', 'كيف أحصل على شهادتي؟'),
    a: L(
      'A course certificate is issued automatically once you have completed every lesson and passed all the chapter assessments. You will find it in Progress under Certificates, where you can download or share it.',
      'تصدر شهادة المادة تلقائيّاً بعد إكمال جميع الدروس والنجاح في جميع اختبارات الوحدات. تجدها في «التقدّم» ضمن «الشهادات»، ومن هناك يمكنك تنزيلها أو مشاركتها.',
    ),
  },
  {
    id: 'faq-7',
    category: 'live',
    q: L('How do I join a live session?', 'كيف أنضمّ إلى حصة مباشرة؟'),
    a: L(
      'Open the session from the home screen, the calendar or the course page and choose Join when it starts. The session opens in the meeting tool your teacher selected: Zoom, Google Meet or Microsoft Teams.',
      'افتح الحصة من الشاشة الرئيسة أو من التقويم أو من صفحة المادة، واختر «انضمام» عند بدئها. تُفتح الحصة في أداة الاجتماعات التي اختارها المعلّم: Zoom أو Google Meet أو Microsoft Teams.',
    ),
  },
  {
    id: 'faq-8',
    category: 'live',
    q: L('I missed a live session. What can I do?', 'فاتتني حصة مباشرة، فماذا أفعل؟'),
    a: L(
      'Most sessions are recorded. Open the session page and watch the recording when it is ready. Your attendance remains marked as absent, but you will not miss the content.',
      'تُسجَّل معظم الحصص. افتح صفحة الحصة وشاهد التسجيل عند توفّره. يبقى غيابك مسجّلاً، لكنك لن تفوّت محتوى الحصة.',
    ),
  },
  {
    id: 'faq-9',
    category: 'assessments',
    q: L('Can I retake a quiz?', 'هل أستطيع إعادة اختبار قصير؟'),
    a: L(
      'Yes, as long as you have attempts left. The number of attempts is shown on the quiz page, and your best score is the one that counts.',
      'نعم، ما دامت لديك محاولات متبقّية. يظهر عدد المحاولات في صفحة الاختبار، وتُعتمد أعلى علامة تحصل عليها.',
    ),
  },
  {
    id: 'faq-10',
    category: 'assessments',
    q: L('What happens if the time runs out during a test?', 'ماذا يحدث إذا انتهى الوقت في أثناء الاختبار؟'),
    a: L(
      'Your answers are saved as you go. When the timer reaches zero, the test is submitted automatically with the answers you have given so far.',
      'تُحفظ إجاباتك أولاً بأول. وعند انتهاء الوقت يُسلَّم الاختبار تلقائيّاً بالإجابات التي أدخلتها حتى تلك اللحظة.',
    ),
  },
  {
    id: 'faq-11',
    category: 'assessments',
    q: L('How do I submit an assignment?', 'كيف أسلّم واجباً؟'),
    a: L(
      'Open the assignment and add your work as text, a file or a link, depending on what the teacher allows, then choose Submit. If resubmission is allowed, you can replace your work until it has been graded.',
      'افتح الواجب وأضف حلّك نصّاً أو ملفّاً أو رابطاً بحسب ما يسمح به المعلّم، ثم اختر «تسليم». وإذا كانت إعادة التسليم مسموحة فيمكنك استبدال حلّك ما دام لم يُصحَّح.',
    ),
  },
  {
    id: 'faq-12',
    category: 'technical',
    q: L('Can I study without an internet connection?', 'هل أستطيع الدراسة دون اتصال بالإنترنت؟'),
    a: L(
      'Yes. Download a lesson from its page while you are online and it will be available in your downloads. Your progress is synchronised the next time you connect.',
      'نعم. نزّل الدرس من صفحته وأنت متّصل بالإنترنت فيصبح متاحاً ضمن تنزيلاتك. ويُحدَّث تقدّمك عند اتصالك بالإنترنت في المرّة التالية.',
    ),
  },
  {
    id: 'faq-13',
    category: 'technical',
    q: L('A lesson or recording will not play. What should I try?', 'لا يعمل الدرس أو التسجيل، فماذا أفعل؟'),
    a: L(
      'Check your connection, then close the lesson and open it again. If the problem continues, download the lesson for offline viewing or send a support ticket with the name of the lesson.',
      'تحقّق من اتصالك بالإنترنت، ثم أغلق الدرس وافتحه من جديد. وإذا استمرّت المشكلة فنزّل الدرس لمشاهدته دون اتصال، أو أرسل طلب دعم واذكر فيه اسم الدرس.',
    ),
  },
  {
    id: 'faq-14',
    category: 'other',
    q: L('How do I contact my teacher?', 'كيف أتواصل مع معلّمي؟'),
    a: L(
      'Open Teachers and choose Messages to start or continue a conversation. You can also reply directly to any feedback that a teacher sends you.',
      'افتح «المعلّمون» واختر «الرسائل» لبدء محادثة أو متابعة محادثة سابقة. ويمكنك أيضاً الردّ مباشرة على أيّ ملاحظة يرسلها إليك المعلّم.',
    ),
  },
];

/* ───────────── Support tickets ───────────── */

export const ticketSeeds: TicketSeed[] = [
  {
    id: 'tk-1',
    number: 'SUP-20417',
    subject: L('Session recording stops after a few minutes', 'تسجيل الحصة يتوقّف بعد بضع دقائق'),
    category: 'technical',
    status: 'answered',
    created: { d: -3, t: '19:10' },
    messages: [
      {
        id: 'tk-1-m1',
        from: 'me',
        body: L(
          'The recording of “Electric Fields Problem Solving” stops at about 13 minutes and goes back to the beginning. I tried twice on my phone and once on the tablet.',
          'يتوقّف تسجيل حصة «حلّ مسائل المجال الكهربائي» عند الدقيقة 13 تقريباً ثم يعود إلى البداية. جرّبت مرّتين على الهاتف ومرّة على الجهاز اللوحي.',
        ),
        at: { d: -3, t: '19:10' },
      },
      {
        id: 'tk-1-m2',
        from: 'support',
        body: L(
          'Thank you for reporting this, Ahmed. The recording file was incomplete; we have processed it again and it now plays to the end. Please try once more and let us know if the problem returns.',
          'شكراً لإبلاغنا يا أحمد. تبيّن أنّ ملف التسجيل لم يكن مكتملاً، وقد أعدنا معالجته وصار يعمل حتى نهايته. نرجو أن تجرّب مرّة أخرى وأن تخبرنا إن تكرّرت المشكلة.',
        ),
        at: { d: -2, t: '10:25' },
      },
    ],
  },
  {
    id: 'tk-2',
    number: 'SUP-20455',
    subject: L('What happens to the timer if my connection drops?', 'ماذا يحدث للمؤقّت إذا انقطع الاتصال؟'),
    category: 'assessments',
    status: 'open',
    created: { d: -1, t: '21:40' },
    messages: [
      {
        id: 'tk-2-m1',
        from: 'me',
        body: L(
          'I have the Electric Circuits test in a few days and my home internet is not always stable. If the connection drops during the test, does the timer keep running, and will my answers be saved?',
          'لديّ اختبار الدارات الكهربائية بعد أيام، واتصال الإنترنت في البيت غير مستقرّ أحياناً. إذا انقطع الاتصال في أثناء الاختبار، هل يستمرّ المؤقّت في العدّ؟ وهل تُحفظ إجاباتي؟',
        ),
        at: { d: -1, t: '21:40' },
      },
    ],
  },
  {
    id: 'tk-3',
    number: 'SUP-20288',
    subject: L('Updating my guardian’s phone number', 'تحديث رقم هاتف وليّ الأمر'),
    category: 'account',
    status: 'closed',
    created: { d: -34, t: '16:05' },
    messages: [
      {
        id: 'tk-3-m1',
        from: 'me',
        body: L(
          'My father has changed his phone number. How can I update the guardian contact shown in my profile?',
          'غيّر والدي رقم هاتفه. كيف أحدّث بيانات وليّ الأمر الظاهرة في ملفّي الشخصي؟',
        ),
        at: { d: -34, t: '16:05' },
      },
      {
        id: 'tk-3-m2',
        from: 'support',
        body: L(
          'Guardian details are managed by the school office, so they cannot be edited in the app. We have forwarded your request, and the registrar will confirm the new number with your guardian directly.',
          'بيانات وليّ الأمر تديرها إدارة المدرسة، ولذلك لا يمكن تعديلها من التطبيق. حوّلنا طلبك إلى الإدارة، وسيتواصل قسم التسجيل مع وليّ أمرك مباشرة لتأكيد الرقم الجديد.',
        ),
        at: { d: -33, t: '09:15' },
      },
      {
        id: 'tk-3-m3',
        from: 'me',
        body: L('The number has been updated. Thank you.', 'تم تحديث الرقم. شكراً لكم.'),
        at: { d: -32, t: '18:30' },
      },
    ],
  },
];

/* ───────────── Signed-in devices ───────────── */

export const deviceSeeds: DeviceSeed[] = [
  { id: 'dev-1', name: 'iPhone 15', platform: 'ios', client: 'MISCT Learner 1.0', location: L('Amman', 'عمّان'), lastActive: { min: -1 }, current: true },
  { id: 'dev-2', name: 'Galaxy Tab S9', platform: 'tablet', client: 'MISCT Learner 1.0', location: L('Amman', 'عمّان'), lastActive: { d: -1, t: '20:15' }, current: false },
  { id: 'dev-3', name: 'Windows PC', platform: 'web', client: 'Chrome 131', location: L('Amman', 'عمّان'), lastActive: { d: -3, t: '22:05' }, current: false },
  { id: 'dev-4', name: 'Galaxy A34', platform: 'android', client: 'MISCT Learner 0.9', location: L('Irbid', 'إربد'), lastActive: { d: -41, t: '13:20' }, current: false },
];

/* ───────────── Classmates (leaderboard) ───────────── */

export const classmateSeeds: Classmate[] = [
  { id: 'cm-1', name: L('Lina K.', 'لينا ك.'), tone: 'cyan', xpAll: 1980, xpMonth: 560, xpWeek: 150 },
  { id: 'cm-2', name: L('Yousef H.', 'يوسف ح.'), tone: 'navy', xpAll: 1845, xpMonth: 610, xpWeek: 170 },
  { id: 'cm-3', name: L('Adam S.', 'آدم س.'), tone: 'green', xpAll: 1720, xpMonth: 470, xpWeek: 120 },
  { id: 'cm-4', name: L('Maya T.', 'مايا ط.'), tone: 'orange', xpAll: 1610, xpMonth: 520, xpWeek: 140 },
  { id: 'cm-5', name: L('Karim A.', 'كريم ع.'), tone: 'slate', xpAll: 1540, xpMonth: 400, xpWeek: 100 },
  { id: 'cm-6', name: L('Nour D.', 'نور د.'), tone: 'cyan', xpAll: 1465, xpMonth: 480, xpWeek: 130 },
  { id: 'cm-7', name: L('Hala M.', 'هلا م.'), tone: 'orange', xpAll: 1390, xpMonth: 380, xpWeek: 110 },
  { id: 'cm-8', name: L('Tariq B.', 'طارق ب.'), tone: 'navy', xpAll: 1310, xpMonth: 420, xpWeek: 90 },
  { id: 'cm-9', name: L('Salma R.', 'سلمى ر.'), tone: 'green', xpAll: 1235, xpMonth: 330, xpWeek: 115 },
  { id: 'cm-10', name: L('Zaid N.', 'زيد ن.'), tone: 'slate', xpAll: 1150, xpMonth: 390, xpWeek: 80 },
  { id: 'cm-11', name: L('Rami J.', 'رامي ج.'), tone: 'cyan', xpAll: 1060, xpMonth: 290, xpWeek: 95 },
  { id: 'cm-12', name: L('Jana F.', 'جنى ف.'), tone: 'orange', xpAll: 975, xpMonth: 300, xpWeek: 70 },
  { id: 'cm-13', name: L('Faris W.', 'فارس و.'), tone: 'navy', xpAll: 880, xpMonth: 240, xpWeek: 75 },
  { id: 'cm-14', name: L('Dima Q.', 'ديما ق.'), tone: 'green', xpAll: 760, xpMonth: 250, xpWeek: 50 },
  { id: 'cm-15', name: L('Hamza E.', 'حمزة إ.'), tone: 'slate', xpAll: 620, xpMonth: 170, xpWeek: 55 },
];
