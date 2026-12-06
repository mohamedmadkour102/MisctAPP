import { m, tx } from './subjects';
import type { NReference } from './types';

/** Short revision articles, one per chapter. Written for this prototype — not copied from any textbook. */
export const references: NReference[] = [
  {
    id: 'ref-m-diff',
    subjectId: 'math',
    chapterId: 'm-diff',
    title: tx('Differentiation rules you must know', 'قواعد الاشتقاق التي يجب أن تتقنها'),
    summary: tx('Power, product and chain rules, tangents and turning points — with the mistakes examiners see most.', 'قواعد القوة والضرب والسلسلة، والمماسات والقيم القصوى، مع أكثر الأخطاء شيوعاً في الامتحانات.'),
    minutes: 6,
    teacherPick: true,
    sections: [
      {
        heading: tx('What a derivative tells you', 'ماذا تخبرك المشتقة'),
        body: [
          tx('The derivative f′(x) is the rate at which f changes at the point x. On a graph it is the slope of the tangent at that point. A positive derivative means the function is increasing; a negative one means it is decreasing.', `المشتقة ${m('f′(x)')} هي معدّل تغيّر الدالة عند النقطة ${m('x')}، وتمثّل هندسياً ميل المماس عند تلك النقطة. المشتقة الموجبة تعني أن الدالة متزايدة، والسالبة تعني أنها متناقصة.`),
        ],
      },
      {
        heading: tx('The three rules', 'القواعد الثلاث'),
        bullets: [
          tx('Power rule: the derivative of xⁿ is n·xⁿ⁻¹. Differentiate a sum term by term.', `قاعدة القوة: مشتقة ${m('xⁿ')} هي ${m('n·xⁿ⁻¹')}، ويُشتقّ المجموع حدّاً حدّاً.`),
          tx('Product rule: (uv)′ = u′v + uv′. Use it whenever two functions of x are multiplied.', `قاعدة الضرب: ${m('(uv)′ = u′v + uv′')}، وتُستخدم كلما ضُربت دالتان في المتغيّر.`),
          tx('Chain rule: differentiate the outer function, keep the inside unchanged, then multiply by the derivative of the inside.', 'قاعدة السلسلة: اشتقّ الدالة الخارجية مع إبقاء ما بداخلها كما هو، ثم اضرب في مشتقة الدالة الداخلية.'),
        ],
      },
      {
        heading: tx('Standard derivatives', 'مشتقات أساسية'),
        bullets: [
          tx('sin(x) → cos(x) and cos(x) → −sin(x)', `${m('sin(x) → cos(x)')} و ${m('cos(x) → −sin(x)')}`),
          tx('eˣ → eˣ and ln(x) → 1/x', `${m('eˣ → eˣ')} و ${m('ln(x) → 1/x')}`),
          tx('With the chain rule: sin(2x) → 2cos(2x) and ln(u) → u′/u', `مع قاعدة السلسلة: ${m('sin(2x) → 2cos(2x)')} و ${m('ln(u) → u′/u')}`),
        ],
      },
      {
        heading: tx('Tangents and turning points', 'المماسات والقيم القصوى'),
        body: [
          tx('To find the slope of a tangent, differentiate and substitute the x-value. To find turning points, solve f′(x) = 0. Then check the second derivative: if f″(x) > 0 the point is a local minimum, and if f″(x) < 0 it is a local maximum.', `لإيجاد ميل المماس اشتقّ ثم عوّض قيمة ${m('x')}. ولإيجاد القيم القصوى حلّ المعادلة ${m('f′(x) = 0')} ثم افحص المشتقة الثانية: إذا كانت ${m('f″(x) > 0')} فالنقطة صغرى محلية، وإذا كانت ${m('f″(x) < 0')} فهي عظمى محلية.`),
        ],
      },
      {
        heading: tx('Common mistakes', 'أخطاء شائعة'),
        bullets: [
          tx('Forgetting to multiply by the derivative of the inside function.', 'نسيان الضرب في مشتقة الدالة الداخلية.'),
          tx('Differentiating a product as “derivative × derivative”.', 'اشتقاق حاصل الضرب على أنه «مشتقة × مشتقة».'),
          tx('Stopping at f′(x) = 0 without deciding whether the point is a maximum or a minimum.', `التوقف عند ${m('f′(x) = 0')} دون تحديد نوع النقطة: عظمى أم صغرى.`),
        ],
      },
    ],
  },
  {
    id: 'ref-m-int',
    subjectId: 'math',
    chapterId: 'm-int',
    title: tx('Integration: from antiderivatives to areas', 'التكامل: من الدالة الأصلية إلى المساحات'),
    summary: tx('Reverse the power rule, handle the constant, evaluate definite integrals and use substitution.', 'اعكس قاعدة القوة، وأتقن ثابت التكامل، واحسب التكامل المحدود، واستخدم التعويض.'),
    minutes: 7,
    teacherPick: true,
    sections: [
      {
        heading: tx('Integration reverses differentiation', 'التكامل عكس الاشتقاق'),
        body: [
          tx('To integrate xⁿ, raise the power by one and divide by the new power: ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C. Always add the constant C to an indefinite integral, because every constant disappears when you differentiate.', `لتكامل ${m('xⁿ')} ارفع الأسّ واحداً واقسم على الأسّ الجديد: ${m('∫xⁿ dx = xⁿ⁺¹/(n + 1) + C')}. أضف الثابت ${m('C')} دائماً في التكامل غير المحدود؛ لأن كل ثابت يزول عند الاشتقاق.`),
        ],
      },
      {
        heading: tx('Check by differentiating', 'تحقّق بالاشتقاق'),
        body: [
          tx('The fastest way to check an integral is to differentiate your answer. If you get back the function you started with, the integral is right. For example, the derivative of x⁴ − x² is 4x³ − 2x, so ∫(4x³ − 2x) dx = x⁴ − x² + C.', `أسرع طريقة للتحقق من التكامل أن تشتقّ ناتجك: إن عدت إلى الدالة الأصلية فحلّك صحيح. مثال: مشتقة ${m('x⁴ − x²')} هي ${m('4x³ − 2x')}، إذن ${m('∫(4x³ − 2x) dx = x⁴ − x² + C')}.`),
        ],
      },
      {
        heading: tx('Definite integrals', 'التكامل المحدود'),
        body: [
          tx('Find an antiderivative F(x), then calculate F(b) − F(a). No constant is needed. Example: ∫₀² 3x² dx = [x³] from 0 to 2 = 8 − 0 = 8.', `أوجد الدالة الأصلية ${m('F(x)')} ثم احسب ${m('F(b) − F(a)')} دون ثابت. مثال: ${m('∫₀² 3x² dx = 2³ − 0³ = 8')}.`),
          tx('When the curve lies above the x-axis between a and b, this number is the area under the curve.', `إذا وقع المنحنى فوق محور السينات بين ${m('a')} و ${m('b')} فهذا العدد هو المساحة تحت المنحنى.`),
        ],
      },
      {
        heading: tx('Trigonometric integrals', 'تكامل الدوال المثلثية'),
        bullets: [
          tx('∫cos(x) dx = sin(x) + C and ∫sin(x) dx = −cos(x) + C', `${m('∫cos(x) dx = sin(x) + C')} و ${m('∫sin(x) dx = −cos(x) + C')}`),
          tx('With a coefficient inside: ∫cos(ax) dx = (1/a) sin(ax) + C — divide, do not multiply.', `مع معامل داخل الدالة: ${m('∫cos(ax) dx = (1/a) sin(ax) + C')}؛ أي اقسم ولا تضرب.`),
        ],
      },
      {
        heading: tx('Substitution', 'التكامل بالتعويض'),
        body: [
          tx('Look for a function and its derivative side by side. In ∫2x(x² + 1)³ dx, let u = x² + 1 so that du = 2x dx. The integral becomes ∫u³ du = u⁴/4 + C, and you finish by writing u in terms of x again.', `ابحث عن دالة ومشتقتها متجاورتين. في ${m('∫2x(x² + 1)³ dx')} ضع ${m('u = x² + 1')} فيكون ${m('du = 2x dx')}، ويصبح التكامل ${m('∫u³ du = u⁴/4 + C')}، ثم أعد كتابة ${m('u')} بدلالة ${m('x')}.`),
        ],
      },
    ],
  },
  {
    id: 'ref-m-prob',
    subjectId: 'math',
    chapterId: 'm-prob',
    title: tx('Probability in four ideas', 'الاحتمالات في أربع أفكار'),
    summary: tx('Favourable over possible, with and without replacement, independent events and counting.', 'المواتي على الممكن، والسحب مع الإرجاع ودونه، والحوادث المستقلة، وطرائق العدّ.'),
    minutes: 5,
    sections: [
      {
        heading: tx('The basic definition', 'التعريف الأساسي'),
        body: [
          tx('When all outcomes are equally likely, probability = number of favourable outcomes ÷ number of possible outcomes. It is always between 0 and 1.', 'عندما تتساوى فرص النواتج: الاحتمال = عدد النواتج المواتية ÷ عدد النواتج الممكنة، وقيمته دائماً بين 0 و 1.'),
        ],
      },
      {
        heading: tx('“And” means multiply', '«و» تعني الضرب'),
        body: [
          tx('For two draws without replacement, the second probability changes because one item has gone. Two red balls from 5 red and 3 blue: (5/8) × (4/7) = 5/14.', `في سحبين دون إرجاع يتغيّر احتمال السحب الثاني لأن عنصراً قد خرج. سحب كرتين حمراوين من 5 حمراء و 3 زرقاء: ${m('(5/8) × (4/7) = 5/14')}.`),
        ],
      },
      {
        heading: tx('“Or” means add — then subtract the overlap', '«أو» تعني الجمع ثم طرح المشترك'),
        body: [
          tx('P(A ∪ B) = P(A) + P(B) − P(A ∩ B). If A and B are independent, P(A ∩ B) = P(A) × P(B).', `${m('P(A ∪ B) = P(A) + P(B) − P(A ∩ B)')}، وإذا كانت الحادثتان مستقلتين فإن ${m('P(A ∩ B) = P(A) × P(B)')}.`),
        ],
      },
      {
        heading: tx('Counting: does order matter?', 'العدّ: هل الترتيب مهم؟'),
        bullets: [
          tx('Order matters (ranks, codes): permutations.', 'الترتيب مهم (مراكز، رموز): تباديل.'),
          tx('Order does not matter (committees, groups): combinations. C(7, 3) = 35.', `الترتيب غير مهم (لجان، مجموعات): توافيق. ${m('C(7, 3) = 35')}.`),
        ],
      },
    ],
  },
  {
    id: 'ref-p-mech',
    subjectId: 'physics',
    chapterId: 'p-mech',
    title: tx('Mechanics: motion, force and energy', 'الميكانيكا: الحركة والقوة والطاقة'),
    summary: tx("The equations of motion, Newton's laws, kinetic energy and conservation of momentum on one page.", 'معادلات الحركة وقوانين نيوتن والطاقة الحركية وحفظ الزخم في صفحة واحدة.'),
    minutes: 6,
    teacherPick: true,
    sections: [
      {
        heading: tx('Equations of uniformly accelerated motion', 'معادلات الحركة بتسارع ثابت'),
        bullets: [
          tx('v = u + at', m('v = u + at')),
          tx('s = ut + ½at²', m('s = ut + ½at²')),
          tx('v² = u² + 2as', m('v² = u² + 2as')),
        ],
        body: [tx('“From rest” means u = 0. In free fall, a = g ≈ 10 m/s² downward.', `عبارة «من السكون» تعني ${m('u = 0')}، وفي السقوط الحر ${m('a = g ≈ 10')} م/ث² نحو الأسفل.`)],
      },
      {
        heading: tx("Newton's laws", 'قوانين نيوتن'),
        body: [
          tx('First law: with zero net force, an object stays at rest or keeps moving at constant velocity. Second law: F = ma, where F is the net force. Constant velocity therefore always means zero net force.', `القانون الأول: إذا كانت القوة المحصّلة صفراً بقي الجسم ساكناً أو متحركاً بسرعة ثابتة. القانون الثاني: ${m('F = ma')} حيث ${m('F')} القوة المحصّلة. لذا فالسرعة الثابتة تعني دائماً أن القوة المحصّلة صفر.`),
        ],
      },
      {
        heading: tx('Kinetic energy', 'الطاقة الحركية'),
        body: [
          tx('KE = ½mv². Because the speed is squared, doubling the speed makes the kinetic energy four times as large.', `${m('KE = ½mv²')}. ولأن السرعة مربّعة فإن مضاعفتها تجعل الطاقة الحركية أربعة أمثالها.`),
        ],
      },
      {
        heading: tx('Momentum in collisions', 'الزخم في التصادمات'),
        body: [
          tx('Momentum p = mv is conserved in every collision when no external force acts. If the objects stick together, treat them as one object after the collision: m₁u₁ + m₂u₂ = (m₁ + m₂)v.', `الزخم ${m('p = mv')} محفوظ في كل تصادم ما لم تؤثر قوة خارجية. وإذا التحم الجسمان فعاملهما جسماً واحداً بعد التصادم: ${m('m₁u₁ + m₂u₂ = (m₁ + m₂)v')}.`),
        ],
      },
    ],
  },
  {
    id: 'ref-p-elec',
    subjectId: 'physics',
    chapterId: 'p-elec',
    title: tx('Electric circuits without the confusion', 'الدارات الكهربائية دون التباس'),
    summary: tx("Ohm's law, series and parallel resistors, electrical power and Coulomb's law.", 'قانون أوم، والتوصيل على التوالي والتوازي، والقدرة الكهربائية، وقانون كولوم.'),
    minutes: 6,
    teacherPick: true,
    sections: [
      {
        heading: tx("Ohm's law", 'قانون أوم'),
        body: [
          tx('V = IR links the potential difference across a component, the current through it and its resistance. Rearranged: I = V/R and R = V/I.', `يربط القانون ${m('V = IR')} بين فرق الجهد بين طرفي العنصر والتيار المارّ فيه ومقاومته، ومنه ${m('I = V/R')} و ${m('R = V/I')}.`),
        ],
      },
      {
        heading: tx('Series: one path', 'التوالي: مسار واحد'),
        bullets: [
          tx('The same current flows through every resistor.', 'يمرّ التيار نفسه في جميع المقاومات.'),
          tx('The voltages add up to the supply voltage.', 'مجموع فروق الجهد يساوي جهد المصدر.'),
          tx('R = R₁ + R₂ — the total is larger than any single resistor.', `${m('R = R₁ + R₂')}، والمقاومة الكلية أكبر من أي مقاومة منفردة.`),
        ],
      },
      {
        heading: tx('Parallel: several paths', 'التوازي: مسارات عدة'),
        bullets: [
          tx('The same voltage is across every branch.', 'فرق الجهد متساوٍ بين طرفي كل فرع.'),
          tx('The currents add up to the total current.', 'مجموع تيارات الفروع يساوي التيار الكلي.'),
          tx('1/R = 1/R₁ + 1/R₂ — the total is smaller than the smallest resistor. For 6 Ω and 3 Ω it is 2 Ω.', `${m('1/R = 1/R₁ + 1/R₂')}، والمقاومة المكافئة أصغر من أصغر مقاومة. للمقاومتين 6 و 3 أوم تساوي 2 أوم.`),
        ],
      },
      {
        heading: tx('Electrical power', 'القدرة الكهربائية'),
        body: [
          tx('P = IV. Combining it with Ohm’s law gives P = I²R and P = V²/R. A device that draws 2 A at 220 V uses 440 W.', `${m('P = IV')}، وبدمجها مع قانون أوم نحصل على ${m('P = I²R')} و ${m('P = V²/R')}. الجهاز الذي يسحب 2 أمبير عند 220 فولت يستهلك 440 واط.`),
        ],
      },
      {
        heading: tx("Coulomb's law", 'قانون كولوم'),
        body: [
          tx('The force between two point charges is proportional to the product of the charges and inversely proportional to the square of the distance between them. Double the distance and the force falls to one quarter.', 'تتناسب القوة بين شحنتين نقطيتين طردياً مع حاصل ضرب الشحنتين وعكسياً مع مربع المسافة بينهما. فإذا ضوعفت المسافة أصبحت القوة ربع قيمتها.'),
        ],
      },
    ],
  },
  {
    id: 'ref-c-stoich',
    subjectId: 'chemistry',
    chapterId: 'c-stoich',
    title: tx('The mole: one method for every calculation', 'المول: طريقة واحدة لكل الحسابات'),
    summary: tx('Mass to moles, mole ratios from the balanced equation, and concentration of solutions.', 'من الكتلة إلى المولات، والنسب المولية من المعادلة الموزونة، وتركيز المحاليل.'),
    minutes: 5,
    sections: [
      {
        heading: tx('Molar mass', 'الكتلة المولية'),
        body: [
          tx('Add the atomic masses of every atom in the formula. H₂O: 2 × 1 + 16 = 18 g/mol. CO₂: 12 + 2 × 16 = 44 g/mol.', `اجمع الكتل الذرية لجميع الذرات في الصيغة. ${m('H₂O: 2 × 1 + 16 = 18')} غ/مول. ${m('CO₂: 12 + 2 × 16 = 44')} غ/مول.`),
        ],
      },
      {
        heading: tx('The three-step method', 'الطريقة ذات الخطوات الثلاث'),
        bullets: [
          tx('Convert what you are given to moles: n = mass ÷ molar mass.', 'حوّل المعطى إلى مولات: عدد المولات = الكتلة ÷ الكتلة المولية.'),
          tx('Use the coefficients of the balanced equation as the mole ratio.', 'استخدم معاملات المعادلة الموزونة نسبةً مولية.'),
          tx('Convert the moles of the substance you want back to mass or volume.', 'حوّل مولات المادة المطلوبة إلى كتلة أو حجم.'),
        ],
      },
      {
        heading: tx('Worked example', 'مثال محلول'),
        body: [
          tx('How much CaCO₃ gives 11 g of CO₂? n(CO₂) = 11 ÷ 44 = 0.25 mol. The equation CaCO₃ → CaO + CO₂ has a 1 : 1 ratio, so 0.25 mol of CaCO₃ is needed: 0.25 × 100 = 25 g.', `ما كتلة ${m('CaCO₃')} التي تُنتج 11 غ من ${m('CO₂')}؟ ${m('n(CO₂) = 11 ÷ 44 = 0.25')} مول. النسبة في المعادلة ${m('CaCO₃ → CaO + CO₂')} هي ${m('1 : 1')}، فنحتاج 0.25 مول من ${m('CaCO₃')}: ${m('0.25 × 100 = 25')} غ.`),
        ],
      },
      {
        heading: tx('Concentration', 'التركيز'),
        body: [
          tx('Concentration (mol/L) = moles ÷ volume in litres. Always convert millilitres to litres first: 250 mL = 0.25 L.', 'التركيز (مول/لتر) = عدد المولات ÷ الحجم باللتر. حوّل المليلتر إلى لتر أولاً: 250 مل = 0.25 لتر.'),
        ],
      },
    ],
  },
  {
    id: 'ref-c-acid',
    subjectId: 'chemistry',
    chapterId: 'c-acid',
    title: tx('Acids, bases and shifting equilibria', 'الحموض والقواعد وإزاحة الاتزان'),
    summary: tx("pH of strong acids, conjugate pairs, neutralisation and Le Chatelier's principle.", 'الرقم الهيدروجيني للحموض القوية، والأزواج المترافقة، والتعادل، ومبدأ لوشاتلييه.'),
    minutes: 6,
    teacherPick: true,
    sections: [
      {
        heading: tx('The pH scale', 'تدريج الرقم الهيدروجيني'),
        body: [
          tx('pH = −log[H⁺]. At 25 °C a neutral solution has pH 7, acids are below 7 and bases above 7. A strong acid such as HCl ionises completely, so [H⁺] equals the acid concentration: 0.001 mol/L HCl has pH 3.', `${m('pH = −log[H⁺]')}. عند 25 °س يكون pH للمحلول المتعادل 7، وللحموض أقل من 7، وللقواعد أكبر من 7. الحمض القوي مثل ${m('HCl')} يتأيّن كلياً فيساوي ${m('[H⁺]')} تركيز الحمض: محلول ${m('HCl')} بتركيز 0.001 مول/لتر له ${m('pH = 3')}.`),
        ],
      },
      {
        heading: tx('Conjugate acid–base pairs', 'الأزواج المترافقة من الحموض والقواعد'),
        body: [
          tx('An acid donates a proton; what is left is its conjugate base. A base accepts a proton; what forms is its conjugate acid. HCO₃⁻ can do both: lose H⁺ to give CO₃²⁻, or gain H⁺ to give H₂CO₃.', `الحمض يمنح بروتوناً وما يتبقى هو قاعدته المرافقة، والقاعدة تستقبل بروتوناً وما يتكوّن هو حمضها المرافق. الأيون ${m('HCO₃⁻')} يفعل الأمرين: يفقد ${m('H⁺')} فيعطي ${m('CO₃²⁻')}، أو يكتسب ${m('H⁺')} فيعطي ${m('H₂CO₃')}.`),
        ],
      },
      {
        heading: tx('Neutralisation calculations', 'حسابات التعادل'),
        body: [
          tx('For a 1 : 1 reaction such as HCl + NaOH, moles of acid = moles of base, so c₁V₁ = c₂V₂. 25 mL of 0.2 mol/L HCl needs 50 mL of 0.1 mol/L NaOH.', `في تفاعل نسبته ${m('1 : 1')} مثل ${m('HCl + NaOH')}: مولات الحمض = مولات القاعدة، أي ${m('c₁V₁ = c₂V₂')}. يحتاج 25 مل من ${m('HCl')} بتركيز 0.2 مول/لتر إلى 50 مل من ${m('NaOH')} بتركيز 0.1 مول/لتر.`),
        ],
      },
      {
        heading: tx("Le Chatelier's principle", 'مبدأ لوشاتلييه'),
        bullets: [
          tx('Higher pressure shifts the equilibrium toward the side with fewer moles of gas.', 'زيادة الضغط تزيح الاتزان نحو الطرف الذي فيه عدد أقل من مولات الغاز.'),
          tx('Higher temperature shifts it in the endothermic direction.', 'رفع درجة الحرارة يزيح الاتزان في الاتجاه الماصّ للحرارة.'),
          tx('Adding a reactant shifts it toward the products. A catalyst does not shift it at all.', 'إضافة مادة متفاعلة تزيح الاتزان نحو النواتج، أما العامل المساعد فلا يغيّر موضع الاتزان.'),
        ],
      },
    ],
  },
  {
    id: 'ref-c-org',
    subjectId: 'chemistry',
    chapterId: 'c-org',
    title: tx('Organic chemistry: families and reactions', 'الكيمياء العضوية: العائلات والتفاعلات'),
    summary: tx('Homologous series, functional groups, naming straight chains and the key reaction types.', 'السلاسل المتشاكلة، والمجموعات الوظيفية، وتسمية السلاسل المستقيمة، وأهم أنواع التفاعلات.'),
    minutes: 5,
    sections: [
      {
        heading: tx('Hydrocarbon families', 'عائلات الهيدروكربونات'),
        bullets: [
          tx('Alkanes, CₙH₂ₙ₊₂: single bonds only (saturated).', `الألكانات ${m('CₙH₂ₙ₊₂')}: روابط أحادية فقط (مشبعة).`),
          tx('Alkenes, CₙH₂ₙ: one C=C double bond (unsaturated).', `الألكينات ${m('CₙH₂ₙ')}: رابطة ثنائية ${m('C=C')} واحدة (غير مشبعة).`),
        ],
      },
      {
        heading: tx('Functional groups', 'المجموعات الوظيفية'),
        bullets: [
          tx('−OH: alcohols (ethanol)', `${m('−OH')}: الكحولات (الإيثانول)`),
          tx('−COOH: carboxylic acids (ethanoic acid)', `${m('−COOH')}: الحموض الكربوكسيلية (حمض الإيثانويك)`),
          tx('−CHO: aldehydes · −NH₂: amines', `${m('−CHO')}: الألدهيدات · ${m('−NH₂')}: الأمينات`),
        ],
      },
      {
        heading: tx('Naming straight chains', 'تسمية السلاسل المستقيمة'),
        body: [
          tx('Count the carbon atoms in the longest chain: 1 meth-, 2 eth-, 3 prop-, 4 but-, 5 pent-. Then add the family ending: -ane for alkanes, -ene for alkenes, -ol for alcohols. Four carbons with single bonds is butane.', 'عُدَّ ذرات الكربون في أطول سلسلة: 1 ميث، 2 إيث، 3 بروب، 4 بيوت، 5 بنت، ثم أضف لاحقة العائلة: «ـان» للألكانات، «ـين» للألكينات، «ـول» للكحولات. أربع ذرات كربون بروابط أحادية: بيوتان.'),
        ],
      },
      {
        heading: tx('Reaction types', 'أنواع التفاعلات'),
        bullets: [
          tx('Addition: alkenes add bromine across the double bond and decolourise bromine water.', 'الإضافة: تضيف الألكينات البروم إلى الرابطة الثنائية فيزول لون ماء البروم.'),
          tx('Substitution: alkanes swap a hydrogen atom for a halogen in ultraviolet light.', 'الاستبدال: تستبدل الألكانات ذرة هالوجين بذرة هيدروجين بوجود الأشعة فوق البنفسجية.'),
          tx('Esterification: alcohol + carboxylic acid ⇌ ester + water.', 'الأسترة: كحول + حمض كربوكسيلي ⇌ إستر + ماء.'),
        ],
      },
    ],
  },
  {
    id: 'ref-e-gram',
    subjectId: 'english',
    chapterId: 'e-gram',
    title: tx('Five grammar patterns that decide marks', 'خمسة أنماط نحوية تحسم العلامات'),
    summary: tx('Conditionals, past perfect, passive voice, reported speech and since / for.', 'الجمل الشرطية، والماضي التام، والمبني للمجهول، والكلام المنقول، والفرق بين since و for.'),
    minutes: 5,
    sections: [
      {
        heading: tx('Second conditional', 'الجملة الشرطية من النوع الثاني'),
        body: [
          tx('Use it for unreal or unlikely situations now: if + past simple, would + base verb. “If I had more time, I would learn another language.”', 'تُستخدم للحالات غير الحقيقية أو المستبعدة في الحاضر: if + الماضي البسيط، ثم would + الفعل المجرّد. مثال: If I had more time, I would learn another language.'),
        ],
      },
      {
        heading: tx('Past perfect', 'الماضي التام'),
        body: [
          tx('When two things happened in the past, the earlier one takes had + past participle. “By the time we arrived, the film had already started.”', 'عند وقوع حدثين في الماضي يُصاغ الأسبق منهما بـ had + التصريف الثالث. مثال: By the time we arrived, the film had already started.'),
        ],
      },
      {
        heading: tx('Passive voice', 'المبني للمجهول'),
        body: [
          tx('Form: be + past participle, in the tense of the active sentence. “They built this bridge in 1990” becomes “This bridge was built in 1990.”', 'الصيغة: be + التصريف الثالث، بزمن الجملة المبنية للمعلوم نفسه. الجملة They built this bridge in 1990 تصبح This bridge was built in 1990.'),
        ],
      },
      {
        heading: tx('Reported speech', 'الكلام المنقول'),
        body: [
          tx('Move the tense one step back and change the pronouns. “I am tired” becomes: She said that she was tired.', 'أرجِع الزمن خطوة إلى الماضي وغيّر الضمائر. الجملة I am tired تصبح: She said that she was tired.'),
        ],
      },
      {
        heading: tx('Since and for', 'الفرق بين since و for'),
        bullets: [
          tx('since + a starting point: since 2015, since Monday', 'since + نقطة البداية: since 2015, since Monday'),
          tx('for + a length of time: for ten years, for two hours', 'for + مدة زمنية: for ten years, for two hours'),
        ],
      },
    ],
  },
  {
    id: 'ref-a-rhet',
    subjectId: 'arabic',
    chapterId: 'a-rhet',
    title: tx('Rhetoric: simile, metonymy and antithesis', 'البلاغة: التشبيه والكناية والطباق'),
    summary: tx('The parts of a simile and its types, how metonymy works, and the most common embellishments.', 'أركان التشبيه وأنواعه، وكيف تعمل الكناية، وأشهر المحسّنات البديعية.'),
    minutes: 5,
    teacherPick: true,
    sections: [
      {
        heading: tx('The four parts of a simile', 'أركان التشبيه الأربعة'),
        body: [
          tx('In «محمدٌ كالأسدِ في الشجاعة»: the thing compared (المشبّه) is «محمد», what it is compared to (المشبّه به) is «الأسد», the particle (أداة التشبيه) is «الكاف» and the point of similarity (وجه الشبه) is «الشجاعة».', 'في قولنا «محمدٌ كالأسدِ في الشجاعة»: المشبّه «محمد»، والمشبّه به «الأسد»، وأداة التشبيه «الكاف»، ووجه الشبه «الشجاعة».'),
        ],
      },
      {
        heading: tx('The eloquent simile', 'التشبيه البليغ'),
        body: [
          tx('When the particle and the point of similarity are both dropped and only the two terms remain, the simile is called «تشبيه بليغ». Example: «العلمُ نورٌ».', 'إذا حُذفت الأداة ووجه الشبه وبقي الطرفان فقط سُمّي التشبيه بليغاً. مثال: «العلمُ نورٌ».'),
        ],
      },
      {
        heading: tx('Metonymy', 'الكناية'),
        body: [
          tx('A «كناية» says one thing and means something that follows from it. «فلانٌ كثيرُ الرماد»: much ash means much cooking, which means many guests — so the meaning is generosity.', 'الكناية لفظ أُطلق وأُريد به لازم معناه. «فلانٌ كثيرُ الرماد»: كثرة الرماد تدلّ على كثرة الطبخ، وكثرة الطبخ تدلّ على كثرة الضيوف؛ فالمعنى المقصود الكرم.'),
        ],
      },
      {
        heading: tx('Embellishments', 'المحسّنات البديعية'),
        bullets: [
          tx('«طباق»: a word and its opposite together — «الليل» and «النهار».', 'الطباق: الجمع بين الكلمة وضدّها، مثل «الليل» و«النهار».'),
          tx('«جناس»: two words alike in sound but different in meaning.', 'الجناس: تشابه لفظين في النطق واختلافهما في المعنى.'),
          tx('«سجع»: sentences that end with the same sound in prose.', 'السجع: توافق أواخر الجمل في الحرف الأخير في النثر.'),
        ],
      },
    ],
  },
];

export const referenceById: Record<string, NReference> = Object.fromEntries(references.map((r) => [r.id, r]));
export const referenceByChapter: Record<string, NReference> = Object.fromEntries(references.map((r) => [r.chapterId, r]));
