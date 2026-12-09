import type { ID, LText, ScenarioId } from '@/data/types';
import { addDays, dayKey, relIso, resolveRel } from '@/lib/time';
import type { Coach, DoseUnit, Exercise, Fixture, FitnessTest, Plan, PlanDay, Program, Session, SportsState } from './types';

/** Everything here is fictional: coaches, clubs, opponent schools and the league. */

const L = (en: string, ar: string): LText => ({ en, ar });

/* The school week is Sunday to Thursday. Seeded dates stay relative to today, but they are placed on
   days the school (or a club) is actually open, so the week reads like a real one. */
const schoolOpen = (d: Date) => d.getDay() !== 5 && d.getDay() !== 6;
const clubOpen = (d: Date) => d.getDay() !== 5;

/** Days from today to the nth open day ahead; 0 is today whatever the weekday. */
function nthOpen(n: number, now: Date, open: (d: Date) => boolean): number {
  let offset = 0;
  for (let left = n; left > 0; ) {
    offset += 1;
    if (open(addDays(now, offset))) left -= 1;
  }
  return offset;
}

/** A past (or far) day offset, moved away from today until it lands on a school day. */
function nearSchool(d: number, now: Date): number {
  let offset = d;
  while (offset !== 0 && !schoolOpen(addDays(now, offset))) offset += d > 0 ? 1 : -1;
  return offset;
}

/** The next league match: the third school day from today. Earlier rounds were weekly before it. */
const matchOffset = (now: Date) => nthOpen(3, now, schoolOpen);

const coaches: Coach[] = [
  { id: 'c-tariq', name: L('Coach Tariq Saleh', 'المدرّب طارق صالح'), role: L('Head of PE · Football coach', 'رئيس قسم التربية الرياضية · مدرّب كرة القدم'), tone: 'navy' },
  { id: 'c-yazan', name: L('Coach Yazan Odeh', 'المدرّب يزن عودة'), role: L('PE teacher · Basketball coach', 'معلّم التربية الرياضية · مدرّب كرة السلة'), tone: 'orange' },
  { id: 'c-hala', name: L('Coach Hala Qasem', 'المدرّبة هلا قاسم'), role: L('Swimming coach', 'مدرّبة السباحة'), tone: 'cyan' },
  { id: 'c-nour', name: L('Coach Nour Barakat', 'المدرّبة نور بركات'), role: L('PE teacher · Athletics coach', 'معلّمة التربية الرياضية · مدرّبة ألعاب القوى'), tone: 'green' },
  { id: 'c-karim', name: L('Coach Karim Shami', 'المدرّب كريم الشامي'), role: L('Academy head coach', 'المدير الفني للأكاديمية'), tone: 'slate' },
  { id: 'c-lina', name: L('Coach Lina Farah', 'المدرّبة لينا فرح'), role: L('Tennis coach', 'مدرّبة التنس'), tone: 'orange' },
  { id: 'c-majed', name: L('Coach Majed Rahhal', 'المدرّب ماجد رحّال'), role: L('Karate instructor · 3rd dan', 'مدرّب الكاراتيه · الحزام الأسود 3 دان'), tone: 'navy' },
];

const PLACE = {
  hall: L('Sports hall', 'الصالة الرياضية'),
  pitch: L('Main pitch', 'الملعب الرئيسي'),
  pitch2: L('Floodlit pitch 2', 'الملعب المُضاء 2'),
  pool: L('School pool', 'مسبح المدرسة'),
  track: L('Running track', 'مضمار الجري'),
  courts: L('Tennis courts', 'ملاعب التنس'),
  dojo: L('Activity room 2', 'قاعة الأنشطة 2'),
  gym: L('Fitness room', 'قاعة اللياقة'),
};

const BRING = {
  peKit: L('PE kit', 'الزيّ الرياضي'),
  trainers: L('Trainers', 'حذاء رياضي'),
  water: L('Water bottle', 'قارورة ماء'),
  boots: L('Football boots', 'حذاء كرة القدم'),
  shin: L('Shin pads', 'واقي الساق'),
  kit: L('Training kit', 'ملابس التدريب'),
  matchKit: L('Match kit (white)', 'طقم المباريات (الأبيض)'),
  swim: L('Swimsuit and cap', 'لباس السباحة والقبعة'),
  goggles: L('Goggles', 'نظارة السباحة'),
  towel: L('Towel', 'منشفة'),
  racket: L('Racket (or borrow one)', 'مضرب (أو استعر واحداً)'),
  gi: L('Karate suit', 'بدلة الكاراتيه'),
  spikes: L('Running shoes', 'حذاء الجري'),
  inhaler: L('Your inhaler', 'بخّاخك'),
};

