import type { LText, ScenarioId } from '@/data/types';
import { dayKey, relIso, resolveRel } from '@/lib/time';
import type { DayMenu, Dish, FoodState, Order, PickupSlot, Tip, Tx } from './types';

const L = (en: string, ar: string): LText => ({ en, ar });

/** The school week is Sunday to Thursday. */
export const isSchoolDay = (d: Date) => d.getDay() <= 4;

/** Pick-up windows at the cafeteria counter. */
export const SLOTS: Record<PickupSlot, { from: string; to: string }> = {
  break: { from: '10:10', to: '10:30' },
  lunch: { from: '12:40', to: '13:10' },
};
/** The kitchen stops taking and cancelling pre-orders for a day at this time that morning. */
export const CUTOFF = '08:30';

/**
 * Days from today to the k-th school day: 0 is today (or the next school day at a weekend),
 * negative values are earlier school days.
 */
export function schoolOffset(now: Date, k: number): number {
  const school = (d: number) => (((now.getDay() + d) % 7) + 7) % 7 <= 4;
  let d = 0;
  if (k >= 0) {
    while (!school(d)) d += 1;
    for (let left = k; left > 0; ) {
      d += 1;
      if (school(d)) left -= 1;
    }
    return d;
  }
  for (let left = -k; left > 0; ) {
    d -= 1;
    if (school(d)) left -= 1;
  }
  return d;
}

