import type { LText, ScenarioId } from '@/data/types';
import { relIso } from '@/lib/time';
import type { CultureEvent, CultureState, Entry, Recommendation, Reservation } from './types';

const L = (en: string, ar: string): LText => ({ en, ar });

/** Days from `now` until the n-th coming school day (the school week is Sunday–Thursday). */
export function schoolDaysAhead(now: Date, n: number): number {
  let d = 0;
  let left = n;
  while (left > 0) {
    d += 1;
    if ((now.getDay() + d) % 7 <= 4) left -= 1;
  }
  return d;
}

/** Days until the next given weekday (0 = Sunday); `strict` never returns today. */
function daysTo(now: Date, weekday: number, strict = false): number {
  const d = (weekday - now.getDay() + 7) % 7;
  return d === 0 && strict ? 7 : d;
}

const LIBRARY = L('School library', 'مكتبة المدرسة');
const MEDIA_ROOM = L('School media library · watch it in the media room in a free period', 'المكتبة المرئية في المدرسة · شاهده في قاعة الوسائط في حصة فراغ');
const FILM_CLUB = L('Thursday film club · school auditorium', 'نادي السينما يوم الخميس · مسرح المدرسة');

export function seedCulture(scenario: ScenarioId, now: Date): CultureState {
  const at = (d: number, t: string) => relIso({ d, t }, now);
  const fresh = scenario === 'new';

  // The film club meets on Thursdays after the last period.
  const thursday = daysTo(now, 4);
  const firstClub = thursday === 0 && now.getHours() >= 15 ? 7 : thursday;

  const recs: Recommendation[] = [
    {
      id: 'r-theeb',
      type: 'screening',
      title: L('Theeb', 'ذيب'),
      creator: L('Naji Abu Nowar', 'ناجي أبو نوّار'),
      year: 2014,
      length: 100,
      about: L('A Jordanian feature film set in the desert of the Hejaz in 1916, seen through the eyes of a Bedouin boy.', 'فيلم روائي أردني تدور أحداثه في بادية الحجاز عام 1916، ونراها بعينَي فتى بدوي.'),
      teacherId: 't-ar',
      note: L(
        'Listen to how little the characters say and how much you still understand. We will use it on Sunday when we talk about narration and point of view.',
        'انتبه إلى قلّة ما تقوله الشخصيات وكثرة ما تفهمه مع ذلك. سنعود إليه يوم الأحد في درس السرد ووجهة النظر.',
      ),
      courseId: 'c-ar',
      recommendedAt: at(-6, '13:10'),
      where: FILM_CLUB,
      eventId: 'e-club-1',
      tone: 'amber',
    },
    {
      id: 'r-nazra',
      type: 'story',
      title: L('A Glance', 'نظرة'),
      creator: L('Yusuf Idris', 'يوسف إدريس'),
      year: 1954,
      length: 3,
      about: L('A very short story about a small girl carrying a tray through a crowded street.', 'قصة قصيرة جداً عن طفلة صغيرة تحمل صينية وتعبر بها شارعاً مزدحماً.'),
      teacherId: 't-ar',
      note: L('Three pages, ten minutes. Read it twice: once for the story, once to see how one detail carries the whole meaning.', 'ثلاث صفحات في عشر دقائق. اقرأها مرتين: مرة للحكاية، ومرة لترى كيف تحمل تفصيلة واحدة المعنى كلّه.'),
      courseId: 'c-ar',
      recommendedAt: at(-1, '11:40'),
      where: L('In the collection held by the school library', 'ضمن المجموعة القصصية المتوفرة في مكتبة المدرسة'),
      library: { copies: 2, available: 2, shelf: 'AR 813 · I' },
      tone: 'cyan',
    },
    {
      id: 'r-code',
      type: 'book',
      title: L('Code: The Hidden Language of Computer Hardware and Software', 'الشيفرة: اللغة الخفية لعتاد الحاسوب وبرمجياته'),
      creator: L('Charles Petzold', 'تشارلز بيتزولد'),
      year: 1999,
      length: 390,
      about: L('Builds a working computer on paper, starting from a torch and two friends sending signals at night.', 'يبني حاسوباً كاملاً على الورق، بادئاً من مصباح يدوي وصديقين يتبادلان الإشارات ليلاً.'),
      teacherId: 't-cs',
      note: L('You do not have to read all of it. Chapters 1 to 12 are enough to make the logic-gates unit feel obvious.', 'لا يلزمك أن تقرأه كلّه. الفصول من 1 إلى 12 تكفي لتصير وحدة البوابات المنطقية بديهية.'),
      courseId: 'c-cs',
      recommendedAt: at(-2, '09:25'),
      where: L('School library · English edition', 'مكتبة المدرسة · الطبعة الإنجليزية'),
      library: { copies: 1, available: 1, shelf: 'CS 004 · P' },
      tone: 'navy',
    },
    {
      id: 'r-abu-raed',
      type: 'screening',
      title: L('Captain Abu Raed', 'كابتن أبو رائد'),
      creator: L('Amin Matalqa', 'أمين مطالقة'),
      year: 2007,
      length: 102,
      about: L('A Jordanian film about an airport cleaner in Amman whom the neighbourhood children take for a pilot.', 'فيلم أردني عن عامل نظافة في مطار عمّان يظنّه أطفال الحيّ طيّاراً.'),
      teacherId: 't-eng',
      note: L('It is filmed in streets you know. Watch it with the English subtitles on and note five phrases you would have translated differently.', 'صُوِّر في شوارع تعرفها. شاهده مع الترجمة الإنجليزية ودوِّن خمس عبارات كنت ستترجمها بطريقة أخرى.'),
      courseId: 'c-eng',
      recommendedAt: at(-4, '14:05'),
      where: FILM_CLUB,
      eventId: 'e-club-2',
      tone: 'orange',
    },
    {
      id: 'r-men-sun',
      type: 'book',
      title: L('Men in the Sun', 'رجال في الشمس'),
      creator: L('Ghassan Kanafani', 'غسان كنفاني'),
      year: 1963,
      length: 108,
      about: L('A short novel about three men of three generations trying to cross the desert to find work.', 'رواية قصيرة عن ثلاثة رجال من ثلاثة أجيال يحاولون عبور الصحراء بحثاً عن عمل.'),
      teacherId: 't-ar',
      note: L('It is on the reading list for the national exam, and it is short. Finish it before the unit starts and the lessons will be twice as easy.', 'هي ضمن قائمة القراءة للامتحان الوطني، وهي قصيرة. أنهِها قبل بداية الوحدة فتصير الدروس أسهل مرتين.'),
      courseId: 'c-ar',
      recommendedAt: at(-11, '10:15'),
      where: LIBRARY,
      library: { copies: 4, available: 1, shelf: 'AR 813 · K' },
      tone: 'orange',
    },
    {
      id: 'r-brief-history',
      type: 'book',
      title: L('A Brief History of Time', 'تاريخ موجز للزمن'),
      creator: L('Stephen Hawking', 'ستيفن هوكينغ'),
      year: 1988,
      length: 256,
      about: L('A physicist explains space, time and black holes for readers who are not physicists.', 'عالم فيزياء يشرح المكان والزمان والثقوب السوداء لقرّاء ليسوا فيزيائيين.'),
      teacherId: 't-phys',
      note: L('You asked in class what happens to time near a black hole. Chapter 6 answers you better than I did.', 'سألتَ في الحصة عمّا يحدث للزمن قرب الثقب الأسود. الفصل السادس يجيبك أفضل ممّا أجبتك.'),
      courseId: 'c-phys',
      recommendedAt: at(-8, '12:30'),
      where: LIBRARY,
      library: { copies: 2, available: 1, shelf: 'SC 523 · H' },
      tone: 'slate',
    },
    {
      id: 'r-october-sky',
      type: 'film',
      title: L('October Sky', 'سماء أكتوبر'),
      creator: L('Joe Johnston', 'جو جونستون'),
      year: 1999,
      length: 108,
      about: L('The true story of a miner’s son who starts building rockets with his school friends.', 'القصة الحقيقية لابن عامل منجم يبدأ ببناء الصواريخ مع زملائه في المدرسة.'),
      teacherId: 't-phys',
      note: L('Everything they get wrong with their first rockets is in our projectile motion unit. Count the mistakes.', 'كلّ ما أخطأوا فيه في صواريخهم الأولى موجود في وحدة حركة المقذوفات. عُدَّ الأخطاء.'),
      courseId: 'c-phys',
      recommendedAt: at(-13, '13:45'),
      where: MEDIA_ROOM,
      tone: 'navy',
    },
    {
      id: 'r-people-cave',
      type: 'play',
      title: L('The People of the Cave', 'أهل الكهف'),
      creator: L('Tawfiq al-Hakim', 'توفيق الحكيم'),
      year: 1933,
      length: 176,
      about: L('A play in four acts about sleepers who wake after three centuries and try to live in a time that is not theirs.', 'مسرحية في أربعة فصول عن نيام يستيقظون بعد ثلاثة قرون ويحاولون العيش في زمن ليس زمنهم.'),
      teacherId: 't-ar',
      note: L('Grade 11 is staging it this month. Read the first act before you see it, and you will notice what the director changed.', 'يقدّمها الصف الحادي عشر على المسرح هذا الشهر. اقرأ الفصل الأول قبل العرض وستلاحظ ما غيّره المخرج.'),
      courseId: 'c-ar',
      recommendedAt: at(-16, '09:50'),
      where: LIBRARY,
      library: { copies: 4, available: 4, shelf: 'AR 812 · H' },
      tone: 'green',
    },
    {
      id: 'r-necklace',
      type: 'story',
      title: L('The Necklace', 'العِقد'),
      creator: L('Guy de Maupassant', 'غي دو موباسان'),
      year: 1884,
      length: 10,
      about: L('A short story about a borrowed necklace and the ten years that follow one evening.', 'قصة قصيرة عن عِقد مستعار وعن عشر سنوات تلت سهرة واحدة.'),
      teacherId: 't-eng',
      note: L('The best example I know of a twist ending. We will write our own in the creative writing task.', 'أفضل مثال أعرفه على النهاية المفاجئة. سنكتب نهاياتنا في مهمة الكتابة الإبداعية.'),
      courseId: 'c-eng',
      recommendedAt: at(-21, '11:00'),
      where: L('In the Grade 12 short-story reader · school library', 'في كتاب القصص القصيرة للصف الثاني عشر · مكتبة المدرسة'),
      library: { copies: 6, available: 5, shelf: 'EN 823 · M' },
      tone: 'slate',
    },
    {
      id: 'r-days',
      type: 'book',
      title: L('The Days', 'الأيام'),
      creator: L('Taha Hussein', 'طه حسين'),
      year: 1929,
      length: 160,
      about: L('The first part of the author’s autobiography: a blind boy growing up in an Egyptian village.', 'الجزء الأول من سيرة المؤلف الذاتية: طفل كفيف ينشأ في قرية مصرية.'),
      teacherId: 't-ar',
      note: L('He writes about himself in the third person. Ask yourself why, and you have your essay.', 'يكتب عن نفسه بضمير الغائب. اسأل نفسك عن السبب، وستجد موضوع مقالك.'),
      courseId: 'c-ar',
      recommendedAt: at(-38, '10:20'),
      where: LIBRARY,
      library: { copies: 5, available: 3, shelf: 'AR 928 · H' },
      tone: 'cyan',
    },
    {
      id: 'r-hidden-figures',
      type: 'film',
      title: L('Hidden Figures', 'أرقام مخفية'),
      creator: L('Theodore Melfi', 'ثيودور ميلفي'),
      year: 2016,
      length: 127,
      about: L('Three mathematicians whose calculations helped send the first American astronaut into orbit.', 'ثلاث عالمات رياضيات ساعدت حساباتهن في إرسال أول رائد فضاء أمريكي إلى المدار.'),
      teacherId: 't-math',
      note: L('For everyone who asks me where we will ever use this. The orbit scene is analytic geometry, nothing more.', 'لكلّ من يسألني: أين سنستخدم هذا؟ مشهد حساب المدار هندسة تحليلية لا أكثر.'),
      courseId: 'c-math',
      recommendedAt: at(-44, '12:10'),
      where: MEDIA_ROOM,
      tone: 'cyan',
    },
    {
      id: 'r-old-man',
      type: 'book',
      title: L('The Old Man and the Sea', 'العجوز والبحر'),
      creator: L('Ernest Hemingway', 'إرنست همنغواي'),
      year: 1952,
      length: 127,
      about: L('An old Cuban fisherman, eighty-four days without a catch, and one very large fish.', 'صيّاد كوبي عجوز مضى عليه أربعة وثمانون يوماً بلا صيد، وسمكة واحدة هائلة.'),
      teacherId: 't-eng',
      note: L('Short sentences, simple words, and still not an easy book. A good first novel to read in English from cover to cover.', 'جمل قصيرة وكلمات بسيطة، ومع ذلك ليس كتاباً سهلاً. رواية مناسبة لتكون أول ما تقرؤه بالإنجليزية كاملاً.'),
      courseId: 'c-eng',
      recommendedAt: at(-60, '09:15'),
      where: LIBRARY,
      library: { copies: 3, available: 2, shelf: 'EN 813 · H' },
      tone: 'navy',
    },
    {
      id: 'r-animal-farm',
      type: 'book',
      title: L('Animal Farm', 'مزرعة الحيوان'),
      creator: L('George Orwell', 'جورج أورويل'),
      year: 1945,
      length: 112,
      about: L('The animals of a farm drive out the farmer and try to run it themselves.', 'حيوانات مزرعة تطرد صاحبها وتحاول إدارتها بنفسها.'),
      teacherId: 't-eng',
      note: L('Read it as a story first. Then we will read it again in class as an argument.', 'اقرأه أولاً على أنه حكاية. ثم نقرؤه معاً في الصف على أنه حُجّة.'),
      courseId: 'c-eng',
      recommendedAt: at(-82, '10:40'),
      where: LIBRARY,
      library: { copies: 3, available: 0, shelf: 'EN 823 · O' },
      tone: 'green',
    },
  ];

  const events: CultureEvent[] = [
    {
      id: 'e-club-1',
      kind: 'filmClub',
      title: L('Film club: Theeb', 'نادي السينما: ذيب'),
      about: L('The film club meets after the last period. A short introduction by the Arabic department, the film, then twenty minutes of discussion.', 'يجتمع نادي السينما بعد الحصة الأخيرة. تقديم قصير من قسم اللغة العربية، ثم الفيلم، ثم نقاش لعشرين دقيقة.'),
      at: at(firstClub, '15:30'),
      minutes: 130,
      venue: L('School auditorium', 'مسرح المدرسة'),
      seats: 40,
      taken: fresh ? 31 : 32,
      going: !fresh,
      recId: 'r-theeb',
    },
    {
      id: 'e-bookfair',
      kind: 'bookFair',
      title: L('School book fair', 'معرض الكتاب المدرسي'),
      about: L('Three days of Arabic and English books at school prices, a swap table for books you have finished, and the library’s new arrivals.', 'ثلاثة أيام من الكتب العربية والإنجليزية بأسعار مدرسية، وطاولة لتبادل الكتب التي أنهيتها، وجديد المكتبة.'),
      at: at(daysTo(now, 0, true), '09:00'),
      minutes: 300,
      venue: L('Library hall', 'قاعة المكتبة'),
      taken: 148,
      going: false,
    },
    {
      id: 'e-club-2',
      kind: 'filmClub',
      title: L('Film club: Captain Abu Raed', 'نادي السينما: كابتن أبو رائد'),
      about: L('The film club meets after the last period. Introduced by the English department, shown with English subtitles.', 'يجتمع نادي السينما بعد الحصة الأخيرة. يقدّمه قسم اللغة الإنجليزية، ويُعرض مع ترجمة إنجليزية.'),
      at: at(firstClub + 7, '15:30'),
      minutes: 130,
      venue: L('School auditorium', 'مسرح المدرسة'),
      seats: 40,
      taken: 12,
      going: false,
      recId: 'r-abu-raed',
    },
    {
      id: 'e-theatre',
      kind: 'theatre',
      title: L('Theatre evening: The People of the Cave', 'أمسية مسرحية: أهل الكهف'),
      about: L('The Grade 11 drama club performs the play in a shortened version. Families are welcome; doors open half an hour before.', 'يقدّم نادي المسرح في الصف الحادي عشر المسرحية في نسخة مختصرة. الدعوة عامة للأهالي، وتُفتح الأبواب قبل العرض بنصف ساعة.'),
      at: at(daysTo(now, 2, true) + 7, '18:00'),
      minutes: 90,
      venue: L('School theatre', 'مسرح المدرسة'),
      seats: 120,
      taken: 86,
      going: false,
      recId: 'r-people-cave',
    },
    {
      id: 'e-shorts',
      kind: 'festival',
      title: L('Schools’ short film evening', 'أمسية الأفلام القصيرة للمدارس'),
      about: L(
        'Twelve short films made by students from schools across Amman, shown on a cinema screen. The school bus leaves from the main gate and returns after the show.',
        'اثنا عشر فيلماً قصيراً من صنع طلبة مدارس عمّان تُعرض على شاشة سينما. تنطلق حافلة المدرسة من البوابة الرئيسية وتعود بعد العرض.',
      ),
      at: at(daysTo(now, 6, true) + 7, '17:30'),
      minutes: 120,
      venue: L('Qamar Cinema, Jabal Amman', 'سينما قمر، جبل عمّان'),
      seats: 60,
      taken: 44,
      going: false,
      needsParent: true,
      fee: 2,
    },
  ];

  if (fresh) return { recs, pickId: 'r-theeb', entries: {}, seen: [], reservations: {}, events, goal: null };

  const entries: Record<string, Entry> = {
    'r-men-sun': { status: 'now', progress: 58, addedAt: at(-9, '19:10') },
    'r-theeb': { status: 'want', progress: 0, addedAt: at(-5, '16:20') },
    'r-brief-history': { status: 'want', progress: 0, addedAt: at(-1, '17:05') },
    'r-october-sky': { status: 'want', progress: 0, addedAt: at(-5, '16:22') },
    'r-necklace': { status: 'done', progress: 10, addedAt: at(-14, '18:00'), finishedAt: at(-12, '21:15'), rating: 3 },
    'r-days': {
      status: 'done',
      progress: 160,
      addedAt: at(-36, '18:30'),
      finishedAt: at(-20, '20:40'),
      rating: 5,
      reflection: L(
        'I think he uses the third person because he is looking at the boy from far away, as if he were someone else. It made the sad parts easier to read.',
        'أظنّ أنه يستخدم ضمير الغائب لأنه ينظر إلى الطفل من بعيد كأنه شخص آخر. هذا جعل المقاطع الحزينة أسهل قراءةً.',
      ),
      sentAt: at(-20, '20:45'),
      reply: L('That is exactly the distance I wanted you to notice. Open your essay with it.', 'هذه بالضبط المسافة التي أردتك أن تلاحظها. افتتح بها مقالك.'),
    },
    'r-hidden-figures': {
      status: 'done',
      progress: 127,
      addedAt: at(-42, '17:00'),
      finishedAt: at(-30, '21:00'),
      rating: 5,
      reflection: L('I paused the orbit scene and tried the calculation. I got lost at the change from the ellipse to the parabola.', 'أوقفتُ مشهد المدار وحاولت الحساب. ضعتُ عند الانتقال من القطع الناقص إلى القطع المكافئ.'),
      sentAt: at(-30, '21:10'),
    },
    'r-old-man': { status: 'done', progress: 127, addedAt: at(-58, '18:10'), finishedAt: at(-45, '19:30'), rating: 4 },
    'r-animal-farm': { status: 'done', progress: 112, addedAt: at(-80, '18:00'), finishedAt: at(-70, '20:00'), rating: 4 },
  };

  const reservations: Record<string, Reservation> = {
    'r-brief-history': { at: at(-1, '17:06'), pickupBy: at(schoolDaysAhead(now, 2), '14:00'), code: 'LIB-4827' },
  };
  return {
    recs,
    pickId: 'r-theeb',
    entries,
    seen: recs.filter((r) => !['r-nazra', 'r-code', 'r-abu-raed'].includes(r.id)).map((r) => r.id),
    reservations,
    events,
    goal: 12,
  };
}
