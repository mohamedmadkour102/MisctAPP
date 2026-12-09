import type { LText, ScenarioId } from '@/data/types';
import { addDays, dayKey, relIso, resolveRel } from '@/lib/time';
import type { HabitLog, HealthState, MedicalDocument, Measurement, Screening, Vaccine, Visit } from './types';

/** A fictional school medical record: what a school nurse's file holds, nothing more. */

const L = (en: string, ar: string): LText => ({ en, ar });

/**
 * The school week is Sunday to Thursday: anything that happens at school is moved away from today
 * until it lands on a school day. Dates stay relative to today.
 */
function schoolDay(d: number, now: Date): number {
  let offset = d;
  const closed = (o: number) => [5, 6].includes(addDays(now, o).getDay());
  while (offset !== 0 && closed(offset)) offset += d > 0 ? 1 : -1;
  return offset;
}

const CLINIC = L('School clinic', 'عيادة المدرسة');
const HEALTH_CENTRE = L('Family health centre', 'المركز الصحي');

function vaccines(fresh: boolean, now: Date): Vaccine[] {
  const at = (d: number, t = '10:00') => relIso({ d, t }, now);
  const school = (d: number, t: string) => relIso({ d: schoolDay(d, now), t }, now);
  const done: Vaccine[] = [
    { id: 'v-hepb', name: L('Hepatitis B', 'التهاب الكبد ب'), protects: L('Hepatitis B', 'التهاب الكبد الفيروسي ب'), dose: L('3 doses · complete', '3 جرعات · مكتمل'), status: 'done', doneAt: at(-5950), place: HEALTH_CENTRE },
    { id: 'v-polio', name: L('Polio', 'شلل الأطفال'), protects: L('Poliomyelitis', 'شلل الأطفال'), dose: L('Primary doses and booster · complete', 'الجرعات الأساسية والمنشّطة · مكتمل'), status: 'done', doneAt: at(-4420), place: HEALTH_CENTRE },
    { id: 'v-dtp', name: L('Diphtheria, tetanus, whooping cough', 'الخانوق والكزاز والسعال الديكي'), protects: L('Diphtheria, tetanus and pertussis', 'الخانوق والكزاز والسعال الديكي'), dose: L('Childhood doses · complete', 'جرعات الطفولة · مكتمل'), status: 'done', doneAt: at(-4420), place: HEALTH_CENTRE },
    { id: 'v-mmr', name: L('Measles, mumps, rubella', 'الحصبة والنكاف والحصبة الألمانية'), protects: L('Measles, mumps and rubella', 'الحصبة والنكاف والحصبة الألمانية'), dose: L('2 doses · complete', 'جرعتان · مكتمل'), status: 'done', doneAt: at(-5480), place: HEALTH_CENTRE },
    { id: 'v-men', name: L('Meningococcal ACWY', 'المكوّرات السحائية ACWY'), protects: L('Meningococcal meningitis', 'التهاب السحايا'), dose: L('1 dose', 'جرعة واحدة'), status: 'done', doneAt: school(-410, '09:30'), place: fresh ? HEALTH_CENTRE : CLINIC },
  ];
  if (!fresh) done.push({ id: 'v-flu', name: L('Seasonal flu', 'الإنفلونزا الموسمية'), protects: L('This winter’s flu strains', 'سلالات إنفلونزا هذا الشتاء'), dose: L('Yearly dose', 'جرعة سنوية'), status: 'done', doneAt: school(-55, '09:50'), place: CLINIC });
  const booster: Vaccine = {
    id: 'v-td',
    name: L('Tetanus–diphtheria booster', 'الجرعة المنشّطة للكزاز والخانوق'),
    protects: L('Tetanus and diphtheria', 'الكزاز والخانوق'),
    dose: L('School-leaver booster · 1 dose', 'جرعة منشّطة قبل التخرّج · جرعة واحدة'),
    status: 'due',
    dueAt: school(fresh ? 20 : 5, '09:40'),
    place: CLINIC,
  };
  return [booster, ...done.reverse()];
}