function programs(scenario: ScenarioId, now: Date): Program[] {
  const at = (d: number, t: string) => relIso({ d, t }, now);
  /** nth school day / nth club day from today. */
  const sd = (n: number) => nthOpen(n, now, schoolOpen);
  const cd = (n: number) => nthOpen(n, now, clubOpen);
  const fresh = scenario === 'new';
  return [
    {
      id: 'p-pe',
      group: 'school',
      sport: 'pe',
      name: L('Physical Education', 'التربية الرياضية'),
      short: L('PE lesson', 'حصة الرياضة'),
      summary: L('Two lessons a week for every Grade 12 student.', 'حصتان في الأسبوع لكلّ طلبة الصف الثاني عشر.'),
      about: L(
        'This term: fitness testing, then a volleyball unit and a short orienteering block. Your PE grade counts towards your term report.',
        'في هذا الفصل: اختبارات اللياقة، ثم وحدة الكرة الطائرة ووحدة قصيرة في التوجّه بالخريطة. علامة التربية الرياضية تدخل في تقرير الفصل.',
      ),
      includes: [L('Warm-up and movement skills', 'الإحماء ومهارات الحركة'), L('A sport unit that changes every six weeks', 'وحدة رياضية تتغيّر كلّ ستة أسابيع'), L('A fitness test once a term', 'اختبار لياقة مرة كلّ فصل')],
      bring: [BRING.peKit, BRING.trainers, BRING.water],
      coachId: 'c-tariq',
      place: PLACE.hall,
      slots: [{ at: at(0, fresh ? '11:20' : '10:15'), durationMin: 45 }, { at: at(sd(3), '09:10'), durationMin: 45 }],
      compulsory: true,
      status: 'member',
    },
    {
      id: 'p-football',
      group: 'school',
      sport: 'football',
      name: L('School Football Team · U18', 'فريق المدرسة لكرة القدم · تحت 18'),
      short: L('Football training', 'تدريب كرة القدم'),
      summary: L('Plays in the Capital Schools League. Two training sessions a week and a match most weeks.', 'يشارك في دوري مدارس العاصمة. تدريبان في الأسبوع ومباراة في أغلب الأسابيع.'),
      about: L(
        'The first team of the school. Training is after the last lesson; matches are played in the afternoon, at home or at the other school. Players follow a weekly conditioning plan set by the coach.',
        'الفريق الأول للمدرسة. يبدأ التدريب بعد الحصة الأخيرة، وتُلعب المباريات بعد الظهر على ملعبنا أو في المدرسة المستضيفة. يتّبع اللاعبون خطة لياقة أسبوعية يضعها المدرّب.',
      ),
      includes: [L('Two 90-minute sessions a week', 'تدريبان في الأسبوع مدة كلّ منهما 90 دقيقة'), L('League matches against seven schools', 'مباريات الدوري مع سبع مدارس'), L('A personal training plan from the coach', 'خطة تدريب شخصية من المدرّب')],
      bring: [BRING.boots, BRING.shin, BRING.kit, BRING.water],
      coachId: 'c-tariq',
      place: PLACE.pitch,
      slots: [{ at: at(0, '15:30'), durationMin: 90 }, { at: at(sd(2), '15:30'), durationMin: 90 }],
      tryouts: [at(sd(2), '15:30'), at(sd(4), '15:30'), at(sd(6), '15:30')],
      level: L('Open try-outs · boys U18', 'تجارب أداء مفتوحة · بنين تحت 18'),
      status: fresh ? 'none' : 'member',
      joinedAt: fresh ? undefined : at(nearSchool(-96, now), '15:30'),
    },
    {
      id: 'p-basketball',
      group: 'school',
      sport: 'basketball',
      name: L('School Basketball Team', 'فريق المدرسة لكرة السلة'),
      short: L('Basketball training', 'تدريب كرة السلة'),
      summary: L('Training twice a week in the sports hall; friendly games every other week.', 'تدريبان في الأسبوع في الصالة الرياضية، ومباريات ودّية كلّ أسبوعين.'),
      about: L(
        'A squad of twelve. The coach is looking for two more players this term — height helps, effort matters more.',
        'يضمّ الفريق اثني عشر لاعباً. يبحث المدرّب عن لاعبَين إضافيَّين هذا الفصل؛ الطول يساعد، لكنّ الاجتهاد أهمّ.',
      ),
      includes: [L('Ball handling and shooting drills', 'تمارين التحكّم بالكرة والتصويب'), L('Half-court and full-court games', 'مباريات على نصف الملعب وكامله'), L('Friendly games with nearby schools', 'مباريات ودّية مع مدارس مجاورة')],
      bring: [BRING.peKit, BRING.trainers, BRING.water],
      coachId: 'c-yazan',
      place: PLACE.hall,
      slots: [{ at: at(sd(1), '15:30'), durationMin: 75 }, { at: at(sd(3), '15:30'), durationMin: 75 }],
      tryouts: [at(sd(1), '15:30'), at(sd(3), '15:30'), at(sd(6), '15:30')],
      level: L('Open try-outs · all levels', 'تجارب أداء مفتوحة · كلّ المستويات'),
      status: 'none',
    },
    {
      id: 'p-swimming',
      group: 'school',
      sport: 'swimming',
      name: L('School Swimming Squad', 'فريق المدرسة للسباحة'),
      short: L('Swim squad', 'تدريب السباحة'),
      summary: L('Early-morning lane training before the first lesson.', 'تدريب صباحي في المسبح قبل الحصة الأولى.'),
      about: L(
        'For confident swimmers who want to race. The squad enters the inter-school gala in the spring.',
        'للسبّاحين المتمكّنين الراغبين في المنافسة. يشارك الفريق في بطولة المدارس للسباحة في الربيع.',
      ),
      includes: [L('Technique sets for all four strokes', 'تمارين التقنية للسباحات الأربع'), L('Starts, turns and relay changeovers', 'البدايات والدوران وتبديل التتابع'), L('Timed 50 m and 100 m swims', 'سباقات مؤقّتة 50 م و100 م')],
      bring: [BRING.swim, BRING.goggles, BRING.towel],
      coachId: 'c-hala',
      place: PLACE.pool,
      slots: [{ at: at(sd(1), '06:45'), durationMin: 60 }, { at: at(sd(3), '06:45'), durationMin: 60 }],
      tryouts: [at(sd(1), '06:45'), at(sd(3), '06:45')],
      level: L('Must swim 100 m without stopping', 'يُشترط سباحة 100 م دون توقّف'),
      status: 'none',
    },
    {
      id: 'p-athletics',
      group: 'school',
      sport: 'athletics',
      name: L('Athletics Team', 'فريق ألعاب القوى'),
      short: L('Athletics training', 'تدريب ألعاب القوى'),
      summary: L('Sprints, middle distance and jumps on the school track.', 'العدو والمسافات المتوسطة والوثب على مضمار المدرسة.'),
      about: L(
        'One session a week now, two from the spring. Good for footballers who want to get faster.',
        'تدريب واحد في الأسبوع حالياً، وتدريبان ابتداءً من الربيع. مفيد للاعبي كرة القدم الراغبين في زيادة سرعتهم.',
      ),
      includes: [L('Sprint mechanics and starts', 'تقنية العدو والانطلاق'), L('Interval running', 'الجري المتقطّع'), L('Long jump and triple jump', 'الوثب الطويل والوثب الثلاثي')],
      bring: [BRING.peKit, BRING.spikes, BRING.water],
      coachId: 'c-nour',
      place: PLACE.track,
      slots: [{ at: at(sd(4), '15:30'), durationMin: 75 }],
      tryouts: [at(sd(4), '15:30'), at(sd(9), '15:30')],
      level: L('Open try-outs · all levels', 'تجارب أداء مفتوحة · كلّ المستويات'),
      status: 'none',
    },
    {
      id: 'p-academy',
      group: 'extra',
      sport: 'football',
      name: L('Football Academy', 'أكاديمية كرة القدم'),
      short: L('Academy session', 'تدريب الأكاديمية'),
      summary: L('Small-group technical coaching in the evening, on the school pitches.', 'تدريب مهاري في مجموعات صغيرة مساءً على ملاعب المدرسة.'),
      about: L(
        'Run by Manara Sports Academy with licensed coaches. Groups of twelve by age; each player gets a written review at the end of the term.',
        'تديرها أكاديمية المنارة الرياضية بمدرّبين مرخَّصين. مجموعات من اثني عشر لاعباً حسب العمر، ويحصل كلّ لاعب على تقييم مكتوب في نهاية الفصل.',
      ),
      includes: [L('First touch, passing and finishing', 'اللمسة الأولى والتمرير والإنهاء'), L('Position-specific work', 'تدريب خاص بمركز اللعب'), L('A written player review each term', 'تقييم مكتوب للاعب كلّ فصل')],
      bring: [BRING.boots, BRING.shin, BRING.kit, BRING.water],
      coachId: 'c-karim',
      place: PLACE.pitch2,
      slots: [{ at: at(cd(1), '16:30'), durationMin: 90 }, { at: at(cd(4), '16:30'), durationMin: 90 }],
      provider: L('Manara Sports Academy', 'أكاديمية المنارة الرياضية'),
      fee: 60,
      seatsTotal: 24,
      seatsLeft: 4,
      level: L('U18 group · intermediate and above', 'مجموعة تحت 18 · متوسط فما فوق'),
      status: fresh ? 'none' : 'member',
      joinedAt: fresh ? undefined : at(-60, '17:45'),
    },
    {
      id: 'p-swimclub',
      group: 'extra',
      sport: 'swimming',
      name: L('Evening Swim Club', 'نادي السباحة المسائي'),
      short: L('Swim club', 'نادي السباحة'),
      summary: L('Fitness swimming and stroke correction, no racing required.', 'سباحة للّياقة وتصحيح للتقنية، دون اشتراط المشاركة في السباقات.'),
      about: L(
        'A relaxed club for students who want to swim regularly. Lifeguards on duty; the pool is heated in winter.',
        'نادٍ هادئ للطلبة الراغبين في السباحة بانتظام. يوجد منقذون في المسبح، والمياه مدفّأة شتاءً.',
      ),
      includes: [L('45 minutes of coached lane swimming', '45 دقيقة سباحة بإشراف مدرّبة'), L('Stroke correction in small groups', 'تصحيح التقنية في مجموعات صغيرة'), L('A distance badge at the end of term', 'شارة المسافة في نهاية الفصل')],
      bring: [BRING.swim, BRING.goggles, BRING.towel],
      coachId: 'c-hala',
      place: PLACE.pool,
      slots: [{ at: at(cd(2), '17:00'), durationMin: 60 }, { at: at(cd(5), '17:00'), durationMin: 60 }],
      provider: L('School aquatics centre', 'مركز الألعاب المائية في المدرسة'),
      fee: 45,
      seatsTotal: 20,
      seatsLeft: 8,
      level: L('All levels', 'كلّ المستويات'),
      status: 'none',
    },
    {
      id: 'p-tennis',
      group: 'extra',
      sport: 'tennis',
      name: L('Tennis Club', 'نادي التنس'),
      short: L('Tennis club', 'نادي التنس'),
      summary: L('Coached sessions on the two school courts.', 'حصص تدريبية على ملعبَي المدرسة.'),
      about: L(
        'Four players per court. Rackets and balls are provided for beginners during the first term.',
        'أربعة لاعبين في كلّ ملعب. يوفّر النادي المضارب والكرات للمبتدئين في الفصل الأول.',
      ),
      includes: [L('Forehand, backhand and serve', 'الضربة الأمامية والخلفية والإرسال'), L('Doubles play and scoring', 'اللعب الزوجي واحتساب النقاط'), L('A club ladder for match practice', 'سلّم ترتيب داخلي للتدرّب على المباريات')],
      bring: [BRING.peKit, BRING.trainers, BRING.racket, BRING.water],
      coachId: 'c-lina',
      place: PLACE.courts,
      slots: [{ at: at(cd(3), '16:00'), durationMin: 60 }],
      provider: L('Baseline Tennis School', 'مدرسة بيسلاين للتنس'),
      fee: 55,
      seatsTotal: 12,
      seatsLeft: 3,
      level: L('Beginners and improvers', 'المبتدئون والمستوى المتوسط'),
      status: 'none',
    },
    {
      id: 'p-karate',
      group: 'extra',
      sport: 'karate',
      name: L('Karate Club', 'نادي الكاراتيه'),
      short: L('Karate club', 'نادي الكاراتيه'),
      summary: L('Traditional karate with belt gradings twice a year.', 'كاراتيه تقليدي مع اختبارات أحزمة مرتين في السنة.'),
      about: L(
        'Discipline, balance and self-control. New members start at white belt whatever their age.',
        'انضباط وتوازن وتحكّم بالنفس. يبدأ الأعضاء الجدد بالحزام الأبيض مهما كان عمرهم.',
      ),
      includes: [L('Basics, forms and partner work', 'الأساسيات والكاتا والتدريب الثنائي'), L('Flexibility and core strength', 'المرونة وتقوية عضلات الجذع'), L('Belt grading in January and June', 'اختبار الأحزمة في كانون الثاني وحزيران')],
      bring: [BRING.gi, BRING.water],
      coachId: 'c-majed',
      place: PLACE.dojo,
      slots: [{ at: at(cd(1), '16:00'), durationMin: 75 }, { at: at(cd(4), '16:00'), durationMin: 75 }],
      provider: L('Seven Hills Karate Club', 'نادي التلال السبعة للكاراتيه'),
      fee: 40,
      seatsTotal: 24,
      seatsLeft: 10,
      level: L('All belts', 'كلّ الأحزمة'),
      status: 'none',
    },
    {
      id: 'p-fitness',
      group: 'extra',
      sport: 'fitness',
      name: L('Strength & Conditioning Club', 'نادي القوة واللياقة'),
      short: L('Fitness club', 'نادي اللياقة'),
      summary: L('Supervised gym sessions with a programme written for your sport.', 'حصص في قاعة اللياقة بإشراف مدرّبة وبرنامج يناسب رياضتك.'),
      about: L(
        'Learn to lift safely before you lift heavy. Every member starts with a movement check and gets a plan that grows week by week.',
        'تعلّم الرفع الصحيح قبل زيادة الأوزان. يبدأ كلّ عضو بفحص للحركة ثم يحصل على خطة تتدرّج أسبوعاً بعد أسبوع.',
      ),
      includes: [L('A movement check in week one', 'فحص للحركة في الأسبوع الأول'), L('Technique for squat, hinge, push and pull', 'تقنية القرفصاء والانحناء والدفع والسحب'), L('A plan that follows your season', 'خطة تتماشى مع موسمك الرياضي')],
      bring: [BRING.peKit, BRING.trainers, BRING.towel, BRING.water],
      coachId: 'c-nour',
      place: PLACE.gym,
      slots: [{ at: at(sd(2), '16:15'), durationMin: 60 }, { at: at(sd(4), '16:15'), durationMin: 60 }],
      provider: L('School PE department', 'قسم التربية الرياضية في المدرسة'),
      fee: 35,
      seatsTotal: 16,
      seatsLeft: 5,
      level: L('Grades 10–12', 'الصفوف 10–12'),
      status: 'none',
    },
  ];
}