const DISHES: Dish[] = [
  // mains
  { id: 'm-chicken-rice', kind: 'main', name: L('Chicken with rice & salad', 'دجاج مع أرز وسلطة'), short: L('Chicken & rice', 'دجاج وأرز'), desc: L('Roast chicken, vermicelli rice and a chopped salad on the side.', 'دجاج مشوي في الفرن مع أرز بالشعيرية وسلطة مفرومة.'), price: 2.25, kcal: 620, allergens: ['gluten'], balanced: true, produce: true, icon: 'chicken' },
  { id: 'm-mujaddara', kind: 'main', name: L('Mujaddara with cucumber yoghurt', 'مجدّرة مع لبن وخيار'), short: L('Mujaddara', 'مجدّرة'), desc: L('Lentils and rice with caramelised onion, served with cucumber yoghurt.', 'عدس وأرز مع بصل مقلي، يُقدَّم مع لبن وخيار.'), price: 1.6, kcal: 540, allergens: ['dairy'], balanced: true, produce: true, icon: 'pot' },
  { id: 'm-maqluba', kind: 'main', name: L('Maqluba with chicken', 'مقلوبة بالدجاج'), short: L('Maqluba', 'مقلوبة'), desc: L('Rice turned out with chicken, aubergine and cauliflower.', 'أرز مع الدجاج والباذنجان والزهرة.'), price: 2.5, kcal: 650, allergens: [], balanced: true, produce: true, icon: 'pot' },
  { id: 'm-kofta', kind: 'main', name: L('Grilled kofta with bulgur', 'كفتة مشوية مع برغل'), short: L('Kofta & bulgur', 'كفتة وبرغل'), desc: L('Grilled beef kofta, tomato bulgur and grilled tomato.', 'كفتة لحم مشوية مع برغل بالبندورة وبندورة مشوية.'), price: 2.4, kcal: 610, allergens: ['gluten'], balanced: true, icon: 'plate' },
  { id: 'm-shawarma', kind: 'main', name: L('Chicken shawarma wrap', 'ساندويش شاورما دجاج'), short: L('Shawarma wrap', 'شاورما دجاج'), desc: L('Chicken shawarma, pickles and garlic sauce in saj bread.', 'شاورما دجاج مع مخلّل وثومية في خبز الصاج.'), price: 1.75, kcal: 520, allergens: ['gluten', 'egg'], icon: 'wrap' },
  { id: 'm-pasta', kind: 'main', name: L('Pasta with tomato & vegetables', 'معكرونة بالبندورة والخضار'), short: L('Vegetable pasta', 'معكرونة بالخضار'), desc: L('Penne in tomato sauce with courgette, pepper and carrot.', 'معكرونة بصلصة البندورة مع الكوسا والفلفل والجزر.'), price: 1.5, kcal: 480, allergens: ['gluten'], balanced: true, produce: true, icon: 'grain' },
  { id: 'm-lentil', kind: 'main', name: L('Lentil soup with bread', 'شوربة عدس مع خبز'), short: L('Lentil soup', 'شوربة عدس'), desc: L('Red lentil soup with lemon and toasted bread.', 'شوربة عدس أحمر مع الليمون وخبز محمّص.'), price: 0.85, kcal: 290, allergens: ['gluten'], balanced: true, icon: 'soup' },
  { id: 'm-falafel', kind: 'main', name: L('Falafel wrap', 'ساندويش فلافل'), short: L('Falafel wrap', 'ساندويش فلافل'), desc: L('Falafel, tomato, pickles and tahini in flatbread.', 'فلافل مع بندورة ومخلّل وطحينة في خبز عربي.'), price: 0.9, kcal: 430, allergens: ['gluten', 'sesame'], fried: true, icon: 'wrap' },
  { id: 'm-zaatar', kind: 'main', name: L('Zaatar & labneh manousheh', 'منقوشة زعتر ولبنة'), short: L('Zaatar manousheh', 'منقوشة زعتر'), desc: L('Baked flatbread with zaatar, olive oil and labneh.', 'عجينة مخبوزة بالزعتر وزيت الزيتون واللبنة.'), price: 0.75, kcal: 380, allergens: ['gluten', 'dairy', 'sesame'], icon: 'grain' },
  { id: 'm-burger', kind: 'main', name: L('Crispy chicken burger & fries', 'برغر دجاج مقرمش مع بطاطا'), short: L('Chicken burger', 'برغر دجاج'), desc: L('Fried chicken fillet in a bun with a portion of fries.', 'صدر دجاج مقلي في خبز البرغر مع بطاطا مقلية.'), price: 2.75, kcal: 780, allergens: ['gluten', 'egg'], fried: true, icon: 'plate' },
  { id: 'm-satay', kind: 'main', name: L('Chicken noodles with peanut sauce', 'نودلز الدجاج بصلصة الفول السوداني'), short: L('Peanut noodles', 'نودلز بالفول السوداني'), desc: L('Noodles, chicken and vegetables in a peanut sauce.', 'نودلز مع الدجاج والخضار بصلصة الفول السوداني.'), price: 2.1, kcal: 590, allergens: ['peanuts', 'gluten', 'soy'], produce: true, icon: 'plate' },
  // sides and snacks
  { id: 's-fattoush', kind: 'side', name: L('Fattoush', 'فتّوش'), short: L('Fattoush', 'فتّوش'), desc: L('Lettuce, tomato, cucumber, radish and toasted bread with sumac.', 'خس وبندورة وخيار وفجل وخبز محمّص مع السمّاق.'), price: 0.8, kcal: 140, allergens: ['gluten'], produce: true, icon: 'salad' },
  { id: 's-tabbouleh', kind: 'side', name: L('Tabbouleh', 'تبّولة'), short: L('Tabbouleh', 'تبّولة'), desc: L('Parsley, tomato, mint and fine bulgur with lemon.', 'بقدونس وبندورة ونعنع وبرغل ناعم مع الليمون.'), price: 0.8, kcal: 130, allergens: ['gluten'], produce: true, icon: 'salad' },
  { id: 's-hummus', kind: 'side', name: L('Hummus & vegetable sticks', 'حمّص مع أصابع الخضار'), short: L('Hummus & veg', 'حمّص وخضار'), desc: L('Hummus with carrot, cucumber and pepper sticks.', 'حمّص مع أصابع الجزر والخيار والفلفل.'), price: 0.75, kcal: 210, allergens: ['sesame'], produce: true, icon: 'salad' },
  { id: 's-yoghurt', kind: 'side', name: L('Cucumber yoghurt', 'لبن وخيار'), short: L('Cucumber yoghurt', 'لبن وخيار'), desc: L('Yoghurt with cucumber and dried mint.', 'لبن مع الخيار والنعنع المجفّف.'), price: 0.5, kcal: 110, allergens: ['dairy'], produce: true, icon: 'milk' },
  { id: 's-fruit', kind: 'side', name: L('Fruit cup', 'كوب فواكه'), short: L('Fruit cup', 'كوب فواكه'), desc: L('Seasonal fruit, cut this morning.', 'فواكه الموسم، مقطّعة هذا الصباح.'), price: 0.7, kcal: 90, allergens: [], produce: true, icon: 'fruit' },
  { id: 's-fries', kind: 'side', name: L('French fries', 'بطاطا مقلية'), short: L('Fries', 'بطاطا مقلية'), desc: L('A portion of fried potatoes.', 'حصّة من البطاطا المقلية.'), price: 0.7, kcal: 310, allergens: [], fried: true, icon: 'plate' },
  { id: 's-cookie', kind: 'side', name: L('Oat cookie', 'بسكويت الشوفان'), short: L('Oat cookie', 'بسكويت شوفان'), desc: L('Baked at school with oats and raisins.', 'يُخبز في المدرسة بالشوفان والزبيب.'), price: 0.35, kcal: 160, allergens: ['gluten', 'egg', 'dairy'], icon: 'cookie' },
  { id: 's-peanutbar', kind: 'side', name: L('Date & peanut bar', 'لوح التمر والفول السوداني'), short: L('Peanut bar', 'لوح الفول السوداني'), desc: L('Pressed dates with roasted peanuts.', 'تمر مضغوط مع فول سوداني محمّص.'), price: 0.5, kcal: 190, allergens: ['peanuts'], icon: 'nut' },
  // drinks
  { id: 'd-water', kind: 'drink', name: L('Water', 'ماء'), short: L('Water', 'ماء'), desc: L('Still water, 500 ml.', 'ماء، 500 مل.'), price: 0.35, kcal: 0, allergens: [], icon: 'water' },
  { id: 'd-laban', kind: 'drink', name: L('Laban ayran', 'لبن عيران'), short: L('Ayran', 'عيران'), desc: L('Salted yoghurt drink, 250 ml.', 'شراب اللبن المملّح، 250 مل.'), price: 0.4, kcal: 90, allergens: ['dairy'], icon: 'milk' },
  { id: 'd-orange', kind: 'drink', name: L('Fresh orange juice', 'عصير برتقال طازج'), short: L('Orange juice', 'عصير برتقال'), desc: L('Squeezed at the counter, no added sugar.', 'يُعصر أمامك، بلا سكّر مضاف.'), price: 0.9, kcal: 110, allergens: [], icon: 'juice' },
  { id: 'd-lemonmint', kind: 'drink', name: L('Lemon & mint', 'ليمون ونعنع'), short: L('Lemon & mint', 'ليمون ونعنع'), desc: L('Sweetened lemonade with fresh mint.', 'عصير ليمون محلّى مع النعنع الطازج.'), price: 0.75, kcal: 120, allergens: [], sugary: true, icon: 'juice' },
  { id: 'd-choc', kind: 'drink', name: L('Chocolate milk', 'حليب بالشوكولاتة'), short: L('Chocolate milk', 'حليب بالشوكولاتة'), desc: L('Sweetened chocolate milk, 250 ml.', 'حليب محلّى بالشوكولاتة، 250 مل.'), price: 0.55, kcal: 170, allergens: ['dairy'], sugary: true, icon: 'milk' },
  { id: 'd-soda', kind: 'drink', name: L('Soft drink can', 'مشروب غازي'), short: L('Soft drink', 'مشروب غازي'), desc: L('Fizzy soft drink, 330 ml.', 'مشروب غازي، 330 مل.'), price: 0.6, kcal: 140, allergens: [], sugary: true, icon: 'can' },
  { id: 'd-energy', kind: 'drink', name: L('Energy drink', 'مشروب طاقة'), short: L('Energy drink', 'مشروب طاقة'), desc: L('Caffeinated energy drink, 250 ml.', 'مشروب طاقة يحتوي على الكافيين، 250 مل.'), price: 1, kcal: 110, allergens: [], sugary: true, category: 'energy', icon: 'energy' },
];