function measurements(fresh: boolean, now: Date): Measurement[] {
  const at = (d: number) => relIso({ d: schoolDay(d, now), t: '09:20' }, now);
  if (fresh) return [{ id: 'm-enrol', label: L('Enrolment check', 'فحص التسجيل'), at: at(-6), heightCm: 176.5, weightKg: 67.5 }];
  return [
    { id: 'm-1', label: L('Grade 10 · Term 3', 'الصف العاشر · الفصل الثالث'), at: at(-560), heightCm: 170, weightKg: 59 },
    { id: 'm-2', label: L('Grade 11 · Term 1', 'الصف الحادي عشر · الفصل الأول'), at: at(-400), heightCm: 172.5, weightKg: 62 },
    { id: 'm-3', label: L('Grade 11 · Term 2', 'الصف الحادي عشر · الفصل الثاني'), at: at(-290), heightCm: 174, weightKg: 64 },
    { id: 'm-4', label: L('Grade 11 · Term 3', 'الصف الحادي عشر · الفصل الثالث'), at: at(-190), heightCm: 175, weightKg: 66 },
    { id: 'm-5', label: L('Grade 12 · Term 1', 'الصف الثاني عشر · الفصل الأول'), at: at(-45), heightCm: 176.5, weightKg: 67.5 },
  ];
}

function screenings(fresh: boolean, now: Date): Screening[] {
  const at = (d: number, t = '09:30') => relIso({ d: schoolDay(d, now), t }, now);
  if (fresh) {
    return [
      { id: 'sc-vision', kind: 'vision', nextDue: at(6, '09:00') },
      { id: 'sc-hearing', kind: 'hearing', nextDue: at(6, '09:00') },
      { id: 'sc-dental', kind: 'dental', nextDue: at(41, '10:30') },
    ];
  }
  return [
    { id: 'sc-vision', kind: 'vision', lastAt: at(-45), result: L('6/6 in both eyes', '6/6 في العينين'), note: L('No glasses needed.', 'لا حاجة إلى نظارة.'), nextDue: at(320) },
    { id: 'sc-dental', kind: 'dental', lastAt: at(-120, '10:30'), result: L('No cavities', 'لا تسوّس'), note: L('The school dentist suggests a routine check-up with your own dentist within six months.', 'ينصح طبيب أسنان المدرسة بفحص دوري عند طبيبك خلال ستة أشهر.'), nextDue: at(62, '10:30') },
    { id: 'sc-hearing', kind: 'hearing', lastAt: at(-400), result: L('Normal in both ears', 'طبيعي في الأذنين'), nextDue: at(330) },
  ];
}

function visits(now: Date): Visit[] {
  const at = (d: number, t: string) => relIso({ d: schoolDay(d, now), t }, now);
  return [
    {
      id: 'vis-4',
      at: at(-9, '10:40'),
      reason: L('Headache during the third lesson', 'صداع أثناء الحصة الثالثة'),
      done: L('Rested for 20 minutes and drank water. Temperature normal.', 'استراح 20 دقيقة وشرب الماء. درجة الحرارة طبيعية.'),
      outcome: 'class',
      durationMin: 25,
      parentNotified: true,
      parentHow: 'app',
      temperature: 36.8,
    },
    {
      id: 'vis-3',
      at: at(-33, '13:15'),
      reason: L('Wheezy after PE on a cold morning', 'صفير في الصدر بعد حصة الرياضة في صباح بارد'),
      done: L('Used his own reliever inhaler, two puffs. Breathing settled within ten minutes.', 'استعمل بخّاخه الموسِّع، بختين. عاد التنفّس طبيعياً خلال عشر دقائق.'),
      outcome: 'class',
      durationMin: 20,
      parentNotified: true,
      parentHow: 'call',
    },
    {
      id: 'vis-2',
      at: at(-70, '16:10'),
      reason: L('Grazed knee in football training', 'خدش في الركبة أثناء تدريب كرة القدم'),
      done: L('Cleaned and covered with a dressing.', 'نُظّف الجرح ووُضعت عليه ضمادة.'),
      outcome: 'class',
      durationMin: 10,
      parentNotified: true,
      parentHow: 'app',
    },
    {
      id: 'vis-1',
      at: at(-140, '09:20'),
      reason: L('Stomach ache since the morning', 'ألم في المعدة منذ الصباح'),
      done: L('Rested in the clinic. Collected by a parent at 11:30 and stayed home the next day.', 'استراح في العيادة. اصطحبه وليّ أمره الساعة 11:30 وبقي في البيت في اليوم التالي.'),
      outcome: 'home',
      durationMin: 130,
      parentNotified: true,
      parentHow: 'call',
      temperature: 37.4,
    },
  ];
}

