import type { LText, ScenarioId } from '@/data/types';
import { relIso } from '@/lib/time';
import type { Offer, PerksState } from './types';

const L = (en: string, ar: string): LText => ({ en, ar });

/**
 * The pilot's partner offers. Every partner is invented for the demo.
 * A new learner has the same card and offers, with nothing used or saved yet.
 */
export function seedPerks(scenario: ScenarioId, now: Date): PerksState {
  const fresh = scenario === 'new';
  const at = (d: number, t = '12:00') => relIso({ d, t }, now);
  const showCard = L('Show your student card and the one-time code before you pay.', 'أبرز بطاقة الطالب والرمز قبل الدفع.');
  const noCombine = L('Cannot be combined with other offers.', 'لا يُجمع مع عروض أخرى.');

  const offers: Offer[] = [
    {
      id: 'of-cinema',
      partner: L('Najma Cinemas', 'سينما نجمة'),
      category: 'cinema',
      title: L('2 tickets for the price of 1', 'تذكرتان بسعر تذكرة'),
      get: L('Bring a classmate: two standard tickets for the price of one, for any screening from Sunday to Wednesday.', 'ادعُ زميلاً: تذكرتان عاديتان بسعر واحدة لأيّ عرض من الأحد إلى الأربعاء.'),
      terms: [showCard, L('Standard seats only; not valid for premieres.', 'للمقاعد العادية فقط، ولا يشمل العروض الافتتاحية.'), L('Both tickets are for the same screening.', 'التذكرتان للعرض نفسه.')],
      branches: [L('Al Bustan Mall, level 3', 'مجمّع البستان، الطابق 3'), L('Al Waha Boulevard', 'جادّة الواحة')],
      validUntil: at(52),
      monthlyLimit: 2,
      addedAt: at(-40),
    },
    {
      id: 'of-tannour',
      partner: L('Tannour Al Hara', 'تنّور الحارة'),
      category: 'food',
      title: L('20% off the bill', 'خصم 20% على الفاتورة'),
      get: L('20% off the whole bill for you and up to three friends, any day after 1 PM.', 'خصم 20% على كامل الفاتورة لك ولثلاثة من أصدقائك، كلّ يوم بعد الساعة 1 ظهراً.'),
      terms: [showCard, L('One card per table.', 'بطاقة واحدة لكلّ طاولة.'), noCombine],
      branches: [L('Al Yasmeen Street', 'شارع الياسمين'), L('Al Rawda, facing the park', 'الروضة، مقابل الحديقة')],
      validUntil: at(75),
      monthlyLimit: 4,
      addedAt: at(-40),
    },
    {
      id: 'of-burger',
      partner: L('Lahza Burger', 'لحظة برجر'),
      category: 'food',
      title: L('Free drink with any meal', 'مشروب مجاني مع أيّ وجبة'),
      get: L('A free soft drink or fresh lemonade with any meal from the student menu.', 'مشروب غازي أو ليموناضة طازجة مجاناً مع أيّ وجبة من قائمة الطلبة.'),
      terms: [showCard, L('One drink per meal.', 'مشروب واحد لكلّ وجبة.')],
      branches: [L('Al Bustan Square', 'ساحة البستان')],
      validUntil: at(40),
      monthlyLimit: 4,
      addedAt: at(-2),
    },
    {
      id: 'of-books',
      partner: L('Hibr Bookshop', 'مكتبة حبر'),
      category: 'books',
      title: L('15% off books, 25% off exam guides', 'خصم 15% على الكتب و25% على كتب المراجعة'),
      get: L('15% off any book and 25% off revision guides and past-paper collections for Grade 12.', 'خصم 15% على أيّ كتاب و25% على كتب المراجعة ومجموعات الأسئلة السابقة للصف الثاني عشر.'),
      terms: [showCard, L('Not valid on school textbooks ordered through the school.', 'لا يشمل الكتب المدرسية المطلوبة عن طريق المدرسة.'), noCombine],
      branches: [L('Al Zaytoun Street', 'شارع الزيتون'), L('Downtown, the old bookshops lane', 'وسط البلد، زقاق المكتبات القديمة')],
      validUntil: at(110),
      monthlyLimit: 3,
      addedAt: at(-40),
    },
    {
      id: 'of-qirtas',
      partner: L('Qirtas Stationery', 'قرطاسية قِرطاس'),
      category: 'books',
      title: L('Buy 2 notebooks, get 1 free', 'اشترِ دفترين واحصل على الثالث مجاناً'),
      get: L('The third notebook is free, and lab coats and geometry sets are 10% off.', 'الدفتر الثالث مجاناً، وخصم 10% على معاطف المختبر وعلب الهندسة.'),
      terms: [showCard, L('The free notebook is the cheapest of the three.', 'الدفتر المجاني هو الأقلّ سعراً بين الثلاثة.')],
      branches: [L('Al Nakheel Roundabout', 'دوّار النخيل')],
      validUntil: at(60),
      monthlyLimit: 2,
      addedAt: at(-30),
    },
    {
      id: 'of-malaab',
      partner: L('Malaab Sports', 'ملعب سبورت'),
      category: 'sports',
      title: L('20% off boots and team kit', 'خصم 20% على الأحذية وأطقم الفرق'),
      get: L('20% off football boots, shin pads and team kit. Players of a school team get the name printed for free.', 'خصم 20% على أحذية كرة القدم وواقيات الساق وأطقم الفرق. ولاعبو فرق المدرسة يُطبع اسمهم مجاناً.'),
      terms: [showCard, L('Not valid on items already reduced.', 'لا يشمل السلع المخفَّضة.'), noCombine],
      branches: [L('Al Bustan Mall, ground level', 'مجمّع البستان، الطابق الأرضي')],
      validUntil: at(90),
      monthlyLimit: 1,
      addedAt: at(-30),
    },
    {
      id: 'of-climb',
      partner: L('Qimma Climbing Hall', 'صالة قمّة للتسلّق'),
      category: 'sports',
      title: L('First session free, then JD 4', 'الجلسة الأولى مجاناً ثم 4 دنانير'),
      get: L('Your first climbing session is free, with shoes and a safety briefing. After that every session costs JD 4 instead of JD 7.', 'جلسة التسلّق الأولى مجانية مع الحذاء وتعليمات السلامة. وبعدها كلّ جلسة بـ 4 دنانير بدلاً من 7.'),
      terms: [showCard, L('A parent signs the safety waiver at the first visit.', 'يوقّع وليّ الأمر إقرار السلامة في الزيارة الأولى.'), L('Book a slot one day ahead.', 'احجز موعدك قبل يوم.')],
      branches: [L('Al Waha Gardens, east entrance', 'حدائق الواحة، المدخل الشرقي')],
      validUntil: at(120),
      monthlyLimit: 2,
      addedAt: at(-1),
    },
    {
      id: 'of-byte',
      partner: L('Byte Corner', 'بايت كورنر'),
      category: 'tech',
      title: L('10% off accessories', 'خصم 10% على الإكسسوارات'),
      get: L('10% off chargers, headphones and laptop bags, and a screen protector fitted for free.', 'خصم 10% على الشواحن والسمّاعات وحقائب الحاسوب، مع تركيب واقي الشاشة مجاناً.'),
      terms: [showCard, L('Not valid on phones, tablets and laptops.', 'لا يشمل الهواتف والأجهزة اللوحية والحواسيب.'), noCombine],
      branches: [L('Al Bustan Mall, level 1', 'مجمّع البستان، الطابق 1'), L('Al Yasmeen Street', 'شارع الياسمين')],
      validUntil: at(80),
      monthlyLimit: 2,
      addedAt: at(-25),
    },
    {
      id: 'of-masar',
      partner: L('Masar Rides', 'مسار للتوصيل'),
      category: 'transport',
      title: L('30% off rides to and from school', 'خصم 30% على المشاوير من المدرسة وإليها'),
      get: L('30% off any ride that starts or ends at the school gate — for the days you stay late for training or a club.', 'خصم 30% على أيّ مشوار يبدأ من بوّابة المدرسة أو ينتهي عندها — للأيام التي تتأخّر فيها للتدريب أو النادي.'),
      terms: [L('Give the one-time code to the driver before the ride starts.', 'أعطِ السائق الرمز قبل بدء المشوار.'), L('Up to JD 3 off per ride.', 'حتى 3 دنانير خصماً للمشوار الواحد.')],
      branches: [L('All of Amman', 'كلّ مناطق عمّان')],
      validUntil: at(45),
      monthlyLimit: 8,
      addedAt: at(-20),
    },
  ];

  const expired = (d: number, t: string) => new Date(relIso({ d, t }, now)).getTime() + 10 * 60_000;
  return {
    offers,
    seen: offers.filter((o) => o.id !== 'of-burger' && o.id !== 'of-climb').map((o) => o.id),
    saved: fresh ? [] : ['of-cinema', 'of-books'],
    uses: fresh
      ? []
      : [
          { id: 'use-1', offerId: 'of-tannour', code: 'MNR-7K2F', at: at(-2, '14:35'), expiresMs: expired(-2, '14:35') },
          { id: 'use-2', offerId: 'of-cinema', code: 'MNR-Q4XD', at: at(-6, '17:10'), expiresMs: expired(-6, '17:10') },
          { id: 'use-3', offerId: 'of-books', code: 'MNR-9TBH', at: at(-15, '15:20'), expiresMs: expired(-15, '15:20') },
        ],
    suggestions: [],
  };
}