const FOCUS: Record<string, LText[]> = {
  'p-pe': [L('Fitness test practice: beep test', 'تدرّب على اختبار اللياقة: الجري المكّوكي'), L('Volleyball: serve and receive', 'الكرة الطائرة: الإرسال والاستقبال')],
  'p-football': [L('Pressing in midfield, then small-sided games', 'الضغط في وسط الملعب ثم مباريات مصغّرة'), L('Set pieces and match shape', 'الكرات الثابتة وشكل الفريق في المباراة')],
  'p-academy': [L('First touch under pressure', 'اللمسة الأولى تحت الضغط'), L('Crossing and finishing', 'العرضيات والإنهاء')],
};

/** The weekly sessions of one programme, as they appear in "My week". */
export function sessionsFor(program: Program): Session[] {
  return program.slots.map((slot, i) => ({
    id: `s-${program.id}-${i}`,
    programId: program.id,
    kind: program.sport === 'pe' ? 'pe' : program.group === 'extra' ? 'academy' : 'training',
    title: program.sport === 'pe' ? program.short : program.group === 'extra' ? program.name : program.short,
    short: program.short,
    at: slot.at,
    durationMin: slot.durationMin,
    place: program.place,
    coachId: program.coachId,
    bring: program.bring,
    focus: FOCUS[program.id]?.[i],
  }));
}