/** Sunday → Thursday. */
const WEEK: DayMenu[] = [
  { dishOfDay: 'm-chicken-rice', mains: ['m-chicken-rice', 'm-falafel', 'm-lentil'], sides: ['s-fattoush', 's-fruit', 's-fries', 's-cookie', 's-peanutbar'] },
  { dishOfDay: 'm-mujaddara', mains: ['m-mujaddara', 'm-shawarma', 'm-satay'], sides: ['s-yoghurt', 's-fruit', 's-hummus', 's-peanutbar'] },
  { dishOfDay: 'm-kofta', mains: ['m-kofta', 'm-pasta', 'm-zaatar'], sides: ['s-tabbouleh', 's-fruit', 's-fries', 's-cookie', 's-peanutbar'] },
  { dishOfDay: 'm-maqluba', mains: ['m-maqluba', 'm-falafel', 'm-satay'], sides: ['s-fattoush', 's-yoghurt', 's-fruit', 's-peanutbar'] },
  { dishOfDay: 'm-shawarma', mains: ['m-shawarma', 'm-burger', 'm-lentil'], sides: ['s-hummus', 's-fruit', 's-fries', 's-cookie', 's-peanutbar'] },
];

const DRINKS = ['d-water', 'd-laban', 'd-orange', 'd-lemonmint', 'd-choc', 'd-soda', 'd-energy'];