function documents(now: Date): MedicalDocument[] {
  const at = (d: number, t = '08:15') => relIso({ d, t }, now);
  return [
    { id: 'doc-clearance', kind: 'report', title: L('Sports medical clearance', 'شهادة اللياقة الطبية للرياضة'), at: at(-62), from: 'doctor', file: { name: 'Sports_medical_clearance.pdf', sizeKb: 284, kind: 'pdf' }, status: 'reviewed', note: L('Fit for team sport. Asked for when joining the Football Academy.', 'لائق لممارسة الرياضات الجماعية. طُلبت عند التسجيل في أكاديمية كرة القدم.') },
    { id: 'doc-sick', kind: 'sickLeave', title: L('Sick-leave note · 2 days', 'تقرير إجازة مرضية · يومان'), at: at(-138), from: 'parent', file: { name: 'Sick_leave_note.pdf', sizeKb: 196, kind: 'pdf' }, status: 'reviewed', note: L('Covers the day of the clinic visit and the day after. Absence marked as excused.', 'يشمل يوم زيارة العيادة واليوم التالي. سُجّل الغياب بعذر.') },
    { id: 'doc-asthma', kind: 'report', title: L('Asthma care plan', 'خطة رعاية الربو'), at: at(-95, '11:00'), from: 'doctor', file: { name: 'Asthma_care_plan.pdf', sizeKb: 312, kind: 'pdf' }, status: 'reviewed', note: L('From your family doctor, renewed for this school year. PE staff have a copy.', 'من طبيب العائلة، جُدّدت لهذا العام الدراسي. لدى معلّمي الرياضة نسخة منها.') },
    { id: 'doc-card', kind: 'report', title: L('Vaccination card (copy)', 'بطاقة المطاعيم (نسخة)'), at: at(-410, '09:00'), from: 'parent', file: { name: 'Vaccination_card.jpg', sizeKb: 1480, kind: 'image' }, status: 'reviewed' },
  ];
}

function habitLog(now: Date): HabitLog[] {
  const day = (d: number) => dayKey(resolveRel({ d }, now));
  return [
    { day: day(-6), water: 8, sleep: 8, active: 65, breakfast: true },
    { day: day(-5), water: 6, sleep: 7, active: 45, breakfast: true },
    { day: day(-4), water: 8, sleep: 8, active: 60, breakfast: true },
    { day: day(-3), water: 8, sleep: 7, active: 75, breakfast: true },
    { day: day(-2), water: 8, sleep: 8, active: 90, breakfast: false },
    { day: day(-1), water: 8, sleep: 8, active: 60, breakfast: true },
    { day: day(0), water: 3, sleep: 8, active: 0, breakfast: true },
  ];
}