/* ───────────── Matches ───────────── */

const LEAGUE = L('Capital Schools League', 'دوري مدارس العاصمة');
const OPP = {
  rawda: L('Al Rawda School', 'مدرسة الروضة'),
  nahda: L('Al Nahda School', 'مدرسة النهضة'),
  cedar: L('Cedar Hill School', 'مدرسة تلّ الأرز'),
  olive: L('Olive Grove School', 'مدرسة بستان الزيتون'),
  seven: L('Seven Hills Academy', 'أكاديمية التلال السبعة'),
};

function fixtures(scenario: ScenarioId, now: Date): Fixture[] {
  const m = matchOffset(now);
  /** A league round: `weeks` weeks after (or before) the next match day. */
  const at = (weeks: number, t: string) => relIso({ d: m + weeks * 7, t }, now);
  const squad = scenario !== 'new';
  const round = (n: number) => L(`${LEAGUE.en} · Round ${n}`, `${LEAGUE.ar} · الجولة ${n}`);
  const away = (school: LText) => L(`${school.en} pitch`, `ملعب ${school.ar}`);
  const matchBring = [BRING.matchKit, BRING.boots, BRING.shin, BRING.water];
  const mine = <T,>(value: T): T | undefined => (squad ? value : undefined);
  return [
    {
      id: 'f-6',
      programId: 'p-football',
      opponent: OPP.rawda,
      competition: round(6),
      home: true,
      at: at(0, '16:00'),
      place: PLACE.pitch,
      meetBeforeMin: 45,
      bring: matchBring,
      note: L('Changing room B. Parents are welcome in the stand.', 'غرفة تبديل الملابس «ب». نرحّب بأولياء الأمور في المدرّج.'),
    },
    {
      id: 'f-7',
      programId: 'p-football',
      opponent: OPP.cedar,
      competition: round(7),
      home: false,
      at: at(1, '15:30'),
      place: away(OPP.cedar),
      meetBeforeMin: 75,
      bring: [...matchBring, L('Signed travel slip', 'ورقة موافقة التنقّل موقّعة')],
      note: L('The team bus leaves from Gate 2. Back at school by 6:15 pm.', 'تنطلق حافلة الفريق من البوابة 2، والعودة إلى المدرسة قبل 6:15 مساءً.'),
    },
    {
      id: 'f-5',
      programId: 'p-football',
      opponent: OPP.olive,
      competition: round(5),
      home: true,
      at: at(-1, '16:00'),
      place: PLACE.pitch,
      meetBeforeMin: 45,
      bring: matchBring,
      result: { us: 3, them: 1 },
      scorers: L("Goals: 14', 52', 77'", 'الأهداف: د14، د52، د77'),
      coachComment: L('Our best pressing of the season. The second goal came straight from the training ground.', 'أفضل ضغط قدّمناه هذا الموسم. جاء الهدف الثاني تماماً كما تدرّبنا عليه.'),
      mine: mine({ minutes: 90, goals: 1, assists: 1 }),
    },
    {
      id: 'f-4',
      programId: 'p-football',
      opponent: OPP.seven,
      competition: round(4),
      home: false,
      at: at(-2, '15:30'),
      place: away(OPP.seven),
      meetBeforeMin: 75,
      bring: matchBring,
      result: { us: 2, them: 2 },
      scorers: L("Goals: 31', 68'", 'الأهداف: د31، د68'),
      coachComment: L('A fair point away from home. We switched off at two corners — that is this week’s homework.', 'نقطة عادلة خارج ملعبنا. فقدنا التركيز في ركنيّتين، وهذا ما سنعمل عليه هذا الأسبوع.'),
      mine: mine({ minutes: 78, goals: 0, assists: 1 }),
    },
    {
      id: 'f-3',
      programId: 'p-football',
      opponent: OPP.nahda,
      competition: round(3),
      home: true,
      at: at(-3, '16:00'),
      place: PLACE.pitch,
      meetBeforeMin: 45,
      bring: matchBring,
      result: { us: 2, them: 0 },
      scorers: L("Goals: 23', 80'", 'الأهداف: د23، د80'),
      coachComment: L('Patient and tidy. A clean sheet built on good distances between the lines.', 'أداء صبور ومنظّم. حافظنا على نظافة الشباك بفضل تقارب الخطوط.'),
      mine: mine({ minutes: 90, goals: 1, assists: 0 }),
    },
    {
      id: 'f-2',
      programId: 'p-football',
      opponent: OPP.cedar,
      competition: round(2),
      home: true,
      at: at(-4, '16:00'),
      place: PLACE.pitch,
      meetBeforeMin: 45,
      bring: matchBring,
      result: { us: 1, them: 2 },
      scorers: L("Goal: 59'", 'الهدف: د59'),
      coachComment: L('We started slowly and chased the game. Fitness in the last twenty minutes was better than theirs.', 'بدأنا ببطء ثم طاردنا النتيجة. لياقتنا في الدقائق العشرين الأخيرة كانت أفضل من لياقتهم.'),
      mine: mine({ minutes: 65, goals: 0, assists: 0 }),
    },
    {
      id: 'f-1',
      programId: 'p-football',
      opponent: OPP.rawda,
      competition: round(1),
      home: false,
      at: at(-5, '15:30'),
      place: away(OPP.rawda),
      meetBeforeMin: 75,
      bring: matchBring,
      result: { us: 4, them: 1 },
      scorers: L("Goals: 9', 37', 61', 85'", 'الأهداف: د9، د37، د61، د85'),
      coachComment: L('A strong start to the league. Quick switches of play caused them problems all afternoon.', 'بداية قوية في الدوري. تغيير جهة اللعب بسرعة أربك المنافس طوال المباراة.'),
      mine: mine({ minutes: 90, goals: 2, assists: 1 }),
    },
  ];
}