const TIPS: Tip[] = [
  { id: 'tip-sugar', about: 'sugary', text: L('A can of soft drink has about seven teaspoons of sugar. Swap it for water or ayran on most days and keep it for Thursdays.', 'في علبة المشروب الغازي نحو سبع ملاعق صغيرة من السكّر. استبدل بها الماء أو العيران في معظم الأيام، واتركها ليوم الخميس.') },
  { id: 'tip-produce', about: 'produce', text: L('Add one thing that grew: fattoush, a fruit cup or hummus with vegetables. It is the cheapest way to stay full until the last period.', 'أضف شيئاً نبت من الأرض: فتّوش أو كوب فواكه أو حمّص مع الخضار. هذه أرخص طريقة لتبقى شبعان حتى الحصة الأخيرة.') },
  { id: 'tip-fried', about: 'fried', text: L('Fried food twice a week is fine. On the other days the dish of the day gives you more energy for the same money.', 'المقالي مرتين في الأسبوع لا بأس بها. في بقية الأيام يعطيك طبق اليوم طاقة أكثر بالسعر نفسه.') },
  { id: 'tip-water', about: 'always', text: L('Drink water at the first break, not only at lunch. Thirst feels like tiredness in the fourth period.', 'اشرب الماء في الفرصة الأولى لا عند الغداء فقط. العطش يشبه التعب في الحصة الرابعة.') },
  { id: 'tip-preorder', about: 'always', text: L('Pre-order the evening before. You choose calmly, skip the queue and eat for the whole break.', 'اطلب وجبتك مساء اليوم السابق. تختار بهدوء وتتجاوز الطابور وتأكل طوال الفرصة.') },
];

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function seedFood(scenario: ScenarioId, now: Date): FoodState {
  const base: FoodState = {
    dishes: DISHES.map((d) => ({ ...d, allergens: [...d.allergens] })),
    week: WEEK.map((m) => ({ dishOfDay: m.dishOfDay, mains: [...m.mains], sides: [...m.sides] })),
    drinks: [...DRINKS],
    allergies: ['peanuts'],
    wallet: { balance: 0, dailyLimit: 4 },
    blocked: ['energy'],
    orders: [],
    transactions: [],
    nutritionist: L('Ms. Hala Saadeh, school nutritionist', 'أ. هلا سعادة، اختصاصية التغذية في المدرسة'),
    tips: TIPS.map((t) => ({ ...t })),
  };
  if (scenario === 'new') return base;

  const price = (ids: string[]) => round2(ids.reduce((n, id) => n + (DISHES.find((d) => d.id === id)?.price ?? 0), 0));
  const orders: Order[] = [];
  const transactions: Tx[] = [];
  const topUp = (id: string, d: number, t: string, amount: number) => transactions.push({ id, kind: 'topup', amount, at: relIso({ d, t }, now) });

  /** A meal on the k-th school day: pre-ordered the evening before, or paid at the counter. */
  const meal = (k: number, items: string[], source: Order['source'], extra: Partial<Order> = {}) => {
    const off = schoolOffset(now, k);
    const id = `o-${k < 0 ? `p${-k}` : k}`;
    const total = price(items);
    const slot: PickupSlot = extra.slot ?? 'lunch';
    const planned = source === 'preorder' ? relIso({ d: off - 1, t: '19:40' }, now) : relIso({ d: off, t: '12:46' }, now);
    // at a weekend the evening before the next school day has not come yet: it was ordered a moment ago
    const placedAt = new Date(planned) > now ? relIso({ h: -2 }, now) : planned;
    orders.push({
      id,
      day: dayKey(resolveRel({ d: off }, now)),
      items,
      total,
      source,
      placedAt,
      status: k < 0 ? 'collected' : 'placed',
      ...(source === 'preorder' ? { slot, pickupFrom: relIso({ d: off, t: SLOTS[slot].from }, now), pickupTo: relIso({ d: off, t: SLOTS[slot].to }, now), code: extra.code ?? 'K7M2' } : {}),
      ...extra,
    });
    transactions.push({ id: `tx-${id}`, kind: 'purchase', amount: total, at: placedAt, orderId: id });
  };

  topUp('tx-top-1', -24, '17:30', 25);
  meal(-9, ['m-burger', 'd-soda'], 'counter');
  meal(-8, ['m-falafel', 's-fries', 'd-soda'], 'counter');
  meal(-7, ['m-chicken-rice', 'd-water'], 'preorder', { code: 'R3T8', rating: 3, comment: L('The rice was a bit dry today.', 'كان الأرز جافّاً قليلاً اليوم.'), ratedAt: relIso({ d: schoolOffset(now, -7), t: '13:30' }, now) });
  meal(-6, ['m-shawarma', 's-fries', 'd-choc'], 'counter');
  meal(-5, ['m-zaatar', 'd-lemonmint'], 'counter');
  meal(-4, ['m-mujaddara', 's-fruit', 'd-laban'], 'preorder', { code: 'H5N1', rating: 4, ratedAt: relIso({ d: schoolOffset(now, -4), t: '13:25' }, now) });
  meal(-3, ['m-falafel', 'd-soda'], 'counter');
  // the top-up the parent link reports ("Topped up your canteen wallet · JD 10.00")
  topUp('tx-top-2', -3, '18:20', 10);
  meal(-2, ['m-kofta', 's-tabbouleh', 'd-water'], 'preorder', { code: 'B9W4', rating: 5, comment: L('Best kofta so far.', 'أطيب كفتة حتى الآن.'), ratedAt: relIso({ d: schoolOffset(now, -2), t: '13:20' }, now) });
  meal(-1, ['m-chicken-rice', 's-fattoush', 'd-orange'], 'preorder', { code: 'T2X6' });
  // today's lunch (or the next school day's, at a weekend) is already ordered
  const next = resolveRel({ d: schoolOffset(now, 0) }, now);
  meal(0, [WEEK[next.getDay()].dishOfDay, 's-fruit', 'd-water'], 'preorder', { code: 'K7M2' });

  const balance = round2(transactions.reduce((n, tx) => n + (tx.kind === 'purchase' ? -tx.amount : tx.amount), 0));
  transactions.sort((a, b) => (a.at < b.at ? 1 : -1));
  return { ...base, wallet: { ...base.wallet, balance }, orders, transactions };
}