export function seedHealth(scenario: ScenarioId, now: Date): HealthState {
  const fresh = scenario === 'new';
  const at = (d: number, t: string) => relIso({ d, t }, now);
  const school = (d: number, t: string) => relIso({ d: schoolDay(d, now), t }, now);
  return {
    nurse: {
      name: L('Nurse Mariam Sabbagh', 'الممرّضة مريم صبّاغ'),
      role: L('School nurse', 'ممرّضة المدرسة'),
      room: L('School clinic · ground floor, Building A', 'عيادة المدرسة · الطابق الأرضي، المبنى أ'),
      days: L('Sunday to Thursday', 'من الأحد إلى الخميس'),
      open: '07:30',
      close: '15:00',
    },
    record: {
      bloodType: 'O+',
      allergies: [
        {
          id: 'al-peanuts',
          name: L('Peanuts', 'الفول السوداني'),
          severity: L('Moderate', 'متوسطة'),
          reaction: L('Itchy rash and swollen lips within minutes of eating peanuts.', 'طفح جلدي مع حكّة وتورّم في الشفتين خلال دقائق من تناول الفول السوداني.'),
          plan: L(
            'Avoid peanuts and food that may contain them. An antihistamine is kept at the school clinic, and the canteen marks peanut dishes on your menu.',
            'تجنّب الفول السوداني وما قد يحتويه من أطعمة. يُحفظ مضادّ للحساسية في عيادة المدرسة، ويضع المقصف علامة على الأطباق التي تحتوي الفول السوداني في قائمتك.',
          ),
        },
      ],
      conditions: [
        {
          id: 'co-asthma',
          name: L('Mild seasonal asthma', 'ربو موسمي خفيف'),
          note: L('Mostly in spring and on cold mornings. Well controlled; no limits on sport.', 'يظهر غالباً في الربيع وفي الصباح البارد. تحت السيطرة، ولا قيود على ممارسة الرياضة.'),
          plan: L('If you feel wheezy: stop, use your reliever inhaler and tell the teacher. The nurse checks on you before you go back.', 'إن شعرت بصفير في صدرك: توقّف واستعمل بخّاخك الموسِّع وأخبر المعلّم. تطمئنّ عليك الممرّضة قبل عودتك.'),
        },
      ],
      medication: [
        {
          id: 'me-inhaler',
          name: L('Reliever inhaler', 'بخّاخ موسِّع للقصبات'),
          dose: L('2 puffs when needed', 'بختان عند الحاجة'),
          when: L('When wheezy, or before sport on cold days', 'عند الشعور بالصفير، أو قبل الرياضة في الأيام الباردة'),
          kept: L('In your school bag. A spare is kept at the school clinic.', 'في حقيبتك المدرسية، وتوجد عبوة احتياطية في عيادة المدرسة.'),
        },
      ],
      contacts: [
        { id: 'ct-guardian', guardian: true },
        { id: 'ct-mother', name: L('Rima Mansour', 'ريما منصور'), relation: L('Mother', 'الأم'), phone: '+962 7 0000 0102' },
      ],
      contactsUpdatedAt: fresh ? school(-6, '09:20') : at(-40, '19:30'),
      doctor: { name: L('Dr. Samer Qubain', 'د. سامر قبعين'), clinic: L('Olive Tree Family Clinic', 'عيادة شجرة الزيتون لطبّ العائلة'), phone: '+962 6 000 0140' },
      history: fresh
        ? [{ id: 'h-open', text: L('Record opened from your enrolment file', 'فُتح السجلّ من ملفّ تسجيلك'), by: 'school', at: school(-6, '09:20') }]
        : [
            { id: 'h-contact', text: L('Emergency contacts updated', 'حُدّثت جهات الاتصال في حالات الطوارئ'), by: 'parent', at: at(-40, '19:30') },
            { id: 'h-check', text: L('Height, weight and vision recorded at the term check', 'سُجّل الطول والوزن وفحص النظر في فحص الفصل'), by: 'school', at: school(-45, '09:20') },
            { id: 'h-plan', text: L('Asthma care plan renewed for this school year', 'جُدّدت خطة رعاية الربو لهذا العام الدراسي'), by: 'school', at: school(-95, '11:00') },
          ],
    },
    changes: [],
    measurements: measurements(fresh, now),
    screenings: screenings(fresh, now),
    vaccines: vaccines(fresh, now),
    visits: fresh ? [] : visits(now),
    appointments: fresh ? [] : [{ id: 'ap-review', at: school(12, '09:10'), by: 'school', title: L('Term asthma check-in with the nurse', 'متابعة الربو الفصلية مع الممرّضة') }],
    documents: fresh ? [] : documents(now),
    habits: {
      title: L('Healthy habits · Term 1', 'العادات الصحية · الفصل الأول'),
      note: L(
        'Small things, every day. On training days drink two extra glasses of water, and aim for eight hours of sleep before a match. Log each habit when it happens — it takes one tap.',
        'أشياء صغيرة كلّ يوم. اشرب كوبين إضافيين من الماء في أيام التدريب، واحرص على نوم ثماني ساعات قبل يوم المباراة. سجّل كلّ عادة وقت حدوثها بلمسة واحدة.',
      ),
      noteAt: at(fresh ? -1 : -3, '08:00'),
      startedAt: at(fresh ? -1 : -34, '08:00'),
      targets: { water: 8, sleep: 8, active: 60 },
      log: fresh ? [] : habitLog(now),
    },
  };
}