/* ───────────── Training plan ───────────── */

let exSeq = 0;
const ex = (name: LText, sets: number, amount: number, unit: DoseUnit, cue?: LText, done = false): Exercise => ({ id: `ex-${++exSeq}`, name, sets, amount, unit, cue, done });

const X = {
  warmup: L('Dynamic warm-up', 'إحماء حركي'),
  squat: L('Goblet squats', 'قرفصاء مع ثقل أمامي'),
  lunge: L('Walking lunges', 'الطعن مع المشي'),
  bridge: L('Glute bridges', 'جسر الورك'),
  calf: L('Calf raises', 'رفع الكعبين'),
  plank: L('Plank', 'تمرين البلانك'),
  sprint30: L('30 m sprints', 'عدو 30 م'),
  ladder: L('Ladder footwork', 'تمارين سلّم الرشاقة'),
  shuttle: L('5–10–5 shuttle', 'الجري المكّوكي 5–10–5'),
  cooldown: L('Cool-down stretch', 'إطالات التهدئة'),
  band: L('Band side-steps', 'خطوات جانبية بالشريط المطاطي'),
  deadbug: L('Dead bugs', 'تمرين الخنفساء'),
  sideplank: L('Side plank, each side', 'بلانك جانبي لكلّ جهة'),
  hams: L('Hamstring sweeps', 'إطالة حركية لعضلات الفخذ الخلفية'),
  poststretch: L('After-training stretch', 'إطالات بعد التدريب'),
  easyrun: L('Easy run', 'جري خفيف'),
  strides: L('80 m strides', 'جري انسيابي 80 م'),
  hips: L('Hip mobility flow', 'تمارين مرونة الورك'),
  pushup: L('Push-ups', 'تمرين الضغط'),
  row: L('Inverted rows', 'السحب المقلوب'),
  taps: L('Shoulder taps', 'لمس الكتفين من وضع الضغط'),
  hollow: L('Hollow hold', 'ثبات القارب'),
  backext: L('Back extensions', 'تمديد الظهر'),
  walk: L('Brisk walk', 'مشي سريع'),
  jog: L('Jog and walk', 'جري ومشي بالتناوب'),
  bodysquat: L('Bodyweight squats', 'قرفصاء بوزن الجسم'),
  ballwork: L('Ball mastery', 'التحكّم بالكرة'),
  wallpass: L('Wall passes, both feet', 'تمرير على الجدار بالقدمين'),
};

