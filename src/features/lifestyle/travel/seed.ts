import type { LText, ScenarioId } from '@/data/types';
import { addDays, relIso } from '@/lib/time';
import type { TravelState, Trip } from './types';

const L = (en: string, ar: string): LText => ({ en, ar });
const item = (t: string, en: string, ar: string) => ({ t, text: L(en, ar) });
const bring = (list: [string, string][]) => list.map(([en, ar], i) => ({ id: `b${i + 1}`, text: L(en, ar) }));

/** A field day happens on a school day (Sunday–Thursday): move on from a weekend. */
function schoolDayOffset(now: Date, days: number): number {
  let d = days;
  while (addDays(now, d).getDay() >= 5) d += 1;
  return d;
}

/**
 * The school's trip programme for the term. Every date is relative to today.
 * A new learner sees the same programme with nothing booked and nothing behind him.
 */
export function seedTravel(scenario: ScenarioId, now: Date): TravelState {
  const fresh = scenario === 'new';
  const at = (d: number, t: string) => relIso({ d, t }, now);
  const sea = schoolDayOffset(now, 5);

  const deadSea: Trip = {
    id: 'trip-deadsea',
    title: L('Dead Sea science field day', 'يوم علمي ميداني في البحر الميت'),
    short: L('Dead Sea field day', 'يوم البحر الميت'),
    place: L('Dead Sea, eastern shore', 'البحر الميت، الشاطئ الشرقي'),
    summary: L(
      'A day of chemistry and earth science at the lowest point on Earth: measure salinity and density, sample the evaporation ponds and read the rock layers of the rift valley.',
      'يوم في الكيمياء وعلوم الأرض عند أخفض نقطة على سطح الأرض: نقيس الملوحة والكثافة، ونأخذ عيّنات من أحواض التبخير، ونقرأ طبقات صخور وادي الأردن.',
    ),
    art: 'sea',
    startsAt: at(sea, '07:30'),
    endsAt: at(sea, '16:30'),
    cost: 12,
    includes: [L('Return bus', 'الحافلة ذهاباً وإياباً'), L('Field lab kit', 'عُدّة المختبر الميداني'), L('Lunch', 'وجبة الغداء'), L('Site entry', 'رسوم الدخول')],
    seats: 40,
    taken: fresh ? 35 : 36,
    deadline: at(Math.min(2, sea - 1), '18:00'),
    meetingPoint: L('School main gate · Gate 1, at 7:15', 'البوابة الرئيسية للمدرسة · البوابة 1، الساعة 7:15'),
    teacherIds: ['t-chem', 't-bio', 't-phys'],
    leaderPhone: '+962 7 0000 0312',
    itinerary: [
      [
        item('07:15', 'Meet at Gate 1 — attendance and card scan', 'التجمّع عند البوابة 1 — تسجيل الحضور ومسح البطاقات'),
        item('07:30', 'Bus leaves school', 'انطلاق الحافلة من المدرسة'),
        item('09:00', 'Arrival and safety briefing', 'الوصول وتعليمات السلامة'),
        item('09:30', 'Station 1: salinity and density of the water', 'المحطة 1: ملوحة الماء وكثافته'),
        item('11:30', 'Station 2: sampling the evaporation ponds', 'المحطة 2: عيّنات من أحواض التبخير'),
        item('13:00', 'Lunch', 'الغداء'),
        item('14:00', 'Geology walk along the shore', 'جولة جيولوجية على الشاطئ'),
        item('15:00', 'Bus back to school', 'العودة بالحافلة إلى المدرسة'),
        item('16:30', 'Arrival at school — pick-up by parents or the afternoon bus', 'الوصول إلى المدرسة — يستلم الأهل الطلبة أو يعودون بالحافلة'),
      ],
    ],
    bring: bring([
      ['Student card', 'بطاقة الطالب'],
      ['Water bottle, 1.5 litres', 'قارورة ماء، لتر ونصف'],
      ['Hat and sunscreen', 'قبّعة وواقٍ من الشمس'],
      ['Closed shoes that can get wet', 'حذاء مغلق يتحمّل البلل'],
      ['Notebook and pen for the lab sheet', 'دفتر وقلم لورقة المختبر'],
      ['Towel and a change of clothes', 'منشفة وملابس بديلة'],
      ['Light snack', 'وجبة خفيفة'],
      ['Any medication you take', 'أيّ دواء تتناوله'],
    ]),
    state: fresh ? 'none' : 'confirmed',
    consentAt: fresh ? undefined : at(-6, '19:40'),
    paidAt: fresh ? undefined : at(-6, '19:42'),
    packed: fresh ? [] : ['b1', 'b2', 'b5'],
    passport: [],
  };

  const openDay: Trip = {
    id: 'trip-uni',
    title: L('University of Jordan open day', 'اليوم المفتوح في الجامعة الأردنية'),
    short: L('University open day', 'اليوم المفتوح في الجامعة'),
    place: L('University of Jordan, Amman', 'الجامعة الأردنية، عمّان'),
    summary: L(
      'See where the next step could be: tour two faculties of your choice, sit in a real lecture hall and ask the admissions team about requirements and scholarships.',
      'تعرّف إلى خطوتك القادمة: جولة في كلّيتين من اختيارك، وجلسة في قاعة محاضرات حقيقية، وأسئلتك لفريق القبول عن الشروط والمنح.',
    ),
    art: 'campus',
    startsAt: at(9, '08:45'),
    endsAt: at(9, '14:45'),
    cost: 0,
    includes: [L('Return bus', 'الحافلة ذهاباً وإياباً'), L('Guided faculty tours', 'جولات في الكلّيات مع مرشد'), L('Admissions information pack', 'ملف معلومات القبول')],
    seats: 60,
    taken: 41,
    deadline: at(6, '18:00'),
    meetingPoint: L('School main gate · Gate 1, at 8:30', 'البوابة الرئيسية للمدرسة · البوابة 1، الساعة 8:30'),
    teacherIds: ['t-math', 't-eng'],
    leaderPhone: '+962 7 0000 0314',
    itinerary: [
      [
        item('08:30', 'Meet at Gate 1', 'التجمّع عند البوابة 1'),
        item('08:45', 'Bus leaves school', 'انطلاق الحافلة من المدرسة'),
        item('09:30', 'Welcome in the main auditorium', 'الترحيب في المدرّج الرئيسي'),
        item('10:00', 'Faculty tours — choose two: engineering, science, medicine, IT', 'جولات الكلّيات — اختر اثنتين: الهندسة، العلوم، الطب، تكنولوجيا المعلومات'),
        item('12:00', 'Questions to the admissions team: requirements and scholarships', 'أسئلة لفريق القبول: الشروط والمنح'),
        item('13:00', 'Lunch at the student centre', 'الغداء في مركز الطلبة'),
        item('14:00', 'Bus back to school', 'العودة بالحافلة إلى المدرسة'),
      ],
    ],
    bring: bring([
      ['Student card', 'بطاقة الطالب'],
      ['Notebook and your list of questions', 'دفتر وقائمة أسئلتك'],
      ['Pocket money for lunch', 'مصروف للغداء'],
      ['Water bottle', 'قارورة ماء'],
    ]),
    state: 'none',
    packed: [],
    passport: [],
  };

  const petra: Trip = {
    id: 'trip-petra',
    title: L('Petra & Wadi Rum · 2 days', 'البترا ووادي رم · يومان'),
    short: L('Petra & Wadi Rum', 'البترا ووادي رم'),
    place: L('Petra and Wadi Rum, southern Jordan', 'البترا ووادي رم، جنوب الأردن'),
    summary: L(
      'Two days in the south: walk the Siq to the rock-cut city, then a night under the stars in a desert camp with an astronomy session and a morning among the sandstone canyons.',
      'يومان في الجنوب: نسير في السيق إلى المدينة المنحوتة في الصخر، ثم نبيت تحت النجوم في مخيّم صحراوي مع جلسة فلك وصباح بين أودية الحجر الرملي.',
    ),
    art: 'desert',
    startsAt: at(12, '06:00'),
    endsAt: at(13, '19:00'),
    cost: 85,
    includes: [
      L('Return bus', 'الحافلة ذهاباً وإياباً'),
      L('Entry tickets and a licensed guide', 'تذاكر الدخول ومرشد مرخَّص'),
      L('One night in the camp, shared tents', 'ليلة في المخيّم، خيام مشتركة'),
      L('Four meals', 'أربع وجبات'),
      L('Desert tour by 4×4', 'جولة صحراوية بسيارات الدفع الرباعي'),
    ],
    seats: 45,
    taken: 41,
    deadline: at(4, '18:00'),
    meetingPoint: L('School main gate · Gate 1, at 5:45', 'البوابة الرئيسية للمدرسة · البوابة 1، الساعة 5:45'),
    teacherIds: ['t-ar', 't-bio', 't-cs'],
    leaderPhone: '+962 7 0000 0316',
    itinerary: [
      [
        item('05:45', 'Meet at Gate 1', 'التجمّع عند البوابة 1'),
        item('06:00', 'Bus leaves school', 'انطلاق الحافلة من المدرسة'),
        item('09:30', 'Petra visitor centre, then the walk through the Siq', 'مركز زوّار البترا ثم السير في السيق'),
        item('10:30', 'The Treasury and the Street of Façades', 'الخزنة وشارع الواجهات'),
        item('13:00', 'Lunch', 'الغداء'),
        item('14:00', 'The Royal Tombs, or the climb to the Monastery', 'المقابر الملكية أو الصعود إلى الدير'),
        item('16:30', 'Bus to Wadi Rum', 'الحافلة إلى وادي رم'),
        item('18:30', 'Camp check-in, dinner and stargazing', 'الوصول إلى المخيّم، العشاء ورصد النجوم'),
      ],
      [
        item('06:00', 'Sunrise walk', 'مسير الشروق'),
        item('07:30', 'Breakfast', 'الإفطار'),
        item('09:00', '4×4 tour: rock bridge, canyons and inscriptions', 'جولة الدفع الرباعي: الجسر الصخري والأودية والنقوش'),
        item('12:30', 'Lunch at the camp', 'الغداء في المخيّم'),
        item('14:00', 'Bus back to Amman', 'العودة بالحافلة إلى عمّان'),
        item('19:00', 'Arrival at school — pick-up by parents', 'الوصول إلى المدرسة — يستلم الأهل الطلبة'),
      ],
    ],
    bring: bring([
      ['Student card', 'بطاقة الطالب'],
      ['Walking shoes', 'حذاء للمشي'],
      ['Warm jacket — desert nights are cold', 'سترة دافئة — ليل الصحراء بارد'],
      ['Hat and sunscreen', 'قبّعة وواقٍ من الشمس'],
      ['Water bottle, 2 litres', 'قارورة ماء، لتران'],
      ['Small backpack', 'حقيبة ظهر صغيرة'],
      ['Power bank', 'شاحن متنقّل'],
      ['Any medication you take', 'أيّ دواء تتناوله'],
    ]),
    state: 'none',
    packed: [],
    passport: [],
  };

  const istanbul: Trip = {
    id: 'trip-istanbul',
    title: L('Istanbul cultural trip', 'رحلة إسطنبول الثقافية'),
    short: L('Istanbul trip', 'رحلة إسطنبول'),
    place: L('Istanbul, Türkiye', 'إسطنبول، تركيا'),
    summary: L(
      'Five days between two continents: the historic peninsula, a paper-marbling workshop, a science museum and a day with students of a partner school.',
      'خمسة أيام بين قارّتين: شبه الجزيرة التاريخية، وورشة في فنّ الإبرو، ومتحف للعلوم، ويوم مع طلبة مدرسة شريكة.',
    ),
    art: 'city',
    startsAt: at(60, '05:30'),
    endsAt: at(64, '17:00'),
    international: true,
    cost: 620,
    includes: [
      L('Return flights', 'تذاكر الطيران ذهاباً وإياباً'),
      L('Four nights in a hotel, shared rooms', 'أربع ليالٍ في فندق، غرف مشتركة'),
      L('Breakfast and dinner', 'الإفطار والعشاء'),
      L('Transfers and entry tickets', 'التنقّلات وتذاكر الدخول'),
      L('Travel insurance', 'تأمين السفر'),
    ],
    seats: 30,
    taken: 18,
    deadline: at(21, '18:00'),
    meetingPoint: L('Amman airport · Departures hall, door 2, at 5:30', 'مطار عمّان · صالة المغادرين، الباب 2، الساعة 5:30'),
    teacherIds: ['t-eng', 't-ar', 't-math'],
    leaderPhone: '+962 7 0000 0318',
    itinerary: [
      [item('05:30', 'Meet at the airport with your parents', 'التجمّع في المطار بحضور الأهل'), item('08:10', 'Flight to Istanbul', 'الرحلة إلى إسطنبول'), item('13:00', 'Hotel check-in in the old city', 'الوصول إلى الفندق في المدينة القديمة'), item('16:00', 'Walking tour of the historic peninsula', 'جولة مشي في شبه الجزيرة التاريخية')],
      [item('09:00', 'Museums and the old quarter', 'المتاحف والحيّ القديم'), item('14:00', 'Workshop: the art of paper marbling', 'ورشة: فنّ الإبرو (الرسم على الماء)'), item('19:00', 'Dinner and evening reflection', 'العشاء وجلسة المساء')],
      [item('09:30', 'Boat between two continents', 'جولة بحرية بين قارّتين'), item('14:00', 'Science and technology museum', 'متحف العلوم والتكنولوجيا')],
      [item('09:00', 'A day at the partner school — joint project presentations', 'يوم في المدرسة الشريكة — عروض مشاريع مشتركة'), item('15:00', 'Free time in groups with a teacher', 'وقت حرّ في مجموعات برفقة معلّم')],
      [item('10:00', 'Check-out', 'مغادرة الفندق'), item('14:20', 'Flight to Amman', 'الرحلة إلى عمّان'), item('17:00', 'Arrivals hall — pick-up by parents', 'صالة القادمين — يستلم الأهل الطلبة')],
    ],
    bring: bring([
      ['Passport, valid for six months or more', 'جواز سفر صالح لستة أشهر أو أكثر'],
      ['Student card', 'بطاقة الطالب'],
      ['Warm layers and a rain jacket', 'ملابس دافئة وسترة للمطر'],
      ['Comfortable walking shoes', 'حذاء مريح للمشي'],
      ['Travel adapter', 'محوّل كهرباء للسفر'],
      ['Pocket money', 'مصروف شخصي'],
      ['Any medication you take, in its box', 'أيّ دواء تتناوله، في علبته'],
    ]),
    state: 'none',
    packed: [],
    passport: [],
  };

  // The parent portal recorded the signed consent form two days before this visit.
  const museum: Trip = {
    id: 'trip-museum',
    title: L('Jordan Museum visit', 'زيارة متحف الأردن'),
    short: L('Jordan Museum visit', 'زيارة متحف الأردن'),
    place: L('The Jordan Museum, Amman', 'متحف الأردن، عمّان'),
    summary: L('A morning with the oldest objects found in Jordan, from the first statues to the scrolls, with a worksheet for the Arabic and history classes.', 'صباح مع أقدم ما عُثر عليه في الأردن، من التماثيل الأولى إلى المخطوطات، مع ورقة عمل لحصّتَي العربية والتاريخ.'),
    art: 'museum',
    startsAt: at(-22, '09:00'),
    endsAt: at(-22, '13:00'),
    cost: 5,
    includes: [L('Return bus', 'الحافلة ذهاباً وإياباً'), L('Entry and a guided tour', 'الدخول وجولة مع مرشد')],
    seats: 50,
    taken: 48,
    deadline: at(-25, '18:00'),
    meetingPoint: L('School main gate · Gate 1, at 8:45', 'البوابة الرئيسية للمدرسة · البوابة 1، الساعة 8:45'),
    teacherIds: ['t-ar', 't-eng'],
    leaderPhone: '+962 7 0000 0316',
    itinerary: [
      [
        item('09:00', 'Bus leaves school', 'انطلاق الحافلة من المدرسة'),
        item('09:40', 'Guided tour of the main galleries', 'جولة مع مرشد في القاعات الرئيسية'),
        item('11:15', 'Worksheet in small groups', 'ورقة العمل في مجموعات صغيرة'),
        item('12:20', 'Bus back to school', 'العودة بالحافلة إلى المدرسة'),
      ],
    ],
    bring: bring([
      ['Student card', 'بطاقة الطالب'],
      ['Notebook and pen', 'دفتر وقلم'],
    ]),
    state: 'attended',
    consentAt: at(-24, '20:05'),
    paidAt: at(-24, '20:06'),
    packed: [],
    passport: [],
  };

  return { trips: fresh ? [deadSea, openDay, petra, istanbul] : [deadSea, openDay, petra, istanbul, museum] };
}