const CUE = {
  knees: L('Knees follow your toes; chest up.', 'الركبتان باتجاه أصابع القدمين والصدر مرفوع.'),
  slow: L('Three seconds down, one second up.', 'ثلاث ثوانٍ نزولاً وثانية صعوداً.'),
  full: L('Full recovery: walk back before the next one.', 'استرح تماماً: عُد مشياً قبل التكرار التالي.'),
  light: L('Light and quick — stay on the balls of your feet.', 'خفّة وسرعة، وابقَ على مقدّمة القدمين.'),
  breathe: L('You should be able to talk while you run.', 'ينبغي أن تستطيع الكلام وأنت تجري.'),
  hold: L('Hold each stretch for 30 seconds, no bouncing.', 'اثبت 30 ثانية في كلّ إطالة دون ارتداد.'),
  line: L('Keep a straight line from head to heels.', 'حافظ على خط مستقيم من الرأس إلى الكعبين.'),
  back: L('Lower back stays on the floor.', 'أبقِ أسفل الظهر ملامساً للأرض.'),
  relaxed: L('About 80% effort, relaxed shoulders.', 'بجهد 80% تقريباً وكتفين مرتخيتين.'),
};

type DayTemplate = Omit<PlanDay, 'day'>;

/** What the coach planned for each day, counted from today (0). Past days carry what was ticked. */
function dayTemplate(offset: number): DayTemplate {
  switch (offset) {
    case -3:
      return {
        kind: 'work',
        title: L('Recovery run', 'جري استشفائي'),
        durationMin: 25,
        exercises: [ex(X.easyrun, 1, 15, 'min', CUE.breathe, true), ex(X.hips, 1, 6, 'min', undefined, true), ex(X.cooldown, 1, 5, 'min', CUE.hold, true)],
        feel: 'easy',
      };
    case -2:
      return {
        kind: 'work',
        title: L('Lower-body strength', 'قوة الجزء السفلي'),
        durationMin: 40,
        exercises: [ex(X.squat, 3, 12, 'reps', CUE.knees, true), ex(X.lunge, 3, 10, 'reps', CUE.knees, true), ex(X.bridge, 3, 15, 'reps', CUE.slow, true), ex(X.calf, 3, 15, 'reps', CUE.slow, true), ex(X.plank, 3, 40, 'sec', CUE.line, true)],
        feel: 'right',
      };
    case -1:
      return {
        kind: 'work',
        title: L('Speed and agility', 'السرعة والرشاقة'),
        durationMin: 35,
        exercises: [ex(X.warmup, 1, 8, 'min', undefined, true), ex(X.sprint30, 6, 30, 'm', CUE.full, true), ex(X.ladder, 4, 45, 'sec', CUE.light, true), ex(X.shuttle, 6, 20, 'm', CUE.full, true), ex(X.cooldown, 1, 8, 'min', CUE.hold)],
      };
    case 0:
      return {
        kind: 'work',
        title: L('Activation before training', 'تنشيط قبل التدريب'),
        durationMin: 25,
        note: L('Team training day: keep this short and sharp.', 'يوم تدريب الفريق: اجعل هذه التمارين قصيرة ومركّزة.'),
        exercises: [ex(X.band, 2, 12, 'reps', CUE.knees, true), ex(X.deadbug, 3, 10, 'reps', CUE.back, true), ex(X.sideplank, 3, 30, 'sec', CUE.line), ex(X.hams, 2, 10, 'reps'), ex(X.poststretch, 1, 10, 'min', CUE.hold)],
      };
    case 1:
      return {
        kind: 'work',
        title: L('Easy endurance', 'تحمّل خفيف'),
        durationMin: 35,
        exercises: [ex(X.easyrun, 1, 20, 'min', CUE.breathe), ex(X.strides, 4, 80, 'm', CUE.relaxed), ex(X.hips, 1, 6, 'min')],
      };
    case 2:
      return {
        kind: 'work',
        title: L('Upper body and core', 'الجزء العلوي وعضلات الجذع'),
        durationMin: 30,
        exercises: [ex(X.pushup, 3, 12, 'reps', CUE.line), ex(X.row, 3, 10, 'reps', CUE.slow), ex(X.taps, 3, 20, 'reps', CUE.line), ex(X.hollow, 3, 30, 'sec', CUE.back), ex(X.backext, 3, 12, 'reps', CUE.slow)],
      };
    default:
      return {
        kind: 'work',
        title: L('Mobility and core', 'المرونة وعضلات الجذع'),
        durationMin: 20,
        exercises: [ex(X.hips, 1, 6, 'min'), ex(X.plank, 3, 40, 'sec', CUE.line), ex(X.hollow, 3, 30, 'sec', CUE.back), ex(X.hams, 2, 10, 'reps')],
      };
  }
}

const REST_DAY: DayTemplate = {
  kind: 'rest',
  title: L('Rest day', 'يوم راحة'),
  durationMin: 0,
  note: L('No training today. Sleep eight hours, eat well and take a short walk if your legs feel heavy.', 'لا تدريب اليوم. نَم ثماني ساعات وتناول طعاماً جيداً، وتمشَّ قليلاً إن شعرت بثقل في ساقيك.'),
  exercises: [],
};

const MATCH_DAY: DayTemplate = {
  kind: 'match',
  title: L('Match day', 'يوم المباراة'),
  durationMin: 0,
  note: L('No extra work. Eat a proper lunch, drink water through the day and be at the changing room 45 minutes before kick-off.', 'لا تمارين إضافية. تناول غداءً جيداً واشرب الماء طوال اليوم، وكن في غرفة تبديل الملابس قبل صافرة البداية بـ45 دقيقة.'),
  exercises: [],
};

/** The plan week ends on match day, with a rest day before it; today sits somewhere in the middle. */
function fullPlan(now: Date): Plan {
  const m = matchOffset(now);
  const days: PlanDay[] = [];
  for (let offset = m - 6; offset <= m; offset++) {
    const template = offset === m ? MATCH_DAY : offset === m - 1 ? REST_DAY : dayTemplate(offset);
    days.push({ ...template, day: dayKey(resolveRel({ d: offset }, now)) });
  }
  return {
    id: 'plan-conditioning',
    programId: 'p-football',
    coachId: 'c-tariq',
    title: L('Mid-season conditioning', 'لياقة منتصف الموسم'),
    week: 3,
    weeks: 6,
    focus: L('Stay sharp and fresh for the match at the end of the week.', 'حافظ على جاهزيتك ونشاطك لمباراة نهاية الأسبوع.'),
    note: L(
      'Good work last week — your sprint times are coming down. This week the load is lighter on purpose: do not skip the cool-down stretches, and stop any sprint that feels tight. Tick the exercises as you go so I can see how the week went.',
      'عمل جيد في الأسبوع الماضي، وأزمنة العدو تتحسّن. خفّفتُ الحِمل هذا الأسبوع عن قصد: لا تتجاوز إطالات التهدئة، وأوقف أيّ عدو تشعر معه بشدّ عضلي. علّم التمارين أولاً بأول لأرى كيف سار أسبوعك.',
    ),
    noteAt: relIso({ d: m - 6, t: '07:40' }, now),
    days,
    history: [100, 88],
  };
}

/** The first week a coach assigns when the learner has just joined a paid programme. */
export function starterPlan(program: Program, now: Date): Plan {
  const day = (d: number) => dayKey(resolveRel({ d }, now));
  const football = program.sport === 'football';
  const rest = (d: number): PlanDay => ({
    day: day(d),
    kind: 'rest',
    title: L('Rest day', 'يوم راحة'),
    durationMin: 0,
    note: L('No training today. Sleep well and drink water.', 'لا تدريب اليوم. نَم جيداً واشرب الماء.'),
    exercises: [],
  });
  const days: PlanDay[] = [
    {
      day: day(0),
      kind: 'work',
      title: L('Getting started', 'البداية'),
      durationMin: 20,
      exercises: [ex(X.walk, 1, 10, 'min'), ex(X.bodysquat, 2, 10, 'reps', CUE.knees), ex(X.plank, 2, 20, 'sec', CUE.line), ex(X.cooldown, 1, 5, 'min', CUE.hold)],
    },
    rest(1),
    {
      day: day(2),
      kind: 'work',
      title: football ? L('Ball and feet', 'الكرة والقدمان') : L('Easy endurance', 'تحمّل خفيف'),
      durationMin: 25,
      exercises: football
        ? [ex(X.warmup, 1, 6, 'min'), ex(X.ballwork, 3, 2, 'min', CUE.light), ex(X.wallpass, 3, 20, 'reps'), ex(X.cooldown, 1, 5, 'min', CUE.hold)]
        : [ex(X.warmup, 1, 6, 'min'), ex(X.jog, 1, 12, 'min', CUE.breathe), ex(X.hips, 1, 5, 'min')],
    },
    rest(3),
    {
      day: day(4),
      kind: 'work',
      title: L('Strength basics', 'أساسيات القوة'),
      durationMin: 25,
      exercises: [ex(X.bodysquat, 3, 10, 'reps', CUE.knees), ex(X.pushup, 3, 6, 'reps', CUE.line), ex(X.bridge, 3, 12, 'reps', CUE.slow), ex(X.deadbug, 2, 8, 'reps', CUE.back)],
    },
    {
      day: day(5),
      kind: 'work',
      title: L('Easy endurance', 'تحمّل خفيف'),
      durationMin: 20,
      exercises: [ex(X.jog, 1, 15, 'min', CUE.breathe), ex(X.cooldown, 1, 5, 'min', CUE.hold)],
    },
    rest(6),
  ];
  return {
    id: `plan-${program.id}`,
    programId: program.id,
    coachId: program.coachId,
    title: L('Foundation plan', 'خطة التأسيس'),
    week: 1,
    weeks: 4,
    focus: L('Build the habit: four short sessions this week.', 'ابنِ العادة: أربع حصص قصيرة هذا الأسبوع.'),
    note: L(
      'Welcome to the group. This first week is light — I want to see how you move before we add load. Tick each exercise when you finish it, and tell me how the day felt.',
      'أهلاً بك في المجموعة. الأسبوع الأول خفيف، فأنا أريد أن أرى حركتك قبل زيادة الحِمل. علّم كلّ تمرين عند إنهائه وأخبرني كيف كان يومك.',
    ),
    noteAt: now.toISOString(),
    days,
    history: [],
  };
}

/* ───────────── Fitness record ───────────── */

function fitness(now: Date): FitnessTest[] {
  const at = (d: number) => relIso({ d: nearSchool(d, now), t: '10:15' }, now);
  return [
    { id: 'ft-1', label: L('Grade 11 · Term 2', 'الصف الحادي عشر · الفصل الثاني'), at: at(-300), values: { sprint: 7.9, beep: 8.2, pushups: 24, reach: 21 }, scores: { sprint: 62, beep: 60, pushups: 55, reach: 58 } },
    { id: 'ft-2', label: L('Grade 11 · Term 3', 'الصف الحادي عشر · الفصل الثالث'), at: at(-190), values: { sprint: 7.7, beep: 8.6, pushups: 28, reach: 22 }, scores: { sprint: 68, beep: 66, pushups: 63, reach: 60 } },
    { id: 'ft-3', label: L('Grade 12 · Term 1', 'الصف الثاني عشر · الفصل الأول'), at: at(-45), values: { sprint: 7.4, beep: 9.4, pushups: 33, reach: 22 }, scores: { sprint: 76, beep: 78, pushups: 72, reach: 60 } },
  ];
}

/* ───────────── Seed ───────────── */

export function seedSports(scenario: ScenarioId, now: Date): SportsState {
  const fresh = scenario === 'new';
  const catalogue = programs(scenario, now);
  const coachMap: Record<ID, Coach> = {};
  for (const c of coaches) coachMap[c.id] = c;
  const sessions = catalogue.filter((p) => p.status === 'member').flatMap(sessionsFor);
  return {
    coaches: coachMap,
    programs: catalogue,
    sessions,
    fixtures: fixtures(scenario, now),
    team: {
      programId: 'p-football',
      name: L('Al Manara U18', 'المنارة تحت 18'),
      position: L('Central midfielder', 'لاعب وسط'),
      shirt: 8,
      league: LEAGUE,
      rank: 2,
      teams: 8,
    },
    plan: fresh ? null : fullPlan(now),
    fitness: fresh ? [] : fitness(now),
    nextFitnessTest: relIso({ d: nearSchool(fresh ? 12 : 48, now), t: '10:15' }, now),
  };
}
