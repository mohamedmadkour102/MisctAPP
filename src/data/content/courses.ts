import type { LText } from '../types';
import type { CourseSeed } from './seedTypes';

const L = (en: string, ar: string): LText => ({ en, ar });

/* ───────────── Enrolled courses (assigned by the school) ───────────── */

const math: CourseSeed = {
  id: 'c-math',
  code: 'MATH-301',
  title: L('Calculus: Limits, Derivatives & Integrals', 'التفاضل والتكامل: النهايات والمشتقات والتكاملات'),
  subject: 'math',
  category: 'math',
  level: 'intermediate',
  description: L(
    'A complete first course in calculus for Grade 12, from the idea of a limit to the area under a curve. Every chapter combines short explained examples with practice and ends with an assessment.',
    'مادة متكاملة في التفاضل والتكامل للصف الثاني عشر، تبدأ بمفهوم النهاية وتنتهي بحساب المساحة تحت المنحنى. تجمع كلّ وحدة بين أمثلة مشروحة وتدريبات، وتُختتم باختبار.',
  ),
  objectives: [
    L('Evaluate limits algebraically and decide whether a function is continuous at a point.', 'إيجاد النهايات جبريّاً والحكم على اتصال الدالة عند نقطة.'),
    L('Differentiate functions using the power, product, quotient and chain rules.', 'اشتقاق الدوال باستخدام قواعد القوة والضرب والقسمة وقاعدة السلسلة.'),
    L('Use derivatives to find maxima and minima and to solve optimization problems.', 'توظيف المشتقات في إيجاد القيم العظمى والصغرى وحلّ مسائل القيم القصوى.'),
    L('Compute indefinite and definite integrals and use them to find areas.', 'حساب التكاملات غير المحدودة والمحدودة واستخدامها في إيجاد المساحات.'),
  ],
  teacherId: 't-math',
  estimatedHours: 14,
  learnersCount: 26,
  featured: true,
  certificateId: 'cert-math',
  chapters: [
    {
      id: 'ch-math-1',
      title: L('Limits & Continuity', 'النهايات والاتصال'),
      assessmentId: 'as-math-1',
      lessons: [
        {
          id: 'l-math-01',
          title: L('The Idea of a Limit', 'مفهوم النهاية'),
          kind: 'video',
          durationSec: 420,
          summary: L(
            'What it means for f(x) to approach a value as x approaches a point, and how to read limits from tables and graphs.',
            'معنى اقتراب f(x) من قيمة معيّنة عندما تقترب x من نقطة، وكيف نقرأ النهاية من الجداول والرسوم البيانية.',
          ),
          points: [
            L(
              'A limit describes the value that f(x) gets closer and closer to as x approaches a number a, written lim x→a f(x) = L. The value of the function at a itself does not matter.',
              'تصف النهاية القيمة التي تقترب منها f(x) كلّما اقتربت x من العدد a، ونكتب lim x→a f(x) = L. ولا تهمّنا قيمة الدالة عند a نفسها.',
            ),
            L(
              'We can estimate a limit by building a table of values on both sides of a. For f(x) = (x² − 1)/(x − 1), the values approach 2 as x approaches 1, even though f(1) is undefined.',
              'يمكن تقدير النهاية بتكوين جدول قيم عن يمين a وعن يسارها. فقيم f(x) = (x² − 1)/(x − 1) تقترب من 2 عندما تقترب x من 1، مع أنّ f(1) غير معرّفة.',
            ),
            L(
              'The left-hand limit uses values smaller than a and the right-hand limit uses values larger than a. The limit exists only when the two one-sided limits are equal.',
              'تُحسب النهاية من اليسار بقيم أصغر من a، والنهاية من اليمين بقيم أكبر منها. ولا تكون النهاية موجودة إلا إذا تساوت هاتان النهايتان.',
            ),
            L(
              'If f(x) grows without bound near a, as 1/x² does near 0, we say the limit is infinite and the graph has a vertical asymptote there.',
              'إذا تزايدت قيم f(x) بلا حدود قرب a، كما في 1/x² قرب الصفر، نقول إنّ النهاية لا نهائية ويكون للمنحنى خطّ تقارب رأسي عند تلك النقطة.',
            ),
          ],
        },
        {
          id: 'l-math-02',
          title: L('Limit Laws and Algebraic Techniques', 'قوانين النهايات والطرق الجبرية'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'Using the limit laws, factoring and conjugates to evaluate limits exactly.',
            'استخدام قوانين النهايات والتحليل إلى العوامل والضرب في المرافق لإيجاد النهايات بدقّة.',
          ),
          points: [
            L(
              'The limit of a sum, difference or product equals the sum, difference or product of the limits, provided each limit exists. For polynomials this means we can substitute directly: lim x→2 (3x + 1) = 7.',
              'نهاية المجموع أو الفرق أو حاصل الضرب تساوي مجموع النهايات أو فرقها أو حاصل ضربها، بشرط وجود كلّ نهاية. ولذلك نعوّض مباشرة في كثيرات الحدود: lim x→2 (3x + 1) = 7.',
            ),
            L(
              'The quotient law works only when the limit of the denominator is not zero. If substitution gives 0/0, the form is indeterminate and the expression must be simplified first.',
              'لا يصحّ قانون القسمة إلا إذا كانت نهاية المقام لا تساوي صفراً. فإذا أعطى التعويض المباشر 0/0 كانت الصيغة غير معيّنة، ووجب تبسيط المقدار أولاً.',
            ),
            L(
              'Factoring removes the common factor that causes 0/0: (x² − 9)/(x − 3) = x + 3 for x ≠ 3, so the limit as x approaches 3 is 6.',
              'التحليل إلى العوامل يحذف العامل المشترك الذي يسبّب 0/0: (x² − 9)/(x − 3) = x + 3 عندما x ≠ 3، فتكون النهاية عندما تقترب x من 3 مساوية 6.',
            ),
            L(
              'When a square root is involved, multiply by the conjugate. For (√x − 2)/(x − 4) this gives 1/(√x + 2), and the limit as x approaches 4 is 1/4.',
              'عند وجود جذر تربيعي نضرب في المرافق. ففي المقدار (√x − 2)/(x − 4) نحصل على 1/(√x + 2)، وتكون النهاية عندما تقترب x من 4 مساوية 1/4.',
            ),
          ],
        },
        {
          id: 'l-math-03',
          title: L('Continuity of Functions', 'اتصال الدوال'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'The three conditions for continuity at a point and the main types of discontinuity.',
            'شروط الاتصال الثلاثة عند نقطة، وأهمّ أنواع عدم الاتصال.',
          ),
          points: [
            L(
              'A function is continuous at x = a when three conditions hold: f(a) is defined, the limit as x approaches a exists, and that limit equals f(a).',
              'تكون الدالة متصلة عند x = a إذا تحقّقت ثلاثة شروط: أن تكون f(a) معرّفة، وأن تكون النهاية عندما تقترب x من a موجودة، وأن تساوي هذه النهاية f(a).',
            ),
            L(
              'A removable discontinuity is a hole in the graph: the limit exists, but f(a) is undefined or has a different value. Redefining the function at that single point makes it continuous.',
              'عدم الاتصال القابل للإزالة هو فجوة في المنحنى: النهاية موجودة، لكنّ f(a) غير معرّفة أو لها قيمة مختلفة. وإعادة تعريف الدالة عند تلك النقطة وحدها تجعلها متصلة.',
            ),
            L(
              'A jump discontinuity occurs when the left-hand and right-hand limits both exist but are different, as often happens in piecewise functions.',
              'يحدث عدم الاتصال القفزي عندما تكون النهايتان من اليمين ومن اليسار موجودتين لكنهما مختلفتان، وهذا شائع في الدوال المتشعّبة.',
            ),
            L(
              'Polynomials are continuous everywhere, and rational functions are continuous wherever the denominator is not zero. Sums, products and compositions of continuous functions are also continuous.',
              'كثيرات الحدود متصلة عند كلّ عدد حقيقي، والدوال النسبية متصلة حيثما كان المقام لا يساوي صفراً. ومجموع الدوال المتصلة وحاصل ضربها وتركيبها دوال متصلة أيضاً.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-math-2',
      title: L('Derivatives', 'المشتقات'),
      assessmentId: 'as-math-2',
      lessons: [
        {
          id: 'l-math-04',
          title: L('The Derivative as a Rate of Change', 'المشتقة بوصفها معدّل تغيّر'),
          kind: 'video',
          durationSec: 510,
          summary: L(
            'From the slope of a secant line to the slope of the tangent: the definition of the derivative.',
            'من ميل القاطع إلى ميل المماس: تعريف المشتقة.',
          ),
          points: [
            L(
              'The average rate of change of f between x and x + h is the slope of the secant line: [f(x + h) − f(x)] / h.',
              'متوسط معدّل تغيّر الدالة f بين x و x + h هو ميل القاطع: [f(x + h) − f(x)] / h.',
            ),
            L(
              'The derivative f′(x) is the limit of that slope as h approaches 0. It gives the instantaneous rate of change and the slope of the tangent line at x.',
              'المشتقة f′(x) هي نهاية هذا الميل عندما تقترب h من الصفر. وهي تعطي معدّل التغيّر اللحظي وميل المماس للمنحنى عند x.',
            ),
            L(
              'Applying the definition to f(x) = x², the difference quotient simplifies to 2x + h, so f′(x) = 2x.',
              'بتطبيق التعريف على f(x) = x² يُختصر المقدار إلى 2x + h، ومن ثَمّ f′(x) = 2x.',
            ),
            L(
              'If s(t) is the position of an object, then s′(t) is its velocity. A positive derivative means the quantity is increasing; a negative derivative means it is decreasing.',
              'إذا كانت s(t) تمثّل موقع جسم فإنّ s′(t) هي سرعته المتجهة. والمشتقة الموجبة تعني أنّ الكمية تتزايد، والسالبة تعني أنها تتناقص.',
            ),
          ],
        },
        {
          id: 'l-math-05',
          title: L('Differentiation Rules: Power, Product and Quotient', 'قواعد الاشتقاق: القوة والضرب والقسمة'),
          kind: 'video',
          durationSec: 600,
          summary: L(
            'The rules that let us differentiate most algebraic functions without going back to the definition.',
            'القواعد التي تمكّننا من اشتقاق معظم الدوال الجبرية دون الرجوع إلى التعريف.',
          ),
          points: [
            L(
              'Power rule: the derivative of xⁿ is n·xⁿ⁻¹. The derivative of a constant is 0, and a constant multiplying a function stays in front.',
              'قاعدة القوة: مشتقة xⁿ هي n·xⁿ⁻¹. ومشتقة الثابت تساوي صفراً، والثابت المضروب في دالة يبقى كما هو.',
            ),
            L(
              'A polynomial is differentiated term by term: if f(x) = 3x² − 4x + 7, then f′(x) = 6x − 4.',
              'تُشتقّ كثيرة الحدود حدّاً حدّاً: إذا كانت f(x) = 3x² − 4x + 7 فإنّ f′(x) = 6x − 4.',
            ),
            L(
              'Product rule: (f·g)′ = f′·g + f·g′. For x²·sin x this gives 2x·sin x + x²·cos x; it is not simply the product of the two derivatives.',
              'قاعدة الضرب: (f·g)′ = f′·g + f·g′. فمشتقة x²·sin x هي 2x·sin x + x²·cos x، وليست حاصل ضرب المشتقتين.',
            ),
            L(
              'Quotient rule: (f/g)′ = (f′·g − f·g′) / g². The order in the numerator matters, so always start with the derivative of the top.',
              'قاعدة القسمة: (f/g)′ = (f′·g − f·g′) / g². والترتيب في البسط مهمّ، فابدأ دائماً بمشتقة البسط.',
            ),
          ],
        },
        {
          id: 'l-math-06',
          title: L('The Chain Rule', 'قاعدة السلسلة'),
          kind: 'video',
          durationSec: 560,
          summary: L(
            'How to differentiate a function inside another function.',
            'كيف نشتقّ دالة مركّبة من دالة داخل دالة أخرى.',
          ),
          points: [
            L(
              'A composite function has one function inside another, like (2x + 1)³, where 2x + 1 is the inside function and cubing is the outside function.',
              'الدالة المركّبة دالةٌ داخل دالة أخرى، مثل (2x + 1)³، حيث 2x + 1 هي الدالة الداخلية والتكعيب هو الدالة الخارجية.',
            ),
            L(
              'Chain rule: differentiate the outside function, keep the inside unchanged, then multiply by the derivative of the inside: [f(g(x))]′ = f′(g(x))·g′(x).',
              'قاعدة السلسلة: نشتقّ الدالة الخارجية مع إبقاء الداخلية كما هي، ثم نضرب في مشتقة الداخلية: [f(g(x))]′ = f′(g(x))·g′(x).',
            ),
            L(
              'For (2x + 1)³ the derivative is 3(2x + 1)²·2 = 6(2x + 1)². Forgetting the factor 2 is the most common mistake.',
              'مشتقة (2x + 1)³ هي 3(2x + 1)²·2 = 6(2x + 1)². ونسيان الضرب في 2 هو أكثر الأخطاء شيوعاً.',
            ),
            L(
              'The same rule gives the derivative of sin(3x) as 3cos(3x) and of e^(2x) as 2e^(2x). It can be combined with the product and quotient rules.',
              'وبالقاعدة نفسها تكون مشتقة sin(3x) هي 3cos(3x) ومشتقة e^(2x) هي 2e^(2x). ويمكن الجمع بينها وبين قاعدتي الضرب والقسمة.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-math-3',
      title: L('Applications of Derivatives', 'تطبيقات المشتقات'),
      assessmentId: 'as-math-3',
      lessons: [
        {
          id: 'l-math-07',
          title: L('Increasing, Decreasing and Critical Points', 'التزايد والتناقص والنقاط الحرجة'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'Reading the behaviour of a function from the sign of its first derivative.',
            'قراءة سلوك الدالة من إشارة مشتقتها الأولى.',
          ),
          points: [
            L(
              'If f′(x) > 0 on an interval, f is increasing there; if f′(x) < 0, f is decreasing.',
              'إذا كانت f′(x) > 0 على فترة فالدالة متزايدة عليها، وإذا كانت f′(x) < 0 فالدالة متناقصة.',
            ),
            L(
              'A critical point is a value in the domain where f′(x) = 0 or f′(x) does not exist. Local maxima and minima can occur only at critical points.',
              'النقطة الحرجة قيمةٌ في مجال الدالة تكون عندها f′(x) = 0 أو تكون المشتقة غير موجودة. ولا تقع القيم العظمى والصغرى المحلية إلا عند نقاط حرجة.',
            ),
            L(
              'First derivative test: if f′ changes from positive to negative at c, f has a local maximum at c; from negative to positive, a local minimum. If the sign does not change, c is neither.',
              'اختبار المشتقة الأولى: إذا تغيّرت إشارة f′ عند c من موجبة إلى سالبة فللدالة قيمة عظمى محلية عند c، ومن سالبة إلى موجبة فلها قيمة صغرى محلية. وإذا لم تتغيّر الإشارة فلا هذه ولا تلك.',
            ),
            L(
              'For f(x) = x³ − 3x, f′(x) = 3x² − 3 is zero at x = −1 and x = 1. A sign chart shows a local maximum at x = −1 and a local minimum at x = 1.',
              'في الدالة f(x) = x³ − 3x تكون f′(x) = 3x² − 3 صفراً عند x = −1 و x = 1. ويبيّن جدول الإشارات وجود قيمة عظمى محلية عند x = −1 وقيمة صغرى محلية عند x = 1.',
            ),
          ],
        },
        {
          id: 'l-math-08',
          title: L('Maxima, Minima and the Second Derivative Test', 'القيم العظمى والصغرى واختبار المشتقة الثانية'),
          kind: 'video',
          durationSec: 600,
          summary: L(
            'Using concavity and the second derivative to classify critical points and find absolute extrema.',
            'استخدام التقعّر والمشتقة الثانية في تصنيف النقاط الحرجة وإيجاد القيم القصوى المطلقة.',
          ),
          points: [
            L(
              'The second derivative f″ measures how the slope is changing. Where f″(x) > 0 the graph is concave up; where f″(x) < 0 it is concave down.',
              'تقيس المشتقة الثانية f″ كيف يتغيّر الميل. فحيث f″(x) > 0 يكون المنحنى مقعّراً إلى الأعلى، وحيث f″(x) < 0 يكون مقعّراً إلى الأسفل.',
            ),
            L(
              'Second derivative test: if f′(c) = 0 and f″(c) > 0, f has a local minimum at c; if f″(c) < 0, a local maximum. If f″(c) = 0 the test is inconclusive.',
              'اختبار المشتقة الثانية: إذا كانت f′(c) = 0 و f″(c) > 0 فللدالة قيمة صغرى محلية عند c، وإذا كانت f″(c) < 0 فلها قيمة عظمى محلية. أما إذا كانت f″(c) = 0 فالاختبار لا يحسم.',
            ),
            L(
              'An inflection point is where the concavity changes. For f(x) = x³, f″(x) = 6x changes sign at x = 0, so (0, 0) is an inflection point even though f′(0) = 0.',
              'نقطة الانعطاف هي النقطة التي يتغيّر عندها اتجاه التقعّر. ففي f(x) = x³ تغيّر f″(x) = 6x إشارتها عند x = 0، فتكون (0, 0) نقطة انعطاف مع أنّ f′(0) = 0.',
            ),
            L(
              'To find the absolute maximum and minimum on a closed interval [a, b], evaluate f at the critical points inside the interval and at both endpoints, then compare the values.',
              'لإيجاد القيمتين العظمى والصغرى المطلقتين على فترة مغلقة [a, b] نحسب قيم f عند النقاط الحرجة داخل الفترة وعند طرفيها، ثم نقارن بين القيم.',
            ),
          ],
        },
        {
          id: 'l-math-09',
          title: L('Optimization Problems', 'مسائل تطبيقية على القيم القصوى'),
          kind: 'video',
          durationSec: 720,
          summary: L(
            'A step-by-step method for turning a word problem into a function and finding its best value.',
            'طريقة منظّمة لتحويل المسألة اللفظية إلى دالة وإيجاد أفضل قيمة لها.',
          ),
          points: [
            L(
              'Optimization means finding the largest or smallest value of a quantity under a condition. Start by drawing a diagram, naming the variables and writing down what must be maximised or minimised.',
              'المقصود بمسائل القيم القصوى إيجاد أكبر قيمة أو أصغر قيمة لكمية ما تحت شرط معيّن. ابدأ برسم توضيحي وتسمية المتغيّرات وتحديد الكمية المطلوب جعلها أكبر ما يمكن أو أصغر ما يمكن.',
            ),
            L(
              'Use the given condition to write that quantity as a function of one variable. For a rectangle with perimeter 40 m and length x, the width is 20 − x, so the area is A(x) = x(20 − x).',
              'استخدم الشرط المعطى لكتابة الكمية دالةً في متغيّر واحد. ففي مستطيل محيطه 40 m وطوله x يكون العرض 20 − x، فتكون المساحة A(x) = x(20 − x).',
            ),
            L(
              'Differentiate, set the derivative equal to zero and solve: A′(x) = 20 − 2x = 0 gives x = 10, so the largest area is 100 m², and the rectangle is a square.',
              'اشتقّ الدالة وساوِ المشتقة بالصفر ثم حُلّ المعادلة: A′(x) = 20 − 2x = 0 تعطي x = 10، فأكبر مساحة ممكنة هي 100 m²، ويكون المستطيل مربّعاً.',
            ),
            L(
              'Always confirm the result with the second derivative or by checking the endpoints, and state the final answer with units in the words of the question.',
              'تحقّق دائماً من النتيجة باختبار المشتقة الثانية أو بفحص طرفي الفترة، واكتب الإجابة النهائية بوحداتها وبصيغة تجيب عن سؤال المسألة.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-math-4',
      title: L('Integrals', 'التكامل'),
      assessmentId: 'as-math-4',
      lessons: [
        {
          id: 'l-math-10',
          title: L('Antiderivatives and the Indefinite Integral', 'الدالة الأصلية والتكامل غير المحدود'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'Integration as the reverse of differentiation, and the basic integration rules.',
            'التكامل بوصفه عملية عكسية للاشتقاق، وقواعد التكامل الأساسية.',
          ),
          points: [
            L(
              'An antiderivative of f is a function F whose derivative is f. Because the derivative of a constant is zero, every antiderivative has the form F(x) + C.',
              'الدالة الأصلية للدالة f هي دالة F مشتقتها f. ولأنّ مشتقة الثابت صفر، فإنّ كلّ دالة أصلية تُكتب على الصورة F(x) + C.',
            ),
            L(
              'Power rule for integration: ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C for n ≠ −1. For n = −1, ∫(1/x) dx = ln|x| + C.',
              'قاعدة القوة في التكامل: ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C عندما n ≠ −1. أما عندما n = −1 فإنّ ∫(1/x) dx = ln|x| + C.',
            ),
            L(
              'Integration is linear: a constant can be taken outside the integral and a sum is integrated term by term, so ∫(4x³ − 2x) dx = x⁴ − x² + C.',
              'التكامل عملية خطّية: يُخرَج الثابت خارج التكامل ويُكامَل المجموع حدّاً حدّاً، فيكون ∫(4x³ − 2x) dx = x⁴ − x² + C.',
            ),
            L(
              'Basic results worth memorising: ∫cos x dx = sin x + C, ∫sin x dx = −cos x + C and ∫eˣ dx = eˣ + C. You can check any answer by differentiating it.',
              'نتائج أساسية يحسن حفظها: ∫cos x dx = sin x + C و ∫sin x dx = −cos x + C و ∫eˣ dx = eˣ + C. ويمكنك التحقّق من أيّ إجابة باشتقاقها.',
            ),
          ],
        },
        {
          id: 'l-math-11',
          title: L('The Definite Integral and the Fundamental Theorem', 'التكامل المحدود والنظرية الأساسية في التفاضل والتكامل'),
          kind: 'video',
          durationSec: 660,
          summary: L(
            'What a definite integral measures and how antiderivatives let us evaluate it.',
            'ما الذي يقيسه التكامل المحدود، وكيف نحسبه باستخدام الدالة الأصلية.',
          ),
          points: [
            L(
              'The definite integral of f from a to b is a number: the limit of sums of thin rectangles, measuring the net area between the curve and the x-axis from a to b.',
              'التكامل المحدود للدالة f من a إلى b عددٌ: هو نهاية مجاميع مساحات مستطيلات رفيعة، ويقيس المساحة الصافية بين المنحنى ومحور x من a إلى b.',
            ),
            L(
              'Fundamental Theorem of Calculus: if F is an antiderivative of f, then the integral of f from a to b equals F(b) − F(a). No constant C is needed because it cancels.',
              'النظرية الأساسية في التفاضل والتكامل: إذا كانت F دالة أصلية للدالة f فإنّ تكامل f من a إلى b يساوي F(b) − F(a). ولا حاجة إلى الثابت C لأنه يُختصر.',
            ),
            L(
              'Example: the integral of 3x² from 0 to 2 is [x³] evaluated from 0 to 2, which is 8 − 0 = 8.',
              'مثال: تكامل 3x² من 0 إلى 2 هو [x³] محسوبةً من 0 إلى 2، أي 8 − 0 = 8.',
            ),
            L(
              'Swapping the limits changes the sign of the integral, and an integral over [a, b] can be split at any point c between a and b.',
              'تبديل حدَّي التكامل يغيّر إشارته، ويمكن تجزئة التكامل على [a, b] عند أيّ نقطة c تقع بين a و b.',
            ),
          ],
        },
        {
          id: 'l-math-12',
          title: L('Area Under a Curve', 'المساحة تحت المنحنى'),
          kind: 'reading',
          durationSec: 480,
          summary: L(
            'Using definite integrals to find areas under a curve and between two curves.',
            'استخدام التكامل المحدود في إيجاد المساحة تحت منحنى والمساحة المحصورة بين منحنيين.',
          ),
          points: [
            L(
              'When f(x) ≥ 0 on [a, b], the area between the curve and the x-axis equals the integral of f from a to b. For y = 2x + 1 from 0 to 3, the area is [x² + x] from 0 to 3 = 12 square units.',
              'إذا كانت f(x) ≥ 0 على [a, b] فإنّ المساحة بين المنحنى ومحور x تساوي تكامل f من a إلى b. ففي y = 2x + 1 من 0 إلى 3 تكون المساحة [x² + x] من 0 إلى 3 = 12 وحدة مربّعة.',
            ),
            L(
              'Where the curve lies below the x-axis the integral is negative. To find a total area, split the interval at the x-intercepts and add the absolute values of the parts.',
              'حيث يقع المنحنى تحت محور x يكون التكامل سالباً. ولإيجاد المساحة الكلّية نجزّئ الفترة عند نقاط تقاطع المنحنى مع محور x ونجمع القيم المطلقة للأجزاء.',
            ),
            L(
              'The area between two curves is the integral of the upper function minus the lower function, taken between their points of intersection.',
              'المساحة المحصورة بين منحنيين هي تكامل الفرق بين الدالة العليا والدالة السفلى بين نقطتَي تقاطعهما.',
            ),
            L(
              'Example: y = x and y = x² intersect at x = 0 and x = 1. The area between them is the integral of (x − x²) from 0 to 1, which is 1/2 − 1/3 = 1/6.',
              'مثال: يتقاطع y = x و y = x² عند x = 0 و x = 1. والمساحة بينهما هي تكامل (x − x²) من 0 إلى 1، أي 1/2 − 1/3 = 1/6.',
            ),
          ],
        },
      ],
    },
  ],
};

const phys: CourseSeed = {
  id: 'c-phys',
  code: 'PHYS-302',
  title: L('Physics: Electricity & Magnetism', 'الفيزياء: الكهرباء والمغناطيسية'),
  subject: 'physics',
  category: 'science',
  level: 'intermediate',
  description: L(
    'From static charges to working circuits and magnetic fields, this course builds the electricity and magnetism unit of the Grade 12 physics curriculum. It includes an interactive circuit lesson and a virtual lab activity.',
    'من الشحنات الساكنة إلى الدارات الكهربائية والمجالات المغناطيسية، تغطّي هذه المادة موضوعات الكهرباء والمغناطيسية في منهاج فيزياء الصف الثاني عشر. وتتضمّن درساً تفاعليّاً عن الدارة الكهربائية ونشاطاً في المختبر الافتراضي.',
  ),
  objectives: [
    L('Apply Coulomb’s law and describe electric fields using field lines.', 'تطبيق قانون كولوم ووصف المجال الكهربائي باستخدام خطوط المجال.'),
    L('Relate current, voltage and resistance using Ohm’s law.', 'ربط التيار والجهد والمقاومة باستخدام قانون أوم.'),
    L('Analyse series and parallel circuits and calculate electrical power.', 'تحليل دارات التوالي والتوازي وحساب القدرة الكهربائية.'),
    L('Explain magnetic forces and electromagnetic induction.', 'تفسير القوى المغناطيسية وظاهرة الحثّ الكهرومغناطيسي.'),
  ],
  teacherId: 't-phys',
  estimatedHours: 10,
  learnersCount: 26,
  certificateId: 'cert-phys',
  handsOn: {
    title: L('Measure current and voltage in a virtual circuit', 'قياس التيار والجهد في دارة افتراضية'),
    description: L(
      'Build a simple series circuit in the virtual lab, take readings with an ammeter and a voltmeter, and check them against Ohm’s law.',
      'ابنِ دارة توالٍ بسيطة في المختبر الافتراضي، وخذ قراءتَي الأميتر والفولتميتر، ثم تحقّق منهما باستخدام قانون أوم.',
    ),
    estimatedMin: 20,
    steps: [
      { id: 'hs-phys-1', text: L('Open the virtual lab and connect a 6 V battery, a switch and a 12 Ω resistor in series.', 'افتح المختبر الافتراضي ووصِّل بطارية 6 V ومفتاحاً ومقاومة 12 Ω على التوالي.') },
      { id: 'hs-phys-2', text: L('Connect an ammeter in series with the resistor and a voltmeter in parallel across it.', 'وصِّل الأميتر على التوالي مع المقاومة، والفولتميتر على التوازي بين طرفيها.') },
      { id: 'hs-phys-3', text: L('Close the switch, record the current and the voltage, and check that they satisfy V = I·R.', 'أغلق المفتاح وسجِّل قراءتَي التيار والجهد، وتحقّق من أنهما تحقّقان العلاقة V = I·R.') },
      { id: 'hs-phys-4', text: L('Replace the resistor with a 24 Ω one, repeat the readings and describe how the current changes.', 'ضع مقاومة مقدارها 24 Ω مكان المقاومة الأولى، وأعد أخذ القراءات، ثم صِف كيف تغيّر التيار.') },
    ],
  },
  chapters: [
    {
      id: 'ch-phys-1',
      title: L('Electric Fields', 'المجال الكهربائي'),
      assessmentId: 'as-phys-1',
      lessons: [
        {
          id: 'l-phys-01',
          title: L('Electric Charge and Coulomb’s Law', 'الشحنة الكهربائية وقانون كولوم'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'The two kinds of charge and the law that gives the force between them.',
            'نوعا الشحنة الكهربائية والقانون الذي يحدّد القوة المتبادلة بين شحنتين.',
          ),
          points: [
            L(
              'There are two kinds of electric charge, positive and negative. Like charges repel, unlike charges attract, and charge is measured in coulombs (C).',
              'للشحنة الكهربائية نوعان: موجبة وسالبة. الشحنات المتشابهة تتنافر والمختلفة تتجاذب، وتُقاس الشحنة بوحدة الكولوم (C).',
            ),
            L(
              'Charge is conserved: it can move from one object to another, but the total charge of an isolated system does not change. It also comes in whole multiples of e = 1.6 × 10⁻¹⁹ C.',
              'الشحنة محفوظة: يمكن أن تنتقل من جسم إلى آخر، لكنّ الشحنة الكلّية لنظام معزول لا تتغيّر. وهي تأتي دائماً مضاعفات صحيحة للشحنة الأساسية e = 1.6 × 10⁻¹⁹ C.',
            ),
            L(
              'Coulomb’s law: the force between two point charges is F = k·q₁·q₂ / r², where k = 9 × 10⁹ N·m²/C² and r is the distance between the charges.',
              'قانون كولوم: القوة بين شحنتين نقطيتين هي F = k·q₁·q₂ / r²، حيث k = 9 × 10⁹ N·m²/C² و r المسافة بين الشحنتين.',
            ),
            L(
              'Because the force depends on 1/r², doubling the distance reduces the force to one quarter, while doubling one of the charges doubles the force.',
              'ولأنّ القوة تتناسب مع 1/r²، فإنّ مضاعفة المسافة تُنقص القوة إلى الربع، أما مضاعفة إحدى الشحنتين فتضاعف القوة.',
            ),
          ],
        },
        {
          id: 'l-phys-02',
          title: L('The Electric Field and Field Lines', 'المجال الكهربائي وخطوط المجال'),
          kind: 'video',
          durationSec: 510,
          summary: L(
            'How to define, calculate and draw the electric field around charges.',
            'تعريف المجال الكهربائي حول الشحنات وحسابه وتمثيله بالرسم.',
          ),
          points: [
            L(
              'An electric field exists around every charge. Its strength at a point is the force per unit positive test charge, E = F/q, measured in N/C.',
              'ينشأ حول كلّ شحنة مجال كهربائي. وشدّته عند نقطة هي القوة المؤثّرة في وحدة الشحنات الموجبة الموضوعة عندها: E = F/q، وتُقاس بوحدة N/C.',
            ),
            L(
              'For a point charge Q, the field strength at a distance r is E = kQ/r². The field points away from a positive charge and toward a negative charge.',
              'شدّة مجال شحنة نقطية Q على بُعد r منها هي E = kQ/r². ويتّجه المجال مبتعداً عن الشحنة الموجبة ومتّجهاً نحو الشحنة السالبة.',
            ),
            L(
              'Field lines show the direction of the field, and where the lines are closer together the field is stronger. Field lines never cross.',
              'تبيّن خطوط المجال اتجاهه، وحيث تتقارب الخطوط يكون المجال أقوى. وخطوط المجال لا تتقاطع أبداً.',
            ),
            L(
              'Between two parallel, oppositely charged plates the field is uniform: equally spaced parallel lines running from the positive plate to the negative plate.',
              'بين لوحين متوازيين مشحونين بشحنتين مختلفتين يكون المجال منتظماً: خطوط متوازية متساوية الأبعاد تتّجه من اللوح الموجب إلى اللوح السالب.',
            ),
          ],
        },
        {
          id: 'l-phys-03',
          title: L('Electric Potential and Potential Difference', 'الجهد الكهربائي وفرق الجهد'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'Energy per unit charge, the volt, and the link between field and potential.',
            'الطاقة لكلّ وحدة شحنة، ووحدة الفولت، والعلاقة بين المجال والجهد.',
          ),
          points: [
            L(
              'The electric potential at a point is the electric potential energy per unit charge, V = U/q. It is a scalar measured in volts, where 1 V = 1 J/C.',
              'الجهد الكهربائي عند نقطة هو طاقة الوضع الكهربائية لكلّ وحدة شحنة: V = U/q. وهو كمية قياسية تُقاس بالفولت، حيث 1 V = 1 J/C.',
            ),
            L(
              'The potential difference between two points is the work done per unit charge in moving a charge between them: ΔV = W/q.',
              'فرق الجهد بين نقطتين هو الشغل المبذول لكلّ وحدة شحنة عند نقل شحنة بينهما: ΔV = W/q.',
            ),
            L(
              'The electric field points from higher potential to lower potential. In a uniform field E = ΔV/d, so field strength can also be expressed in V/m.',
              'يتّجه المجال الكهربائي من الجهد الأعلى إلى الجهد الأدنى. وفي المجال المنتظم E = ΔV/d، ولذلك يمكن التعبير عن شدّة المجال بوحدة V/m أيضاً.',
            ),
            L(
              'A battery maintains a potential difference between its terminals. This is what pushes charge around a closed circuit.',
              'تحافظ البطارية على فرق جهد بين قطبيها، وهذا ما يدفع الشحنات إلى الحركة في الدارة المغلقة.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-phys-2',
      title: L('Electric Circuits', 'الدارات الكهربائية'),
      assessmentId: 'as-phys-2',
      lessons: [
        {
          id: 'l-phys-04',
          title: L('Current, Resistance and Ohm’s Law', 'التيار والمقاومة وقانون أوم'),
          kind: 'video',
          durationSec: 560,
          summary: L(
            'The three quantities that describe a circuit and the relationship between them.',
            'الكميات الثلاث التي تصف الدارة الكهربائية والعلاقة التي تربط بينها.',
          ),
          points: [
            L(
              'Electric current is the rate of flow of charge, I = Q/t, measured in amperes: 1 A = 1 C/s. Conventional current flows from the positive terminal to the negative terminal.',
              'التيار الكهربائي هو معدّل تدفّق الشحنة: I = Q/t، ويُقاس بالأمبير حيث 1 A = 1 C/s. ويتّجه التيار الاصطلاحي من القطب الموجب إلى القطب السالب.',
            ),
            L(
              'Resistance is the opposition a component offers to current, measured in ohms (Ω). The resistance of a wire increases with its length and decreases as the wire gets thicker.',
              'المقاومة هي ممانعة العنصر لمرور التيار فيه، وتُقاس بالأوم (Ω). وتزداد مقاومة السلك بزيادة طوله وتقلّ بزيادة مساحة مقطعه.',
            ),
            L(
              'Ohm’s law: at constant temperature the current through a conductor is proportional to the voltage across it, V = I·R. A 12 V battery across a 4 Ω resistor drives a current of 3 A.',
              'قانون أوم: عند ثبوت درجة الحرارة يتناسب التيار المارّ في موصل طرديّاً مع فرق الجهد بين طرفيه: V = I·R. فبطارية 12 V موصولة بمقاومة 4 Ω تُمرّ تياراً مقداره 3 A.',
            ),
            L(
              'Electrical power is the rate at which energy is transferred: P = I·V = I²·R. A resistor carrying 2 A with 10 V across it dissipates 20 W.',
              'القدرة الكهربائية هي معدّل تحوّل الطاقة: P = I·V = I²·R. فمقاومة يمرّ فيها تيار 2 A وفرق الجهد بين طرفيها 10 V تستهلك قدرة مقدارها 20 W.',
            ),
          ],
        },
        {
          id: 'l-phys-05',
          title: L('Building a Simple Circuit', 'بناء دارة كهربائية بسيطة'),
          kind: 'interactive',
          interactiveKey: 'circuit',
          durationSec: 420,
          summary: L(
            'Explore how a battery, a switch, a resistor and a bulb work together in one loop.',
            'استكشف كيف تعمل البطارية والمفتاح والمقاومة والمصباح معاً في مسار مغلق واحد.',
          ),
          points: [
            L(
              'The battery is the energy source. Its potential difference pushes charge around the circuit, out of the positive terminal, through the wires and back to the negative terminal.',
              'البطارية مصدر الطاقة في الدارة. ففرق الجهد بين قطبيها يدفع الشحنات لتخرج من القطب الموجب وتمرّ في الأسلاك ثم تعود إلى القطب السالب.',
            ),
            L(
              'The switch controls the path. When it is open the circuit is broken and no current flows; closing it completes the loop and current flows at once.',
              'المفتاح يتحكّم في المسار. فعندما يكون مفتوحاً تنقطع الدارة ولا يمرّ تيار، وعند إغلاقه يكتمل المسار ويمرّ التيار فوراً.',
            ),
            L(
              'The resistor limits the current. By Ohm’s law, a larger resistance gives a smaller current for the same battery voltage, which protects the bulb.',
              'المقاومة تحدّ من شدّة التيار. فبحسب قانون أوم، كلّما زادت المقاومة قلّ التيار عند ثبوت جهد البطارية، وهذا يحمي المصباح من التلف.',
            ),
            L(
              'The bulb converts electrical energy into light and heat. It lights only while current flows through it, and it glows brighter when the current is larger.',
              'المصباح يحوّل الطاقة الكهربائية إلى ضوء وحرارة. وهو لا يضيء إلا عند مرور التيار فيه، ويزداد سطوعه كلّما زاد التيار.',
            ),
          ],
        },
        {
          id: 'l-phys-06',
          title: L('Series and Parallel Circuits', 'التوصيل على التوالي وعلى التوازي'),
          kind: 'video',
          durationSec: 640,
          summary: L(
            'How current, voltage and resistance behave in the two basic ways of connecting components.',
            'كيف يتوزّع التيار والجهد وكيف تُحسب المقاومة المكافئة في طريقتَي التوصيل الأساسيتين.',
          ),
          points: [
            L(
              'In a series circuit there is only one path, so the current is the same through every component and the total resistance is the sum R = R₁ + R₂.',
              'في دارة التوالي مسار واحد فقط، فيكون التيار نفسه في جميع العناصر، وتكون المقاومة المكافئة مجموع المقاومات: R = R₁ + R₂.',
            ),
            L(
              'In a series circuit the battery voltage is shared between the components in proportion to their resistances.',
              'وفي دارة التوالي يتوزّع جهد البطارية على العناصر بنسبة مقاوماتها.',
            ),
            L(
              'In a parallel circuit each branch is connected directly across the supply, so the voltage across every branch is the same and the total current is the sum of the branch currents.',
              'في دارة التوازي يتّصل كلّ فرع مباشرة بطرفَي المصدر، فيكون فرق الجهد متساوياً على جميع الفروع، ويكون التيار الكلّي مجموع تيارات الفروع.',
            ),
            L(
              'For parallel resistors 1/R = 1/R₁ + 1/R₂, so the total is always smaller than the smallest branch: 6 Ω and 3 Ω in parallel give 2 Ω.',
              'في المقاومات الموصولة على التوازي 1/R = 1/R₁ + 1/R₂، فتكون المقاومة المكافئة دائماً أصغر من أصغر مقاومة: 6 Ω و 3 Ω على التوازي تعطيان 2 Ω.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-phys-3',
      title: L('Magnetism', 'المغناطيسية'),
      lessons: [
        {
          id: 'l-phys-07',
          title: L('Magnetic Fields and Forces', 'المجال المغناطيسي والقوة المغناطيسية'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'Where magnetic fields come from and how they act on moving charges and currents.',
            'مصدر المجال المغناطيسي وتأثيره في الشحنات المتحرّكة والتيارات الكهربائية.',
          ),
          points: [
            L(
              'A magnet has a north pole and a south pole: like poles repel and unlike poles attract. Outside the magnet, field lines run from the north pole to the south pole.',
              'للمغناطيس قطبان: شمالي وجنوبي؛ القطبان المتشابهان يتنافران والمختلفان يتجاذبان. وخارج المغناطيس تتّجه خطوط المجال من القطب الشمالي إلى القطب الجنوبي.',
            ),
            L(
              'A current-carrying wire produces a magnetic field in circles around it. The right-hand grip rule gives the direction of the field.',
              'يولّد السلك الذي يمرّ فيه تيار مجالاً مغناطيسيّاً على شكل دوائر حوله، ويُحدَّد اتجاه المجال بقاعدة قبضة اليد اليمنى.',
            ),
            L(
              'A charge moving across a magnetic field experiences a force F = q·v·B·sin θ, perpendicular to both its velocity and the field. A charge moving parallel to the field feels no force.',
              'تتأثّر الشحنة المتحرّكة في مجال مغناطيسي بقوة F = q·v·B·sin θ عمودية على كلٍّ من سرعتها واتجاه المجال. أما الشحنة المتحرّكة بموازاة المجال فلا تتأثّر بقوة.',
            ),
            L(
              'A wire of length L carrying a current I at right angles to a field B experiences a force F = B·I·L. This is the principle behind the electric motor.',
              'يتأثّر سلك طوله L يمرّ فيه تيار I عموديّاً على مجال B بقوة مقدارها F = B·I·L. وعلى هذا المبدأ يعمل المحرّك الكهربائي.',
            ),
          ],
        },
        {
          id: 'l-phys-08',
          title: L('Electromagnetic Induction', 'الحثّ الكهرومغناطيسي'),
          kind: 'video',
          durationSec: 600,
          summary: L(
            'How a changing magnetic field produces a voltage, and why generators and transformers work.',
            'كيف يولّد المجال المغناطيسي المتغيّر قوة دافعة كهربائية، وكيف يعمل المولّد والمحوّل.',
          ),
          points: [
            L(
              'Magnetic flux measures how much magnetic field passes through a loop: Φ = B·A·cos θ, measured in webers (Wb).',
              'يقيس التدفّق المغناطيسي مقدار المجال المغناطيسي الذي يخترق ملفّاً: Φ = B·A·cos θ، ويُقاس بوحدة الويبر (Wb).',
            ),
            L(
              'Faraday’s law: a changing magnetic flux through a coil induces an emf. Its magnitude equals the number of turns multiplied by the rate of change of flux.',
              'قانون فاراداي: تغيّر التدفّق المغناطيسي عبر ملفّ يولّد فيه قوة دافعة كهربائية حثّية، مقدارها يساوي عدد اللفّات مضروباً في معدّل تغيّر التدفّق.',
            ),
            L(
              'Lenz’s law: the induced current flows in the direction that opposes the change in flux that produced it. This is a consequence of the conservation of energy.',
              'قانون لنز: يكون اتجاه التيار الحثّي بحيث يقاوم التغيّر في التدفّق الذي سبّبه. وهذا نتيجة لقانون حفظ الطاقة.',
            ),
            L(
              'Generators use induction to convert mechanical energy into electrical energy, and transformers use it to step alternating voltages up or down.',
              'يعتمد المولّد الكهربائي على الحثّ في تحويل الطاقة الحركية إلى طاقة كهربائية، ويعتمد عليه المحوّل في رفع الجهد المتردّد أو خفضه.',
            ),
          ],
        },
      ],
    },
  ],
};

const chem: CourseSeed = {
  id: 'c-chem',
  code: 'CHEM-303',
  title: L('Organic Chemistry Essentials', 'أساسيات الكيمياء العضوية'),
  subject: 'chemistry',
  category: 'science',
  level: 'intermediate',
  description: L(
    'An introduction to the chemistry of carbon compounds: the hydrocarbon families and the main functional groups. You will learn to name compounds, recognise their structures and predict how they react.',
    'مدخل إلى كيمياء مركّبات الكربون: عائلات الهيدروكربونات وأهمّ المجموعات الوظيفية. ستتعلّم تسمية المركّبات وتمييز صيغها البنائية وتوقّع تفاعلاتها.',
  ),
  objectives: [
    L('Distinguish alkanes, alkenes and alkynes by formula and bonding.', 'التمييز بين الألكانات والألكينات والألكاينات من حيث الصيغة ونوع الروابط.'),
    L('Name simple straight-chain and branched hydrocarbons using IUPAC rules.', 'تسمية الهيدروكربونات البسيطة ذات السلاسل المستقيمة والمتفرّعة وفق نظام الأيوباك.'),
    L('Identify the main functional groups and the families they define.', 'تعرّف المجموعات الوظيفية الرئيسة والعائلات التي تميّزها.'),
    L('Describe typical reactions such as combustion, addition and esterification.', 'وصف تفاعلات نموذجية مثل الاحتراق والإضافة والأسترة.'),
  ],
  teacherId: 't-chem',
  estimatedHours: 8,
  learnersCount: 24,
  certificateId: 'cert-chem',
  chapters: [
    {
      id: 'ch-chem-1',
      title: L('Hydrocarbons', 'الهيدروكربونات'),
      assessmentId: 'as-chem-1',
      lessons: [
        {
          id: 'l-chem-01',
          title: L('Organic Compounds and Alkanes', 'المركّبات العضوية والألكانات'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'Why carbon forms so many compounds, and the simplest family of hydrocarbons.',
            'لماذا يكوّن الكربون هذا العدد الهائل من المركّبات، وأبسط عائلات الهيدروكربونات.',
          ),
          points: [
            L(
              'Organic chemistry is the study of carbon compounds. Carbon forms four covalent bonds and can bond to itself in chains, branches and rings, which explains the huge number of organic compounds.',
              'الكيمياء العضوية هي دراسة مركّبات الكربون. تكوّن ذرّة الكربون أربع روابط تساهمية وترتبط بذرّات كربون أخرى في سلاسل وتفرّعات وحلقات، وهذا يفسّر العدد الهائل للمركّبات العضوية.',
            ),
            L(
              'Hydrocarbons contain only carbon and hydrogen. Alkanes are saturated hydrocarbons: every carbon–carbon bond is a single bond, and their general formula is CₙH₂ₙ₊₂.',
              'الهيدروكربونات مركّبات تتكوّن من الكربون والهيدروجين فقط. والألكانات هيدروكربونات مشبعة: جميع الروابط بين ذرّات الكربون فيها أحادية، وصيغتها العامة CₙH₂ₙ₊₂.',
            ),
            L(
              'The first four alkanes are methane CH₄, ethane C₂H₆, propane C₃H₈ and butane C₄H₁₀. Each member differs from the next by a CH₂ group, forming a homologous series.',
              'أول أربعة ألكانات هي الميثان CH₄ والإيثان C₂H₆ والبروبان C₃H₈ والبيوتان C₄H₁₀. ويختلف كلّ مركّب عمّا يليه بمجموعة CH₂، فتكوّن معاً سلسلة متجانسة.',
            ),
            L(
              'Alkanes are fairly unreactive but burn well. Complete combustion in plenty of oxygen produces carbon dioxide and water and releases energy.',
              'الألكانات قليلة النشاط الكيميائي لكنها تحترق بسهولة. وينتج عن احتراقها التامّ في وفرة من الأكسجين ثاني أكسيد الكربون والماء مع انطلاق طاقة.',
            ),
          ],
        },
        {
          id: 'l-chem-02',
          title: L('Alkenes and Alkynes', 'الألكينات والألكاينات'),
          kind: 'video',
          durationSec: 520,
          summary: L(
            'Unsaturated hydrocarbons, their formulas and the test that tells them apart from alkanes.',
            'الهيدروكربونات غير المشبعة وصيغها العامة والكشف الذي يميّزها من الألكانات.',
          ),
          points: [
            L(
              'Alkenes are unsaturated hydrocarbons that contain at least one C=C double bond. With one double bond their general formula is CₙH₂ₙ, and the simplest is ethene, C₂H₄.',
              'الألكينات هيدروكربونات غير مشبعة تحتوي على رابطة ثنائية C=C واحدة على الأقلّ. وصيغتها العامة عند وجود رابطة ثنائية واحدة CₙH₂ₙ، وأبسطها الإيثين C₂H₄.',
            ),
            L(
              'Alkynes contain a C≡C triple bond and have the general formula CₙH₂ₙ₋₂. The simplest alkyne is ethyne, C₂H₂.',
              'تحتوي الألكاينات على رابطة ثلاثية C≡C وصيغتها العامة CₙH₂ₙ₋₂. وأبسطها الإيثاين C₂H₂.',
            ),
            L(
              'The double bond makes alkenes more reactive than alkanes. They undergo addition reactions, in which atoms add across the double bond.',
              'تجعل الرابطة الثنائية الألكينات أنشط من الألكانات، فهي تدخل في تفاعلات الإضافة التي تُضاف فيها ذرّات إلى ذرّتَي كربون الرابطة الثنائية.',
            ),
            L(
              'Bromine water is a test for unsaturation: an alkene quickly turns orange bromine water colourless, while an alkane leaves it unchanged.',
              'يُستخدم ماء البروم للكشف عن عدم التشبّع: فالألكين يزيل اللون البرتقالي لماء البروم بسرعة، أما الألكان فلا يغيّر لونه.',
            ),
          ],
        },
        {
          id: 'l-chem-03',
          title: L('Naming Hydrocarbons and Isomers', 'تسمية الهيدروكربونات والمتشكّلات'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'The IUPAC rules for naming straight and branched chains, and what structural isomers are.',
            'قواعد نظام الأيوباك لتسمية السلاسل المستقيمة والمتفرّعة، ومفهوم المتشكّلات البنائية.',
          ),
          points: [
            L(
              'An IUPAC name starts with a prefix for the number of carbon atoms in the longest chain: meth- 1, eth- 2, prop- 3, but- 4, pent- 5, hex- 6.',
              'يبدأ الاسم في نظام الأيوباك بمقطع يدلّ على عدد ذرّات الكربون في أطول سلسلة: ميث 1، إيث 2، بروب 3، بيوت 4، بنت 5، هكس 6.',
            ),
            L(
              'The ending shows the family: -ane for single bonds only, -ene for a double bond and -yne for a triple bond.',
              'تدلّ نهاية الاسم على العائلة: «ان» للروابط الأحادية فقط، و«ين» لوجود رابطة ثنائية، و«اين» لوجود رابطة ثلاثية.',
            ),
            L(
              'Branches are named as alkyl groups such as methyl (–CH₃). Number the main chain from the end that gives the branch the lowest number, as in 2-methylbutane.',
              'تُسمّى التفرّعات مجموعات ألكيل مثل الميثيل (–CH₃). وتُرقَّم السلسلة الرئيسة من الطرف الأقرب إلى التفرّع ليأخذ أصغر رقم ممكن، كما في 2-ميثيل بيوتان.',
            ),
            L(
              'Structural isomers have the same molecular formula but different structures. Butane and 2-methylpropane are both C₄H₁₀.',
              'المتشكّلات البنائية مركّبات لها الصيغة الجزيئية نفسها لكنها تختلف في الصيغة البنائية. فالبيوتان و2-ميثيل بروبان لهما الصيغة C₄H₁₀.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-chem-2',
      title: L('Functional Groups', 'المجموعات الوظيفية'),
      lessons: [
        {
          id: 'l-chem-04',
          title: L('Alcohols', 'الكحولات'),
          kind: 'video',
          durationSec: 500,
          summary: L(
            'What a functional group is, and the properties the –OH group gives to alcohols.',
            'مفهوم المجموعة الوظيفية، والخصائص التي تُكسبها مجموعة –OH للكحولات.',
          ),
          points: [
            L(
              'A functional group is the atom or group of atoms that gives a family of organic compounds its characteristic properties.',
              'المجموعة الوظيفية ذرّة أو مجموعة ذرّات تُكسب عائلة من المركّبات العضوية خصائصها المميّزة.',
            ),
            L(
              'Alcohols contain the hydroxyl group –OH and their names end in -ol, as in methanol CH₃OH and ethanol C₂H₅OH.',
              'تحتوي الكحولات على مجموعة الهيدروكسيل –OH وتنتهي أسماؤها بالمقطع «ول»، مثل الميثانول CH₃OH والإيثانول C₂H₅OH.',
            ),
            L(
              'The –OH group forms hydrogen bonds, so small alcohols have higher boiling points than alkanes of similar size and mix well with water.',
              'تكوّن مجموعة –OH روابط هيدروجينية، ولذلك تكون درجات غليان الكحولات الصغيرة أعلى من درجات غليان الألكانات المقاربة لها في الحجم، وتمتزج جيداً بالماء.',
            ),
            L(
              'Alcohols burn to form carbon dioxide and water, and primary alcohols such as ethanol can be oxidised to carboxylic acids.',
              'تحترق الكحولات مكوّنةً ثاني أكسيد الكربون والماء، ويمكن أكسدة الكحولات الأولية مثل الإيثانول إلى حموض كربوكسيلية.',
            ),
          ],
        },
        {
          id: 'l-chem-05',
          title: L('Carboxylic Acids and Esters', 'الحموض الكربوكسيلية والإسترات'),
          kind: 'video',
          durationSec: 560,
          summary: L(
            'The –COOH group, weak acidity, and how acids and alcohols combine to make esters.',
            'مجموعة –COOH والحموض الضعيفة، وكيف يتفاعل الحمض مع الكحول لتكوين الإستر.',
          ),
          points: [
            L(
              'Carboxylic acids contain the carboxyl group –COOH and their names end in -oic acid. Ethanoic acid, CH₃COOH, is the acid in vinegar.',
              'تحتوي الحموض الكربوكسيلية على مجموعة الكربوكسيل –COOH وتنتهي أسماؤها بالمقطع «ويك». وحمض الإيثانويك CH₃COOH هو الحمض الموجود في الخلّ.',
            ),
            L(
              'They are weak acids: only partly ionised in water, yet they react with carbonates to release carbon dioxide and with bases to form salts.',
              'وهي حموض ضعيفة تتأيّن جزئيّاً في الماء، لكنها تتفاعل مع الكربونات فينطلق ثاني أكسيد الكربون، ومع القواعد فتتكوّن أملاح.',
            ),
            L(
              'An ester forms when a carboxylic acid reacts with an alcohol in the presence of an acid catalyst; water is the other product. The reaction is called esterification.',
              'يتكوّن الإستر عند تفاعل حمض كربوكسيلي مع كحول بوجود حمض عاملاً مساعداً، وينتج الماء أيضاً. ويُسمّى هذا التفاعل الأسترة.',
            ),
            L(
              'Ethanoic acid and ethanol give ethyl ethanoate. Esters contain the –COO– group, often smell fruity and are used in flavourings and perfumes.',
              'يتفاعل حمض الإيثانويك مع الإيثانول فينتج إيثانوات الإيثيل. وتحتوي الإسترات على المجموعة –COO–، ولكثير منها روائح فاكهية، وتُستخدم في المنكّهات والعطور.',
            ),
          ],
        },
        {
          id: 'l-chem-06',
          title: L('Recognising Functional Groups', 'تمييز المجموعات الوظيفية'),
          kind: 'reading',
          durationSec: 420,
          summary: L(
            'A reference guide to aldehydes, ketones and amines and to classifying any organic molecule.',
            'دليل مرجعي للألدهيدات والكيتونات والأمينات ولتصنيف أيّ مركّب عضوي.',
          ),
          points: [
            L(
              'Aldehydes and ketones both contain the carbonyl group C=O. In an aldehyde it is at the end of the chain (–CHO); in a ketone it lies between two carbon atoms.',
              'تحتوي الألدهيدات والكيتونات على مجموعة الكربونيل C=O. وتقع هذه المجموعة في الألدهيد عند طرف السلسلة (–CHO)، وفي الكيتون بين ذرّتَي كربون.',
            ),
            L(
              'Amines contain nitrogen, for example in the –NH₂ group. They are related to ammonia and behave as weak bases.',
              'تحتوي الأمينات على النيتروجين، كما في المجموعة –NH₂. وهي مشتقّة من الأمونيا وتسلك سلوك القواعد الضعيفة.',
            ),
            L(
              'To classify a compound, find the functional group first: –OH alcohol, –COOH carboxylic acid, –COO– ester, C=C alkene.',
              'لتصنيف مركّب عضوي ابحث أولاً عن المجموعة الوظيفية: –OH كحول، –COOH حمض كربوكسيلي، –COO– إستر، C=C ألكين.',
            ),
            L(
              'Compounds with the same functional group react in similar ways, so recognising the group lets you predict the reactions of a molecule you have never seen before.',
              'المركّبات التي تحمل المجموعة الوظيفية نفسها تتشابه في تفاعلاتها، ولذلك يمكّنك تمييز المجموعة من توقّع تفاعلات مركّب لم تدرسه من قبل.',
            ),
          ],
        },
      ],
    },
  ],
};

const bio: CourseSeed = {
  id: 'c-bio',
  code: 'BIO-304',
  title: L('Genetics & Heredity', 'الوراثة وعلم الجينات'),
  subject: 'biology',
  category: 'science',
  level: 'beginner',
  description: L(
    'How traits pass from parents to offspring, from the structure of DNA to Mendel’s laws and sex-linked inheritance. The course ends with a final exam on crosses and pedigrees.',
    'كيف تنتقل الصفات من الآباء إلى الأبناء، من تركيب DNA إلى قانونَي مندل والوراثة المرتبطة بالجنس. وتُختتم المادة باختبار نهائي في التزاوجات الوراثية وسجلّات النسب.',
  ),
  objectives: [
    L('Describe the relationship between DNA, genes, alleles and chromosomes.', 'وصف العلاقة بين DNA والجينات والأليلات والكروموسومات.'),
    L('Use Punnett squares to predict genotype and phenotype ratios.', 'استخدام مربّع بانيت في توقّع نسب الطرز الجينية والطرز الشكلية.'),
    L('Explain dominant, recessive and sex-linked patterns of inheritance.', 'تفسير أنماط الوراثة السائدة والمتنحّية والمرتبطة بالجنس.'),
  ],
  teacherId: 't-bio',
  estimatedHours: 6,
  learnersCount: 25,
  certificateId: 'cert-bio',
  chapters: [
    {
      id: 'ch-bio-1',
      title: L('Foundations of Heredity', 'أسس الوراثة'),
      lessons: [
        {
          id: 'l-bio-01',
          title: L('DNA, Genes and Chromosomes', 'DNA والجينات والكروموسومات'),
          kind: 'video',
          durationSec: 460,
          summary: L(
            'The molecule that carries genetic information and how it is organised in the cell.',
            'الجزيء الذي يحمل المعلومات الوراثية وكيف يُنظَّم داخل الخلية.',
          ),
          points: [
            L(
              'DNA is a double helix built from nucleotides. Each nucleotide has a deoxyribose sugar, a phosphate group and one of four bases; adenine pairs with thymine and cytosine pairs with guanine.',
              'يتكوّن DNA من سلسلتين ملتفّتين على شكل لولب مزدوج، ووحدته البنائية النيوكليوتيد. يتركّب كلّ نيوكليوتيد من سكّر الرايبوز منقوص الأكسجين ومجموعة فوسفات وقاعدة نيتروجينية من أربع؛ ويرتبط الأدينين بالثايمين والسايتوسين بالغوانين.',
            ),
            L(
              'A gene is a section of DNA that carries the instructions for a particular protein or trait. Different versions of the same gene are called alleles.',
              'الجين جزء من DNA يحمل التعليمات اللازمة لبناء بروتين معيّن أو لظهور صفة معيّنة. وتُسمّى الأشكال المختلفة للجين الواحد أليلات.',
            ),
            L(
              'DNA is packed into chromosomes. Human body cells have 46 chromosomes arranged in 23 pairs, with one chromosome of each pair coming from each parent.',
              'يلتفّ DNA وينتظم في كروموسومات. وتحتوي خلايا جسم الإنسان على 46 كروموسوماً في 23 زوجاً، يأتي أحد كروموسومَي كلّ زوج من الأب والآخر من الأم.',
            ),
            L(
              'Gametes are produced by meiosis and carry only 23 chromosomes. Fertilisation restores the number to 46.',
              'تنتج الجاميتات بالانقسام المنصّف وتحمل 23 كروموسوماً فقط، ثم يعود العدد إلى 46 عند الإخصاب.',
            ),
          ],
        },
        {
          id: 'l-bio-02',
          title: L('Mendel’s Laws and Monohybrid Crosses', 'قانونا مندل وتوارث الصفة الواحدة'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'The vocabulary of genetics and the law of segregation.',
            'المصطلحات الأساسية في علم الوراثة وقانون انعزال الصفات.',
          ),
          points: [
            L(
              'Mendel’s experiments with pea plants showed that traits are inherited as separate units, now called genes, that do not blend together.',
              'بيّنت تجارب مندل على نبات البازلاء أنّ الصفات تورَّث على شكل عوامل منفصلة لا تمتزج، وهي ما نسمّيه اليوم الجينات.',
            ),
            L(
              'A dominant allele is expressed whenever it is present, while a recessive allele is expressed only when two copies are present. The genotype is the pair of alleles; the phenotype is the trait we observe.',
              'الأليل السائد يظهر أثره متى وُجد، أما الأليل المتنحّي فلا يظهر أثره إلا إذا اجتمعت منه نسختان. والطراز الجيني هو زوج الأليلات، أما الطراز الشكلي فهو الصفة الظاهرة.',
            ),
            L(
              'An individual with two identical alleles (AA or aa) is homozygous; an individual with two different alleles (Aa) is heterozygous.',
              'الفرد الذي يحمل أليلين متماثلين (AA أو aa) متماثل الأليلات (نقيّ)، والذي يحمل أليلين مختلفين (Aa) غير متماثل الأليلات (هجين).',
            ),
            L(
              'Law of segregation: the two alleles of a gene separate when gametes form, so each gamete receives only one. Crossing AA with aa gives offspring that are all Aa.',
              'قانون انعزال الصفات: ينفصل أليلا الجين عند تكوين الجاميتات، فيحمل كلّ جاميت أليلاً واحداً فقط. وعند تزاوج AA مع aa يكون جميع الأبناء Aa.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-bio-2',
      title: L('Patterns of Inheritance', 'أنماط الوراثة'),
      assessmentId: 'as-bio-1',
      lessons: [
        {
          id: 'l-bio-03',
          title: L('Punnett Squares and Probability', 'مربّع بانيت والاحتمالات'),
          kind: 'video',
          durationSec: 500,
          summary: L(
            'Predicting the outcome of a genetic cross step by step.',
            'توقّع نتائج التزاوج الوراثي خطوة بخطوة.',
          ),
          points: [
            L(
              'A Punnett square lists the gametes of one parent across the top and those of the other down the side. Each box shows one possible genotype of the offspring.',
              'في مربّع بانيت تُكتب جاميتات أحد الأبوين في الأعلى وجاميتات الآخر على الجانب، ويمثّل كلّ مربّع داخلي طرازاً جينيّاً محتملاً للأبناء.',
            ),
            L(
              'The cross Aa × Aa gives genotypes in the ratio 1 AA : 2 Aa : 1 aa, which is a phenotype ratio of 3 dominant to 1 recessive.',
              'ينتج عن التزاوج Aa × Aa طرز جينية بنسبة 1 AA : 2 Aa : 1 aa، أي بنسبة طرز شكلية 3 سائد إلى 1 متنحٍّ.',
            ),
            L(
              'The cross Aa × aa, a test cross, gives half Aa and half aa. It reveals whether an individual showing the dominant trait is heterozygous.',
              'التزاوج Aa × aa، ويُسمّى التلقيح الاختباري، ينتج عنه نصف الأبناء Aa ونصفهم aa. وبه نعرف هل الفرد الذي تظهر عليه الصفة السائدة هجين أم نقيّ.',
            ),
            L(
              'These ratios are probabilities for each offspring, not guarantees. Real families approach them only when the number of offspring is large.',
              'هذه النسب احتمالات لكلّ فرد من الأبناء وليست نتائج مؤكّدة، ولا تقترب النتائج الفعلية منها إلا عندما يكون عدد الأبناء كبيراً.',
            ),
          ],
        },
        {
          id: 'l-bio-04',
          title: L('Sex-Linked Traits and Pedigrees', 'الصفات المرتبطة بالجنس وسجلّ النسب'),
          kind: 'video',
          durationSec: 560,
          summary: L(
            'Why some traits appear more often in males, and how to read a family pedigree.',
            'لماذا تظهر بعض الصفات في الذكور أكثر من الإناث، وكيف نقرأ سجلّ النسب.',
          ),
          points: [
            L(
              'Humans have 22 pairs of autosomes and one pair of sex chromosomes: XX in females and XY in males. The father’s gamete determines the sex of the child.',
              'في خلايا الإنسان 22 زوجاً من الكروموسومات الجسمية وزوج واحد من الكروموسومات الجنسية: XX في الأنثى و XY في الذكر. وجاميت الأب هو الذي يحدّد جنس المولود.',
            ),
            L(
              'Sex-linked genes lie on the X chromosome. Males have only one X, so a single recessive allele is expressed; this is why red–green colour blindness is more common in males.',
              'تقع الجينات المرتبطة بالجنس على الكروموسوم X. ولأنّ الذكر يحمل كروموسوم X واحداً، فإنّ أليلاً متنحّياً واحداً يكفي لظهور الصفة، ولهذا يكثر عمى الألوان (الأحمر والأخضر) في الذكور.',
            ),
            L(
              'A father passes his X chromosome to all his daughters and his Y chromosome to all his sons, so an affected father cannot pass an X-linked trait to his sons.',
              'يورّث الأب كروموسوم X لجميع بناته وكروموسوم Y لجميع أبنائه الذكور، ولذلك لا ينقل الأب المصاب صفة مرتبطة بالكروموسوم X إلى أبنائه الذكور.',
            ),
            L(
              'A pedigree chart traces a trait through the generations of a family: squares are males, circles are females and shaded symbols are affected individuals.',
              'يتتبّع سجلّ النسب صفة وراثية عبر أجيال العائلة: المربّع يمثّل الذكر، والدائرة تمثّل الأنثى، والرمز المظلّل يمثّل الفرد المصاب.',
            ),
          ],
        },
      ],
    },
  ],
};

const eng: CourseSeed = {
  id: 'c-eng',
  code: 'ENG-305',
  title: L('Academic Writing in English', 'الكتابة الأكاديمية باللغة الإنجليزية'),
  subject: 'english',
  category: 'languages',
  level: 'intermediate',
  description: L(
    'A practical course in writing clear, well-organised essays in English. You will move from a single strong paragraph to a full argumentative essay supported by evidence.',
    'مادة تطبيقية في كتابة مقالات واضحة ومنظّمة باللغة الإنجليزية. تنتقل فيها من كتابة فقرة متماسكة إلى كتابة مقال جدلي كامل مدعوم بالأدلة.',
  ),
  objectives: [
    L('Write unified paragraphs with clear topic sentences.', 'كتابة فقرات مترابطة ذات جمل رئيسة واضحة.'),
    L('Plan an essay around a specific, arguable thesis statement.', 'بناء المقال حول جملة أطروحة محدّدة وقابلة للنقاش.'),
    L('Support claims with evidence and respond to counter-arguments.', 'دعم الادّعاءات بالأدلة والردّ على الآراء المخالفة.'),
    L('Use academic style, paraphrase accurately and cite sources.', 'استخدام الأسلوب الأكاديمي وإعادة الصياغة بدقّة وتوثيق المصادر.'),
  ],
  teacherId: 't-eng',
  estimatedHours: 6,
  learnersCount: 26,
  certificateId: 'cert-eng',
  chapters: [
    {
      id: 'ch-eng-1',
      title: L('Building Blocks', 'أساسيات الكتابة'),
      lessons: [
        {
          id: 'l-eng-01',
          title: L('Paragraph Structure and Topic Sentences', 'بناء الفقرة والجملة الرئيسة'),
          kind: 'video',
          durationSec: 440,
          summary: L(
            'The parts of an academic paragraph and how they work together.',
            'أجزاء الفقرة الأكاديمية وكيف تتكامل فيما بينها.',
          ),
          points: [
            L(
              'An academic paragraph develops one main idea. It usually has a topic sentence, several supporting sentences and a concluding sentence.',
              'تعالج الفقرة الأكاديمية فكرة رئيسة واحدة. وتتكوّن عادةً من جملة رئيسة وعدّة جمل داعمة وجملة ختامية.',
            ),
            L(
              'The topic sentence states the main idea of the paragraph and tells the reader what to expect. It is usually the first sentence.',
              'تعرض الجملة الرئيسة (topic sentence) الفكرة الأساسية للفقرة وتهيّئ القارئ لما سيأتي، وتكون في الغالب أول جملة في الفقرة.',
            ),
            L(
              'Supporting sentences explain the idea with examples, facts or reasons. Every sentence should relate directly to the topic sentence; this quality is called unity.',
              'تشرح الجمل الداعمة الفكرة بالأمثلة أو الحقائق أو الأسباب. ويجب أن ترتبط كلّ جملة ارتباطاً مباشراً بالجملة الرئيسة، وهذا ما يُسمّى وحدة الفقرة.',
            ),
            L(
              'Linking words such as “however”, “for example” and “as a result” show how ideas connect and give the paragraph coherence.',
              'أدوات الربط مثل however و for example و as a result تبيّن العلاقة بين الأفكار وتمنح الفقرة تماسكها.',
            ),
          ],
        },
        {
          id: 'l-eng-02',
          title: L('Thesis Statements and Essay Structure', 'جملة الأطروحة وبنية المقال'),
          kind: 'video',
          durationSec: 500,
          summary: L(
            'How an essay is organised and how to write a thesis that can be defended.',
            'كيف يُنظَّم المقال، وكيف تُكتب أطروحة يمكن الدفاع عنها.',
          ),
          points: [
            L(
              'An essay has three parts: an introduction, body paragraphs and a conclusion. Each body paragraph develops one point that supports the main argument.',
              'يتكوّن المقال من ثلاثة أجزاء: مقدّمة وفقرات العرض وخاتمة. وتتناول كلّ فقرة من فقرات العرض نقطة واحدة تدعم الفكرة الرئيسة للمقال.',
            ),
            L(
              'The thesis statement is one sentence, usually at the end of the introduction, that states your position and the main points you will develop.',
              'جملة الأطروحة (thesis statement) جملة واحدة تأتي غالباً في نهاية المقدّمة، تعرض موقفك والنقاط الرئيسة التي ستتناولها.',
            ),
            L(
              'A strong thesis is specific and arguable. “Social media is popular” is a fact, but “Schools should teach students how to evaluate news on social media” is a position that can be defended.',
              'الأطروحة القوية محدّدة وقابلة للنقاش. فجملة “Social media is popular” مجرّد حقيقة، أما “Schools should teach students how to evaluate news on social media” فموقف يمكن الدفاع عنه.',
            ),
            L(
              'The conclusion restates the thesis in new words and summarises the main points. It should not introduce a new argument.',
              'تعيد الخاتمة صياغة الأطروحة بكلمات جديدة وتلخّص النقاط الرئيسة، ولا يصحّ أن تتضمّن حجّة جديدة.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-eng-2',
      title: L('Argument and Style', 'الحِجاج والأسلوب'),
      assessmentId: 'as-eng-1',
      lessons: [
        {
          id: 'l-eng-03',
          title: L('Building an Argument with Evidence', 'بناء الحجّة بالأدلة'),
          kind: 'video',
          durationSec: 520,
          summary: L(
            'Claims, evidence, explanation and how to deal with the opposing view.',
            'الادّعاء والدليل والتفسير، وكيفية التعامل مع الرأي المخالف.',
          ),
          points: [
            L(
              'A convincing argument is built from a claim, evidence for the claim and an explanation of how the evidence supports it.',
              'تقوم الحجّة المقنعة على ادّعاء، ودليل يسنده، وتفسير يبيّن كيف يدعم الدليلُ الادّعاء.',
            ),
            L(
              'Evidence can be statistics, research findings, expert opinions or concrete examples. General statements such as “everyone knows” are not evidence.',
              'قد يكون الدليل إحصاءات أو نتائج أبحاث أو آراء مختصّين أو أمثلة واقعية. أما العبارات العامة مثل “everyone knows” فليست دليلاً.',
            ),
            L(
              'Strong essays acknowledge the opposing view and respond to it. A sentence beginning “Although some argue that…” shows that you have considered the issue fairly.',
              'المقال الجيّد يعرض الرأي المخالف ثم يردّ عليه. والجملة التي تبدأ بـ “Although some argue that…” تدلّ على أنك تناولت القضية بإنصاف.',
            ),
            L(
              'Arrange your points in a logical order, often from the least to the most important, and begin each paragraph with a clear signpost for the reader.',
              'رتّب نقاطك ترتيباً منطقيّاً، وغالباً من الأقلّ أهمية إلى الأهمّ، وابدأ كلّ فقرة بعبارة واضحة ترشد القارئ إلى موضوعها.',
            ),
          ],
        },
        {
          id: 'l-eng-04',
          title: L('Academic Style, Paraphrasing and Citation', 'الأسلوب الأكاديمي وإعادة الصياغة والتوثيق'),
          kind: 'reading',
          durationSec: 480,
          summary: L(
            'Writing formally, using sources honestly and avoiding plagiarism.',
            'الكتابة بأسلوب رسمي، واستخدام المصادر بأمانة، وتجنّب الانتحال.',
          ),
          points: [
            L(
              'Academic style is formal and objective. Avoid contractions, slang and overly personal language, and choose precise vocabulary.',
              'الأسلوب الأكاديمي رسمي وموضوعي. تجنّب الاختصارات مثل don’t والألفاظ العامية واللغة الشخصية المفرطة، واختر مفردات دقيقة.',
            ),
            L(
              'Cautious language, known as hedging, uses words such as “may”, “suggests” and “tends to” to show that a claim is supported but not absolute.',
              'لغة التحفّظ (hedging) تستخدم كلمات مثل may و suggests و tends to لتبيّن أنّ الادّعاء مدعوم بالأدلة لكنه ليس مطلقاً.',
            ),
            L(
              'Paraphrasing means expressing someone else’s idea in your own words and sentence structure while keeping the meaning. A paraphrase still needs a citation.',
              'إعادة الصياغة (paraphrasing) هي التعبير عن فكرة كاتب آخر بكلماتك وتراكيبك مع المحافظة على المعنى. وتبقى الإشارة إلى المصدر واجبة.',
            ),
            L(
              'Using another writer’s words or ideas without acknowledging the source is plagiarism. Quote exactly, in quotation marks, when the wording matters, and list every source in your references.',
              'استخدام كلمات كاتب آخر أو أفكاره دون ذكر المصدر انتحال (plagiarism). انقل النص حرفيّاً بين علامتَي تنصيص عندما تكون الصياغة نفسها مهمّة، واذكر جميع المصادر في قائمة المراجع.',
            ),
          ],
        },
      ],
    },
  ],
};

const arabic: CourseSeed = {
  id: 'c-ar',
  code: 'ARB-306',
  title: L('Arabic Literature & Rhetoric', 'الأدب العربي والبلاغة'),
  subject: 'arabic',
  category: 'languages',
  level: 'intermediate',
  description: L(
    'A study of the main figures of speech in Arabic rhetoric and how they shape meaning in literary texts. The second part applies these tools to reading modern poetry and writing a literary analysis.',
    'دراسة لأهمّ الصور البيانية والمحسّنات البديعية في البلاغة العربية وأثرها في المعنى. وفي القسم الثاني نوظّف هذه الأدوات في قراءة الشعر الحديث وكتابة تحليل أدبي.',
  ),
  objectives: [
    L('Identify simile, metaphor and metonymy and explain their effect.', 'تمييز التشبيه والاستعارة والكناية وبيان أثرها البلاغي.'),
    L('Recognise antithesis and distinguish it from paronomasia.', 'تعرّف الطباق والتفريق بينه وبين الجناس.'),
    L('Describe the main movements of modern Arabic poetry.', 'وصف أبرز اتجاهات الشعر العربي الحديث.'),
    L('Write a structured analysis of a literary text supported by quotations.', 'كتابة تحليل منظّم لنص أدبي مدعوم بالشواهد.'),
  ],
  teacherId: 't-ar',
  estimatedHours: 6,
  learnersCount: 26,
  certificateId: 'cert-ar',
  chapters: [
    {
      id: 'ch-ar-1',
      title: L('Rhetoric: Imagery and Embellishment', 'البلاغة: البيان والبديع'),
      assessmentId: 'as-ar-1',
      lessons: [
        {
          id: 'l-ar-01',
          title: L('Simile and Metaphor', 'التشبيه والاستعارة'),
          kind: 'video',
          durationSec: 520,
          summary: L(
            'The four elements of a simile, and how a metaphor is built by dropping one side of the comparison.',
            'أركان التشبيه الأربعة، وكيف تُبنى الاستعارة بحذف أحد طرفَي التشبيه.',
          ),
          points: [
            L(
              'A simile (tashbīh) links two things that share a quality. It has four elements: the thing compared, the thing it is compared to, the particle of comparison and the shared quality.',
              'التشبيه عقدُ مماثلةٍ بين شيئين يشتركان في صفة. وأركانه أربعة: المشبَّه، والمشبَّه به، وأداة التشبيه، ووجه الشبه.',
            ),
            L(
              'In “The soldier is like a lion in courage” all four elements are stated. If the particle and the shared quality are dropped, “The soldier is a lion”, the simile becomes an eloquent simile (tashbīh balīgh).',
              'في قولنا «الجنديُّ كالأسدِ في الشجاعة» ذُكرت الأركان الأربعة. فإذا حُذفت الأداة ووجه الشبه وقلنا «الجنديُّ أسدٌ» صار التشبيه بليغاً.',
            ),
            L(
              'A metaphor (istiʿāra) is a simile with one of its two sides removed. If the thing compared is dropped and the image is stated, it is an explicit metaphor: “I saw a lion addressing the crowd.”',
              'الاستعارة تشبيهٌ حُذف أحد طرفيه. فإن حُذف المشبَّه وصُرِّح بالمشبَّه به فهي استعارة تصريحية، مثل «رأيتُ أسداً يخطب في الناس».',
            ),
            L(
              'If the image itself is dropped and only one of its attributes remains, it is an implicit metaphor: in “The morning smiled”, the morning is likened to a person, and smiling is the attribute that hints at it.',
              'وإن حُذف المشبَّه به ورُمز إليه بشيء من لوازمه فهي استعارة مكنية، مثل «ابتسم الصباحُ»: شُبِّه الصباح بإنسان، ثم حُذف المشبَّه به وبقيت صفة من صفاته هي الابتسام.',
            ),
          ],
        },
        {
          id: 'l-ar-02',
          title: L('Metonymy and Antithesis', 'الكناية والطباق'),
          kind: 'video',
          durationSec: 500,
          summary: L(
            'Saying something indirectly through what it implies, and placing opposites side by side.',
            'التعبير عن المعنى بذكر لازمه، والجمع بين المعنى وضدّه في الكلام.',
          ),
          points: [
            L(
              'Metonymy (kināya) is an expression used to mean something that follows from its literal sense, while the literal sense remains possible. “He has plenty of ashes” means he is generous: much ash implies much cooking for guests.',
              'الكناية لفظٌ أُطلق وأُريد به لازمُ معناه، مع جواز إرادة المعنى الأصلي. فقولنا «فلانٌ كثيرُ الرماد» كناية عن الكرم، لأنّ كثرة الرماد تدلّ على كثرة الطبخ للضيوف.',
            ),
            L(
              'Metonymy presents a meaning together with its evidence, which makes it more persuasive than a direct statement. Another example is “clean-handed” for someone who is honest.',
              'تمتاز الكناية بأنها تقدّم المعنى مصحوباً بدليله، فتكون أبلغ من التصريح. ومن أمثلتها «نظيفُ اليد» كناية عن الأمانة.',
            ),
            L(
              'Antithesis (ṭibāq) is an embellishment of meaning: bringing a word and its opposite together in one statement, such as “night and day” or “he laughs and weeps”.',
              'الطباق محسّن بديعي معنوي، وهو الجمع بين الكلمة وضدّها في الكلام، مثل «الليل والنهار» و«يضحك ويبكي».',
            ),
            L(
              'Antithesis differs from paronomasia (jinās): antithesis is opposition in meaning, whereas paronomasia is two words that sound alike but differ in meaning. Both sharpen the sense and add music to the sentence.',
              'يختلف الطباق عن الجناس: فالطباق تضادٌّ في المعنى، أما الجناس فتشابهُ لفظين في النطق مع اختلافهما في المعنى. وكلاهما يزيد المعنى وضوحاً ويمنح الكلام جرساً موسيقيّاً.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-ar-2',
      title: L('Literature: Reading and Analysing Texts', 'الأدب: قراءة النص وتحليله'),
      lessons: [
        {
          id: 'l-ar-03',
          title: L('Introduction to Modern Arabic Poetry', 'مدخل إلى الشعر العربي الحديث'),
          kind: 'video',
          durationSec: 540,
          summary: L(
            'The main movements that renewed the Arabic poem in the modern era.',
            'أبرز الاتجاهات التي جدّدت القصيدة العربية في العصر الحديث.',
          ),
          points: [
            L(
              'Modern Arabic poetry went through successive waves of renewal. It began with the Revival school, which restored the strength of the poem by following classical models.',
              'شهد الشعر العربي في العصر الحديث حركات تجديد متعاقبة، بدأت بمدرسة الإحياء التي أعادت إلى القصيدة قوّتها باحتذاء النماذج القديمة.',
            ),
            L(
              'The Romantic trend then made the poem an expression of the poet’s own feelings and experience, and used nature as a mirror of emotion.',
              'ثم جاء الاتجاه الوجداني (الرومانسي) فجعل القصيدة تعبيراً عن وجدان الشاعر وتجربته الذاتية، واتّخذ الطبيعة مرآة للمشاعر.',
            ),
            L(
              'In the middle of the twentieth century free verse appeared. It gave up the fixed two-part line and the single rhyme and built its rhythm on the metrical foot (tafʿīla).',
              'وفي منتصف القرن العشرين ظهر شعر التفعيلة (الشعر الحرّ)، فتحرّر من نظام الشطرين والقافية الموحّدة، واتّخذ التفعيلة أساساً للإيقاع.',
            ),
            L(
              'When reading a modern poem, pay attention to imagery, symbol and inner rhythm, and ask how these elements serve the idea and the emotion.',
              'عند قراءة قصيدة حديثة ننتبه إلى الصورة الشعرية والرمز والإيقاع الداخلي، ونسأل: كيف تخدم هذه العناصر الفكرة والعاطفة؟',
            ),
          ],
        },
        {
          id: 'l-ar-04',
          title: L('Analysing a Literary Text', 'تحليل النص الأدبي'),
          kind: 'reading',
          durationSec: 560,
          summary: L(
            'A four-step method for writing a literary analysis: ideas, emotion, style and judgement.',
            'طريقة من أربع خطوات لكتابة التحليل الأدبي: الأفكار، ثم العاطفة، ثم الأسلوب، ثم الرأي النقدي.',
          ),
          points: [
            L(
              'Analysis begins with a careful reading to identify the general idea of the text and its supporting ideas, and to place it in context: who is speaking, and on what occasion?',
              'يبدأ التحليل بقراءة النص قراءة متأنّية لتحديد فكرته العامة وأفكاره الجزئية، ووضعه في سياقه: مَن القائل؟ وما المناسبة؟',
            ),
            L(
              'Next, identify the dominant emotion in the text and support your reading with words and phrases taken from the text itself.',
              'ندرس بعد ذلك العاطفة المسيطرة على النص، ونستدلّ عليها بألفاظ وعبارات من النص نفسه.',
            ),
            L(
              'Then analyse the style: vocabulary and sentence structure, figures of speech such as simile, metaphor and metonymy, and embellishments, explaining the effect of each on the meaning.',
              'ثم نحلّل الأسلوب: الألفاظ والتراكيب، والصور البيانية كالتشبيه والاستعارة والكناية، والمحسّنات البديعية، مع بيان أثر كلٍّ منها في المعنى.',
            ),
            L(
              'End with a reasoned critical opinion on how well the writer conveys the experience. Good analysis always quotes the text and never relies on general judgements alone.',
              'ونختم برأي نقدي معلَّل يبيّن مدى نجاح الكاتب في نقل تجربته. والتحليل الجيّد يستشهد دائماً بالنص ولا يكتفي بالأحكام العامة.',
            ),
          ],
        },
      ],
    },
  ],
};

const cs: CourseSeed = {
  id: 'c-cs',
  code: 'CS-307',
  title: L('Programming Fundamentals with Python', 'أساسيات البرمجة بلغة بايثون'),
  subject: 'cs',
  category: 'technology',
  level: 'beginner',
  description: L(
    'A first course in programming for students with no previous experience. You will write small Python programs that store data, make decisions and repeat actions.',
    'مادة تمهيدية في البرمجة للطلبة الذين لا خبرة سابقة لديهم. ستكتب برامج قصيرة بلغة بايثون تخزّن البيانات وتتّخذ القرارات وتكرّر التعليمات.',
  ),
  objectives: [
    L('Store and convert data using variables and basic data types.', 'تخزين البيانات وتحويلها باستخدام المتغيّرات وأنواع البيانات الأساسية.'),
    L('Read input, display output and evaluate arithmetic expressions.', 'قراءة المدخلات وعرض المخرجات وحساب التعابير الحسابية.'),
    L('Control a program with conditions and loops.', 'التحكّم في سير البرنامج باستخدام الجمل الشرطية وحلقات التكرار.'),
  ],
  teacherId: 't-cs',
  estimatedHours: 5,
  learnersCount: 22,
  certificateId: 'cert-cs',
  handsOn: {
    title: L('Your first Python program', 'برنامجك الأول بلغة بايثون'),
    description: L(
      'Write, run and share a short program that greets the user by name. Follow the steps in order and tick each one when it works.',
      'اكتب برنامجاً قصيراً يرحّب بالمستخدم باسمه، ثم شغّله وشاركه. اتّبع الخطوات بالترتيب وضع علامة عند كلّ خطوة بعد نجاحها.',
    ),
    estimatedMin: 25,
    steps: [
      { id: 'hs-cs-1', text: L('Open the online Python editor and create a new file called hello.py.', 'افتح محرّر بايثون على الإنترنت وأنشئ ملفّاً جديداً باسم hello.py.') },
      { id: 'hs-cs-2', text: L('Type print("Hello, Al Manara!") and run the program.', 'اكتب print("Hello, Al Manara!") ثم شغّل البرنامج.') },
      { id: 'hs-cs-3', text: L('Ask for the user’s name with input() and store it in a variable called name.', 'اطلب اسم المستخدم بالدالة input() وخزّنه في متغيّر اسمه name.') },
      { id: 'hs-cs-4', text: L('Print a personal greeting with an f-string: print(f"Welcome, {name}!").', 'اطبع ترحيباً شخصيّاً باستخدام f-string: print(f"Welcome, {name}!").') },
      { id: 'hs-cs-5', text: L('Add a comment on the first line with your name and class, then copy the share link of your program.', 'أضف في السطر الأول تعليقاً يتضمّن اسمك وشعبتك، ثم انسخ رابط مشاركة البرنامج.') },
    ],
  },
  chapters: [
    {
      id: 'ch-cs-1',
      title: L('Getting Started with Python', 'البداية مع بايثون'),
      lessons: [
        {
          id: 'l-cs-01',
          title: L('Variables and Data Types', 'المتغيّرات وأنواع البيانات'),
          kind: 'video',
          durationSec: 460,
          summary: L(
            'How a program stores values and the four basic types of data in Python.',
            'كيف يخزّن البرنامج القيم، وأنواع البيانات الأربعة الأساسية في بايثون.',
          ),
          points: [
            L(
              'A variable is a name that refers to a value stored in memory. In Python you create one simply by assigning a value: age = 17.',
              'المتغيّر اسمٌ يشير إلى قيمة مخزّنة في الذاكرة. وفي بايثون يُنشأ المتغيّر بإسناد قيمة إليه: age = 17.',
            ),
            L(
              'The most common data types are int for whole numbers, float for decimals, str for text and bool for True or False. The function type() tells you the type of any value.',
              'أشهر أنواع البيانات: int للأعداد الصحيحة، و float للأعداد العشرية، و str للنصوص، و bool للقيمتين True و False. وتُظهر الدالة type() نوع أيّ قيمة.',
            ),
            L(
              'Variable names may contain letters, digits and underscores but cannot start with a digit. Python is case-sensitive, so score and Score are different variables.',
              'يتكوّن اسم المتغيّر من حروف وأرقام وشرطة سفلية، ولا يجوز أن يبدأ برقم. وبايثون تفرّق بين الحروف الكبيرة والصغيرة، فالمتغيّر score غير المتغيّر Score.',
            ),
            L(
              'Values can be converted from one type to another: int("25") gives the number 25 and str(25) gives the text "25".',
              'يمكن تحويل القيم من نوع إلى آخر: int("25") تعطي العدد 25، و str(25) تعطي النص "25".',
            ),
          ],
        },
        {
          id: 'l-cs-02',
          title: L('Input, Output and Expressions', 'الإدخال والإخراج والتعابير الحسابية'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'Talking to the user with print() and input(), and doing arithmetic.',
            'التواصل مع المستخدم بالدالتين print() و input()، وإجراء العمليات الحسابية.',
          ),
          points: [
            L(
              'print() displays values on the screen. An f-string such as f"Total: {total}" inserts the value of a variable into text.',
              'تعرض الدالة print() القيم على الشاشة. وتتيح صيغة f-string مثل f"Total: {total}" إدراج قيمة متغيّر داخل النص.',
            ),
            L(
              'input() reads a line typed by the user and always returns a string, so convert it with int() or float() before doing arithmetic.',
              'تقرأ الدالة input() ما يكتبه المستخدم وتعيده دائماً على شكل نص، ولذلك نحوّله بالدالة int() أو float() قبل إجراء العمليات الحسابية.',
            ),
            L(
              'The arithmetic operators are +, -, *, /, // for integer division, % for the remainder and ** for powers. For example, 7 // 2 is 3 and 7 % 2 is 1.',
              'العوامل الحسابية هي + و - و * و /، و // للقسمة الصحيحة، و % لباقي القسمة، و ** للأُسّ. فمثلاً 7 // 2 تساوي 3 و 7 % 2 تساوي 1.',
            ),
            L(
              'Python follows the usual order of operations, so 3 + 4 * 2 is 11. Use brackets to make the order explicit.',
              'تتّبع بايثون ترتيب العمليات المعروف، فالتعبير 3 + 4 * 2 يساوي 11. واستخدم الأقواس لتوضيح الترتيب الذي تريده.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-cs-2',
      title: L('Control Flow', 'التحكّم في سير البرنامج'),
      lessons: [
        {
          id: 'l-cs-03',
          title: L('Conditions: if, elif and else', 'الجمل الشرطية: if و elif و else'),
          kind: 'video',
          durationSec: 520,
          summary: L(
            'Making a program choose between different actions.',
            'كيف يختار البرنامج بين مسارات مختلفة.',
          ),
          points: [
            L(
              'The comparison operators ==, !=, <, >, <= and >= produce True or False. A single = assigns a value, while == compares two values.',
              'عوامل المقارنة == و != و < و > و <= و >= تعطي True أو False. والعلامة = وحدها تُسند قيمة، أما == فتقارن بين قيمتين.',
            ),
            L(
              'An if statement runs its indented block only when the condition is True. Indentation is part of Python’s syntax, not just a matter of style.',
              'تنفّذ جملة if التعليمات المُزاحة تحتها إذا كان الشرط True فقط. والإزاحة جزء من قواعد اللغة في بايثون وليست للتنسيق فحسب.',
            ),
            L(
              'elif checks another condition when the earlier ones were False, and else handles all remaining cases. Only the first block whose condition is True is run.',
              'تفحص elif شرطاً آخر إذا لم تتحقّق الشروط السابقة، وتعالج else جميع الحالات الباقية. ولا يُنفَّذ إلا أول جزء يتحقّق شرطه.',
            ),
            L(
              'Conditions can be combined with and, or and not, for example: mark >= 50 and attendance >= 80.',
              'يمكن ربط الشروط بالعوامل and و or و not، مثل: mark >= 50 and attendance >= 80.',
            ),
          ],
        },
        {
          id: 'l-cs-04',
          title: L('Loops: for and while', 'حلقات التكرار: for و while'),
          kind: 'video',
          durationSec: 560,
          summary: L(
            'Repeating instructions a fixed number of times or until a condition changes.',
            'تكرار التعليمات عدداً محدّداً من المرّات أو إلى أن يتغيّر شرط معيّن.',
          ),
          points: [
            L(
              'A for loop repeats a block once for each item in a sequence. for i in range(4) runs four times, with i taking the values 0, 1, 2 and 3.',
              'تكرّر حلقة for التعليمات مرّة لكلّ عنصر في متتالية. فالجملة for i in range(4) تُنفَّذ أربع مرّات، وتأخذ i القيم 0 و 1 و 2 و 3.',
            ),
            L(
              'range(start, stop, step) counts from start up to, but not including, stop. range(1, 10, 2) produces 1, 3, 5, 7, 9.',
              'تعدّ الدالة range(start, stop, step) من start إلى ما قبل stop. فمثلاً range(1, 10, 2) تعطي 1, 3, 5, 7, 9.',
            ),
            L(
              'A while loop repeats as long as its condition is True. Something inside the loop must eventually make the condition False, otherwise the loop never ends.',
              'تستمرّ حلقة while في التكرار ما دام شرطها True. ولا بدّ أن يتغيّر داخل الحلقة ما يجعل الشرط False في النهاية، وإلا استمرّت بلا توقّف.',
            ),
            L(
              'break leaves a loop immediately and continue skips to the next repetition. A common pattern is to use a loop to add values to a running total.',
              'تُنهي break الحلقة فوراً، وتنتقل continue إلى التكرار التالي مباشرة. ومن الاستخدامات الشائعة للحلقات جمع القيم في متغيّر تراكمي.',
            ),
          ],
        },
      ],
    },
  ],
};

/* ───────────── Catalogue courses (not enrolled at the start of the demo) ───────────── */

const stat: CourseSeed = {
  id: 'c-stat',
  code: 'STAT-201',
  title: L('Statistics & Probability', 'الإحصاء والاحتمالات'),
  subject: 'math',
  category: 'math',
  level: 'beginner',
  description: L(
    'A short, practical course on describing data and measuring chance. It is a useful companion to the national exam syllabus and to any science subject that works with data.',
    'مادة قصيرة وتطبيقية في وصف البيانات وقياس فرص وقوع الحوادث. وهي مفيدة في التحضير للامتحان الوطني وفي كلّ مادة علمية تتعامل مع البيانات.',
  ),
  objectives: [
    L('Calculate and interpret the mean, median, mode and standard deviation.', 'حساب الوسط الحسابي والوسيط والمنوال والانحراف المعياري وتفسيرها.'),
    L('Find the probability of simple, complementary and mutually exclusive events.', 'إيجاد احتمال الحوادث البسيطة والمتمّمة والمتنافية.'),
    L('Use the multiplication rule and tree diagrams for combined events.', 'استخدام قاعدة الضرب ومخطّط الشجرة في الحوادث المركّبة.'),
  ],
  teacherId: 't-math',
  estimatedHours: 4,
  learnersCount: 134,
  featured: true,
  chapters: [
    {
      id: 'ch-stat-1',
      title: L('Describing Data', 'وصف البيانات'),
      lessons: [
        {
          id: 'l-stat-01',
          title: L('Mean, Median and Mode', 'الوسط الحسابي والوسيط والمنوال'),
          kind: 'video',
          durationSec: 420,
          summary: L(
            'Three ways to describe the centre of a data set, and when to use each.',
            'ثلاثة مقاييس تصف مركز البيانات، ومتى نستخدم كلّاً منها.',
          ),
          points: [
            L(
              'The mean is the sum of the values divided by how many there are. For the data 4, 6, 7, 9, 14 the mean is 40 ÷ 5 = 8.',
              'الوسط الحسابي هو مجموع القيم مقسوماً على عددها. ففي البيانات 4, 6, 7, 9, 14 يكون الوسط الحسابي 40 ÷ 5 = 8.',
            ),
            L(
              'The median is the middle value when the data are in order; with an even number of values it is the average of the two middle ones. The median of 4, 6, 7, 9, 14 is 7.',
              'الوسيط هو القيمة التي تتوسّط البيانات بعد ترتيبها، وإذا كان عدد القيم زوجيّاً فهو متوسّط القيمتين الوسطيين. ووسيط البيانات 4, 6, 7, 9, 14 هو 7.',
            ),
            L(
              'The mode is the value that occurs most often. A data set can have one mode, several modes or none at all.',
              'المنوال هو القيمة الأكثر تكراراً. وقد يكون للبيانات منوال واحد أو أكثر من منوال، وقد لا يكون لها منوال.',
            ),
            L(
              'The mean is pulled toward extreme values, so the median is the better measure for skewed data such as house prices or incomes.',
              'يتأثّر الوسط الحسابي بالقيم المتطرّفة، ولذلك يكون الوسيط أنسب للبيانات الملتوية مثل أسعار المنازل أو الدخول.',
            ),
          ],
        },
        {
          id: 'l-stat-02',
          title: L('Range and Standard Deviation', 'المدى والانحراف المعياري'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'Measuring how spread out a set of data is.',
            'قياس مدى تشتّت البيانات وتباعدها.',
          ),
          points: [
            L(
              'The range is the largest value minus the smallest. It is easy to calculate but depends on only two values.',
              'المدى هو الفرق بين أكبر قيمة وأصغر قيمة. وهو سهل الحساب لكنه يعتمد على قيمتين فقط.',
            ),
            L(
              'The variance is the mean of the squared deviations from the mean. The standard deviation is its square root, so it has the same units as the data.',
              'التباين هو الوسط الحسابي لمربّعات انحرافات القيم عن وسطها. والانحراف المعياري هو الجذر التربيعي للتباين، فتكون وحدته وحدة البيانات نفسها.',
            ),
            L(
              'For the data 2, 4, 6 the mean is 4 and the deviations are −2, 0 and 2. The squares add up to 8, so the variance is 8 ÷ 3 ≈ 2.67 and the standard deviation is about 1.63.',
              'في البيانات 2, 4, 6 الوسط الحسابي 4 والانحرافات −2 و 0 و 2. مجموع مربّعاتها 8، فالتباين 8 ÷ 3 ≈ 2.67 والانحراف المعياري 1.63 تقريباً.',
            ),
            L(
              'A small standard deviation means the values are clustered near the mean; a large one means they are spread out. Two classes can have the same mean mark but very different spreads.',
              'الانحراف المعياري الصغير يعني أنّ القيم متقاربة حول الوسط، والكبير يعني أنها متباعدة. وقد يتساوى متوسّط علامات صفّين مع اختلاف كبير في تشتّتهما.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-stat-2',
      title: L('Probability', 'الاحتمالات'),
      lessons: [
        {
          id: 'l-stat-03',
          title: L('Basic Probability', 'مبادئ الاحتمال'),
          kind: 'video',
          durationSec: 450,
          summary: L(
            'Measuring chance with a number between 0 and 1.',
            'قياس فرصة وقوع الحادث بعدد بين 0 و 1.',
          ),
          points: [
            L(
              'The probability of an event is a number between 0 and 1. When all outcomes are equally likely, P(A) = number of favourable outcomes ÷ total number of outcomes.',
              'احتمال الحادث عدد يقع بين 0 و 1. وإذا كانت النواتج متساوية الفرص فإنّ P(A) = عدد النواتج المواتية ÷ عدد النواتج الكلّي.',
            ),
            L(
              'When a fair die is rolled, the probability of an even number is 3/6 = 1/2, because three of the six outcomes are even.',
              'عند رمي حجر نرد منتظم يكون احتمال ظهور عدد زوجي 3/6 = 1/2، لأنّ ثلاثة من النواتج الستة أعداد زوجية.',
            ),
            L(
              'The complement rule: P(not A) = 1 − P(A). The probability of not rolling a 6 is 1 − 1/6 = 5/6.',
              'قاعدة المتمّمة: P(not A) = 1 − P(A). فاحتمال عدم ظهور العدد 6 هو 1 − 1/6 = 5/6.',
            ),
            L(
              'Mutually exclusive events cannot happen together, and for them P(A or B) = P(A) + P(B). The probability of rolling a 1 or a 6 is 1/6 + 1/6 = 1/3.',
              'الحادثان المتنافيان لا يقعان معاً، وفيهما P(A or B) = P(A) + P(B). فاحتمال ظهور 1 أو 6 هو 1/6 + 1/6 = 1/3.',
            ),
          ],
        },
        {
          id: 'l-stat-04',
          title: L('Independent Events and Tree Diagrams', 'الحوادث المستقلّة ومخطّط الشجرة'),
          kind: 'video',
          durationSec: 510,
          summary: L(
            'Finding the probability that two things both happen.',
            'إيجاد احتمال وقوع حادثين معاً.',
          ),
          points: [
            L(
              'Two events are independent when one does not change the probability of the other, as in tossing a coin twice.',
              'يكون الحادثان مستقلّين إذا لم يؤثّر وقوع أحدهما في احتمال وقوع الآخر، كما في رمي قطعة نقد مرّتين.',
            ),
            L(
              'For independent events P(A and B) = P(A) × P(B). The probability of two heads in two tosses is 1/2 × 1/2 = 1/4.',
              'في الحوادث المستقلّة P(A and B) = P(A) × P(B). فاحتمال ظهور الصورة في الرميتين معاً هو 1/2 × 1/2 = 1/4.',
            ),
            L(
              'A tree diagram shows each outcome on a branch with its probability. Multiply along the branches of a path, and add the results of different paths.',
              'يعرض مخطّط الشجرة كلّ ناتج على فرع مع احتماله. نضرب الاحتمالات على فروع المسار الواحد، ونجمع نواتج المسارات المختلفة.',
            ),
            L(
              'Drawing without replacement makes events dependent. From a bag with 3 red and 2 blue balls, the probability of drawing two reds is 3/5 × 2/4 = 3/10.',
              'السحب دون إرجاع يجعل الحوادث غير مستقلّة. ففي كيس فيه 3 كرات حمراء وكرتان زرقاوان يكون احتمال سحب كرتين حمراوين 3/5 × 2/4 = 3/10.',
            ),
          ],
        },
      ],
    },
  ],
};

const uni: CourseSeed = {
  id: 'c-uni',
  code: 'UNI-101',
  title: L('University Admission: Writing Your Personal Statement', 'القبول الجامعي: كتابة البيان الشخصي'),
  subject: 'general',
  category: 'university',
  level: 'beginner',
  description: L(
    'A guided path from a blank page to a finished personal statement for university applications. You will choose your experiences, build a clear structure and edit your draft with confidence.',
    'مسار إرشادي ينقلك من الصفحة البيضاء إلى بيان شخصي مكتمل لطلبات القبول الجامعي. تختار فيه تجاربك، وتبني هيكلاً واضحاً، وتراجع مسوّدتك بثقة.',
  ),
  objectives: [
    L('Understand what admissions readers expect from a personal statement.', 'معرفة ما ينتظره مسؤولو القبول من البيان الشخصي.'),
    L('Select experiences that show motivation and readiness for your subject.', 'اختيار التجارب التي تُظهر دافعيتك واستعدادك للتخصّص الذي اخترته.'),
    L('Draft, edit and proofread a statement in your own voice.', 'كتابة البيان ومراجعته وتدقيقه بأسلوبك الخاص.'),
  ],
  teacherId: 't-eng',
  estimatedHours: 3,
  learnersCount: 212,
  chapters: [
    {
      id: 'ch-uni-1',
      title: L('From First Idea to Final Draft', 'من الفكرة الأولى إلى النسخة النهائية'),
      lessons: [
        {
          id: 'l-uni-01',
          title: L('What Admissions Readers Look For', 'ما الذي يبحث عنه مسؤولو القبول؟'),
          kind: 'video',
          durationSec: 400,
          summary: L(
            'The purpose of a personal statement and what makes one stand out.',
            'الغاية من البيان الشخصي وما الذي يجعله مميّزاً.',
          ),
          points: [
            L(
              'A personal statement is a short essay in which you explain who you are, what you want to study and why. Most universities set a strict limit on its length.',
              'البيان الشخصي مقال قصير تعرّف فيه بنفسك وتوضّح ما تريد دراسته ولماذا. وتحدّد معظم الجامعات حدّاً أقصى صارماً لطوله.',
            ),
            L(
              'Admissions readers already have your grades. The statement shows what grades cannot: your motivation, your curiosity and the way you think.',
              'علاماتك موجودة أمام مسؤولي القبول. أما البيان فيُظهر ما لا تُظهره العلامات: دافعيتك وفضولك المعرفي وطريقة تفكيرك.',
            ),
            L(
              'Strong statements are specific. Instead of writing “I love science”, describe one experiment, book or problem that held your attention and what you learned from it.',
              'البيان القوي محدّد. فبدلاً من أن تكتب «أحبّ العلوم»، صِف تجربة أو كتاباً أو مسألة شدّت انتباهك وما تعلّمته منها.',
            ),
            L(
              'Read the requirements of each university carefully, because the prompt, the length and the deadline differ, and keep a copy of every version you submit.',
              'اقرأ متطلّبات كلّ جامعة بعناية، فالسؤال المطروح والطول المسموح وآخر موعد للتقديم تختلف من جامعة إلى أخرى، واحتفظ بنسخة من كلّ بيان ترسله.',
            ),
          ],
        },
        {
          id: 'l-uni-02',
          title: L('Finding Your Story and Structure', 'اختيار تجاربك وبناء الهيكل'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'Choosing what to write about and arranging it in a clear order.',
            'تحديد ما ستكتب عنه وترتيبه ترتيباً واضحاً.',
          ),
          points: [
            L(
              'Start by listing experiences that shaped your interest: a project, a competition, volunteering or a challenge you overcame. Choose the two or three that connect most clearly to your subject.',
              'ابدأ بكتابة قائمة بالتجارب التي كوّنت اهتمامك: مشروع أو مسابقة أو عمل تطوّعي أو تحدٍّ تجاوزته. ثم اختر منها تجربتين أو ثلاثاً هي الأوثق صلة بتخصّصك.',
            ),
            L(
              'For each experience, write what you did, what you learned and how it prepared you for university study. Reflection matters more than the size of the achievement.',
              'اكتب عن كلّ تجربة: ماذا فعلت، وماذا تعلّمت، وكيف هيّأتك للدراسة الجامعية. فالتأمّل في التجربة أهمّ من حجم الإنجاز.',
            ),
            L(
              'A clear structure has an opening that introduces your interest, two or three body paragraphs each built around one experience, and a closing paragraph that looks ahead.',
              'الهيكل الواضح يتكوّن من افتتاحية تقدّم اهتمامك، ثم فقرتين أو ثلاث تدور كلٌّ منها حول تجربة واحدة، ثم خاتمة تتطلّع إلى المستقبل.',
            ),
            L(
              'Open with something concrete and true rather than a famous quotation or a sweeping statement. Readers see the same clichés hundreds of times.',
              'ابدأ بشيء واقعي وصادق لا باقتباس مشهور أو عبارة فضفاضة، فمسؤولو القبول يقرؤون العبارات المكرّرة نفسها مئات المرّات.',
            ),
          ],
        },
        {
          id: 'l-uni-03',
          title: L('Drafting, Editing and Common Mistakes', 'الكتابة والمراجعة والأخطاء الشائعة'),
          kind: 'reading',
          durationSec: 440,
          summary: L(
            'Turning a rough draft into a polished statement.',
            'تحويل المسوّدة الأولى إلى بيان متقن.',
          ),
          points: [
            L(
              'Write the first draft freely without worrying about length, because cutting is easier than adding. Leave it for a day or two before you edit.',
              'اكتب المسوّدة الأولى بحرّية دون أن تنشغل بالطول، فالحذف أسهل من الإضافة. واتركها يوماً أو يومين قبل أن تبدأ المراجعة.',
            ),
            L(
              'When editing, check that every sentence says something about you. Remove lists of achievements without reflection and anything a reader can already find in your transcript.',
              'عند المراجعة تأكّد من أنّ كلّ جملة تقول شيئاً عنك. واحذف قوائم الإنجازات الخالية من التأمّل، وكلّ ما يجده القارئ في كشف علاماتك.',
            ),
            L(
              'Common mistakes include exaggeration, phrases copied from online samples, needlessly complicated vocabulary and spelling errors. Many universities check statements for copied text.',
              'من الأخطاء الشائعة: المبالغة، ونقل عبارات من نماذج منشورة على الإنترنت، وتكلّف المفردات الصعبة، والأخطاء الإملائية. وكثير من الجامعات تفحص البيانات لكشف النصوص المنقولة.',
            ),
            L(
              'Ask a teacher or counsellor to read your draft and comment on it, but keep the voice your own. Read the final version aloud to catch the last errors.',
              'اطلب من معلّم أو مرشد أكاديمي أن يقرأ مسوّدتك ويبدي ملاحظاته، لكن حافظ على أسلوبك. واقرأ النسخة النهائية بصوت مسموع لتكتشف ما بقي من أخطاء.',
            ),
          ],
        },
      ],
    },
  ],
};

const crit: CourseSeed = {
  id: 'c-crit',
  code: 'SKL-102',
  title: L('Critical Thinking & Problem Solving', 'التفكير الناقد وحلّ المشكلات'),
  subject: 'general',
  category: 'skills',
  level: 'beginner',
  description: L(
    'Learn to examine claims, spot weak reasoning and approach problems methodically. The skills apply to every subject and to decisions outside school.',
    'تعلّم كيف تفحص الادّعاءات وتكشف مواطن الضعف في الاستدلال وتتعامل مع المشكلات بطريقة منهجية. وهي مهارات تفيدك في جميع المواد وفي قراراتك خارج المدرسة.',
  ),
  objectives: [
    L('Separate claims, evidence and hidden assumptions in an argument.', 'التمييز بين الادّعاء والدليل والافتراضات الضمنية في الحجّة.'),
    L('Recognise common logical fallacies.', 'تعرّف المغالطات المنطقية الشائعة.'),
    L('Define a problem precisely and compare solutions against clear criteria.', 'تحديد المشكلة بدقّة والمفاضلة بين الحلول وفق معايير واضحة.'),
  ],
  teacherId: 't-ar',
  estimatedHours: 4,
  learnersCount: 96,
  chapters: [
    {
      id: 'ch-crit-1',
      title: L('Thinking Clearly', 'التفكير الواضح'),
      lessons: [
        {
          id: 'l-crit-01',
          title: L('Claims, Evidence and Assumptions', 'الادّعاء والدليل والافتراض'),
          kind: 'video',
          durationSec: 420,
          summary: L(
            'The basic parts of any argument and the questions to ask about each.',
            'العناصر الأساسية لأيّ حجّة والأسئلة التي نطرحها حول كلّ عنصر.',
          ),
          points: [
            L(
              'A claim is a statement that someone wants you to accept. Critical thinking begins by asking what exactly is being claimed and what reasons are given for it.',
              'الادّعاء عبارة يريد صاحبها أن تقبلها. ويبدأ التفكير الناقد بسؤالين: ما الادّعاء بالتحديد؟ وما الأسباب المقدَّمة لتأييده؟',
            ),
            L(
              'Evidence is information that supports a claim. Good evidence is relevant, sufficient and comes from a source that can be checked.',
              'الدليل معلومة تدعم الادّعاء. والدليل الجيّد وثيق الصلة بالموضوع، كافٍ، ومأخوذ من مصدر يمكن التحقّق منه.',
            ),
            L(
              'An assumption is something taken for granted without being stated. “This product is popular, so it must be good” assumes that popularity means quality.',
              'الافتراض أمرٌ يُسلَّم به دون التصريح به. فعبارة «هذا المنتج رائج، إذن هو جيّد» تفترض أنّ الرواج دليل على الجودة.',
            ),
            L(
              'Distinguish facts from opinions: a fact can be verified, while an opinion expresses a judgement. Both appear in arguments, but only facts can serve as evidence.',
              'فرّق بين الحقيقة والرأي: الحقيقة يمكن التحقّق منها، أما الرأي فيعبّر عن حكم شخصي. وكلاهما يرد في الحجج، لكنّ الحقائق وحدها تصلح دليلاً.',
            ),
          ],
        },
        {
          id: 'l-crit-02',
          title: L('Common Logical Fallacies', 'المغالطات المنطقية الشائعة'),
          kind: 'video',
          durationSec: 460,
          summary: L(
            'Three reasoning errors you will meet every day, with examples.',
            'ثلاثة أخطاء في الاستدلال تصادفها كلّ يوم، مع أمثلة عليها.',
          ),
          points: [
            L(
              'A fallacy is an error in reasoning that makes an argument look stronger than it really is.',
              'المغالطة خطأ في الاستدلال يجعل الحجّة تبدو أقوى ممّا هي عليه في الحقيقة.',
            ),
            L(
              'A hasty generalisation draws a broad conclusion from too few cases: “Two of my friends failed, so the exam is impossible.”',
              'التعميم المتسرّع استخلاص حكم عام من حالات قليلة: «رسب اثنان من أصدقائي، إذن الامتحان مستحيل».',
            ),
            L(
              'False cause assumes that because one event followed another, the first caused the second. A correlation on its own does not prove causation.',
              'مغالطة السبب الزائف تفترض أنّ وقوع حدث بعد آخر يعني أنّ الأول سبب الثاني. والارتباط بين أمرين لا يثبت وحده علاقة سببية.',
            ),
            L(
              'Attacking the person rejects an idea because of who said it rather than because of its reasons. Evaluate the argument, not the speaker.',
              'مغالطة مهاجمة الشخص ترفض الفكرة بسبب قائلها لا بسبب أدلّتها. قيّم الحجّة لا صاحبها.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-crit-2',
      title: L('Solving Problems', 'حلّ المشكلات'),
      lessons: [
        {
          id: 'l-crit-03',
          title: L('Defining the Problem', 'تحديد المشكلة'),
          kind: 'video',
          durationSec: 400,
          summary: L(
            'Why a precise problem statement is half of the solution.',
            'لماذا يُعدّ تحديد المشكلة بدقّة نصف الحلّ.',
          ),
          points: [
            L(
              'Many poor solutions come from solving the wrong problem. Write the problem in one clear sentence before you think about solutions.',
              'كثير من الحلول الضعيفة سببه حلّ مشكلة غير المشكلة الحقيقية. اكتب المشكلة في جملة واحدة واضحة قبل أن تفكّر في الحلول.',
            ),
            L(
              'Separate symptoms from causes. Low marks are a symptom; the cause may be lack of sleep, a weak study plan or gaps in earlier topics.',
              'فرّق بين الأعراض والأسباب. فتدنّي العلامات عَرَض، أما السبب فقد يكون قلّة النوم أو ضعف خطة المذاكرة أو ثغرات في دروس سابقة.',
            ),
            L(
              'The “five whys” technique asks “why?” again and again until you reach a root cause that you can act on.',
              'في أسلوب «لماذا؟ خمس مرّات» نكرّر السؤال «لماذا؟» حتى نصل إلى سبب جذري يمكن معالجته.',
            ),
            L(
              'Identify the constraints, such as time, resources and rules, and describe what a successful result would look like, so that you can judge solutions later.',
              'حدّد القيود كالوقت والموارد والأنظمة، وصِف شكل النتيجة الناجحة، لتتمكّن لاحقاً من الحكم على الحلول.',
            ),
          ],
        },
        {
          id: 'l-crit-04',
          title: L('Generating and Evaluating Solutions', 'توليد الحلول وتقويمها'),
          kind: 'video',
          durationSec: 440,
          summary: L(
            'Moving from many ideas to one well-reasoned decision.',
            'الانتقال من أفكار كثيرة إلى قرار واحد مدروس.',
          ),
          points: [
            L(
              'Generate several options before judging any of them, because the first idea is rarely the best. Brainstorming works when criticism is postponed.',
              'اطرح عدّة بدائل قبل الحكم على أيٍّ منها، فالفكرة الأولى قلّما تكون الأفضل. وينجح العصف الذهني عندما يُؤجَّل النقد.',
            ),
            L(
              'Compare the options against clear criteria such as cost, time, risk and effect. A simple decision table with a score for each criterion makes the comparison visible.',
              'قارن بين البدائل وفق معايير واضحة مثل الكلفة والوقت والمخاطر والأثر. وجدول قرار بسيط يضع درجة لكلّ معيار يجعل المقارنة واضحة أمامك.',
            ),
            L(
              'Consider the consequences for everyone affected, in the short term and in the long term.',
              'فكّر في نتائج كلّ حلّ على جميع المتأثّرين به، على المدى القريب وعلى المدى البعيد.',
            ),
            L(
              'After acting, review the result: did it solve the problem you defined at the start? Reflection turns one solved problem into a lasting skill.',
              'بعد التنفيذ راجع النتيجة: هل حُلّت المشكلة التي حدّدتها في البداية؟ فالتأمّل يحوّل حلّ مشكلة واحدة إلى مهارة دائمة.',
            ),
          ],
        },
      ],
    },
  ],
};

const fin: CourseSeed = {
  id: 'c-fin',
  code: 'FIN-103',
  title: L('Financial Literacy for Students', 'الثقافة المالية للطلبة'),
  subject: 'general',
  category: 'skills',
  level: 'beginner',
  description: L(
    'Practical money skills for students who are about to manage their own budget. The course covers budgeting, saving, interest and spending wisely.',
    'مهارات مالية عملية للطلبة المقبلين على إدارة مصروفهم بأنفسهم. تتناول المادة إعداد الميزانية والادّخار والفائدة والإنفاق الرشيد.',
  ),
  objectives: [
    L('Prepare a simple monthly budget that separates needs from wants.', 'إعداد ميزانية شهرية بسيطة تميّز بين الحاجات والرغبات.'),
    L('Calculate simple and compound interest on savings.', 'حساب الفائدة البسيطة والفائدة المركّبة على المدّخرات.'),
    L('Make informed spending decisions and recognise the cost of debt.', 'اتّخاذ قرارات إنفاق مدروسة وإدراك كلفة الاستدانة.'),
  ],
  teacherId: 't-math',
  estimatedHours: 3,
  learnersCount: 88,
  chapters: [
    {
      id: 'ch-fin-1',
      title: L('Managing Your Money', 'إدارة أموالك'),
      lessons: [
        {
          id: 'l-fin-01',
          title: L('Budgeting: Income, Needs and Wants', 'الميزانية: الدخل والحاجات والرغبات'),
          kind: 'video',
          durationSec: 400,
          summary: L(
            'Planning where your money goes before you spend it.',
            'التخطيط لوجهة أموالك قبل إنفاقها.',
          ),
          points: [
            L(
              'A budget is a plan for your money over a period, usually a month: what comes in, what goes out and what is left.',
              'الميزانية خطة لأموالك خلال مدّة محدّدة، شهر في العادة: ما يدخل، وما يُنفَق، وما يتبقّى.',
            ),
            L(
              'Needs are essentials such as transport, food and school supplies. Wants make life more enjoyable but you can manage without them. Separating the two is the first step.',
              'الحاجات أساسيات مثل المواصلات والطعام واللوازم المدرسية. أما الرغبات فتجعل الحياة أمتع لكن يمكن الاستغناء عنها. والفصل بينهما هو الخطوة الأولى.',
            ),
            L(
              'Record every expense for two weeks. Small daily purchases often add up to much more than you expect.',
              'سجّل جميع مصروفاتك مدّة أسبوعين. فالمشتريات اليومية الصغيرة يصل مجموعها غالباً إلى أكثر ممّا تتوقّع.',
            ),
            L(
              'A simple rule is to decide how much to save first and spend what remains, not the other way round.',
              'قاعدة بسيطة: حدّد أولاً المبلغ الذي ستدّخره ثم أنفق ما يتبقّى، لا العكس.',
            ),
          ],
        },
        {
          id: 'l-fin-02',
          title: L('Saving and Compound Interest', 'الادّخار والفائدة المركّبة'),
          kind: 'video',
          durationSec: 480,
          summary: L(
            'Setting a savings goal and seeing how money grows over time.',
            'تحديد هدف للادّخار ومعرفة كيف ينمو المال مع مرور الوقت.',
          ),
          points: [
            L(
              'Saving means setting money aside now for a goal later. A goal with an amount and a date is easier to reach: 300 dinars for a laptop in ten months means saving 30 dinars a month.',
              'الادّخار هو تخصيص جزء من المال الآن لهدف لاحق. والهدف المحدّد بمبلغ وموعد أسهل تحقيقاً: 300 دينار لشراء حاسوب بعد عشرة أشهر تعني ادّخار 30 ديناراً كلّ شهر.',
            ),
            L(
              'Simple interest is earned on the original amount only. 1,000 dinars at 5% a year earns 50 dinars every year.',
              'الفائدة البسيطة تُحسب على المبلغ الأصلي فقط. فمبلغ 1,000 دينار بفائدة 5% سنويّاً يربح 50 ديناراً كلّ سنة.',
            ),
            L(
              'Compound interest is earned on the amount plus the interest already added: A = P(1 + r)ⁿ. After 2 years, 1,000 dinars at 5% becomes 1,000 × 1.05² = 1,102.50 dinars.',
              'الفائدة المركّبة تُحسب على المبلغ مضافاً إليه الفوائد السابقة: A = P(1 + r)ⁿ. فبعد سنتين يصبح مبلغ 1,000 دينار بفائدة 5% مساوياً 1,000 × 1.05² = 1,102.50 ديناراً.',
            ),
            L(
              'Because growth builds on itself, time matters more than the amount. Starting early, even with small sums, makes a large difference.',
              'ولأنّ النموّ يتراكم على نفسه، فإنّ الزمن أهمّ من حجم المبلغ. والبدء مبكّراً، ولو بمبالغ صغيرة، يُحدث فرقاً كبيراً.',
            ),
          ],
        },
        {
          id: 'l-fin-03',
          title: L('Smart Spending and Avoiding Debt', 'الإنفاق الرشيد وتجنّب الديون'),
          kind: 'video',
          durationSec: 420,
          summary: L(
            'Habits that protect your money from impulse buying, debt and fraud.',
            'عادات تحمي أموالك من الشراء الاندفاعي والديون والاحتيال.',
          ),
          points: [
            L(
              'Before buying, compare prices and ask whether the item fits your budget. Waiting 24 hours before a non-essential purchase reduces impulse buying.',
              'قبل الشراء قارن الأسعار واسأل نفسك: هل يتّسع المبلغ في ميزانيتي؟ والانتظار 24 ساعة قبل شراء ما ليس ضروريّاً يحدّ من الشراء الاندفاعي.',
            ),
            L(
              'Debt is money you borrow and must repay, usually with interest. This means the item ends up costing more than its price.',
              'الدَّين مال تقترضه وعليك سداده، مع فائدة في الغالب. وهذا يعني أنّ السلعة تكلّفك في النهاية أكثر من ثمنها.',
            ),
            L(
              'Advertising and “limited-time offers” are designed to create urgency. A discount on something you do not need is not a saving.',
              'الإعلانات و«العروض المحدودة المدّة» مصمّمة لتُشعرك بالاستعجال. والخصم على شيء لا تحتاج إليه ليس توفيراً.',
            ),
            L(
              'Protect your money online: never share passwords or verification codes, and be suspicious of messages that promise prizes or ask for payment details.',
              'احمِ أموالك على الإنترنت: لا تشارك كلمات المرور أو رموز التحقّق مع أحد، واحذر الرسائل التي تعدك بجوائز أو تطلب بيانات الدفع.',
            ),
          ],
        },
      ],
    },
  ],
};

const astro: CourseSeed = {
  id: 'c-astro',
  code: 'AST-104',
  title: L('Introduction to Astronomy', 'مدخل إلى علم الفلك'),
  subject: 'physics',
  category: 'science',
  level: 'beginner',
  description: L(
    'An enrichment course that takes you from the Solar System to distant galaxies. No advanced mathematics is needed, only curiosity about the night sky.',
    'مادة إثرائية تنقلك من المجموعة الشمسية إلى المجرّات البعيدة. لا تتطلّب رياضيات متقدّمة، بل فضولاً لمعرفة أسرار السماء.',
  ),
  objectives: [
    L('Describe the structure of the Solar System and the motion of the planets.', 'وصف بنية المجموعة الشمسية وحركة الكواكب.'),
    L('Explain the phases of the Moon, eclipses and tides.', 'تفسير أطوار القمر والكسوف والخسوف والمدّ والجزر.'),
    L('Outline the life cycle of stars and the evidence for an expanding universe.', 'عرض مراحل حياة النجوم والأدلة على تمدّد الكون.'),
  ],
  teacherId: 't-phys',
  estimatedHours: 4,
  learnersCount: 61,
  chapters: [
    {
      id: 'ch-astro-1',
      title: L('The Solar System', 'المجموعة الشمسية'),
      lessons: [
        {
          id: 'l-astro-01',
          title: L('The Sun and the Planets', 'الشمس والكواكب'),
          kind: 'video',
          durationSec: 440,
          summary: L(
            'A tour of our neighbourhood in space.',
            'جولة في جوارنا الكوني.',
          ),
          points: [
            L(
              'The Solar System consists of the Sun, eight planets, their moons and smaller bodies such as dwarf planets, asteroids and comets. The Sun contains about 99.8% of the system’s mass.',
              'تتكوّن المجموعة الشمسية من الشمس وثمانية كواكب وأقمارها وأجرام أصغر مثل الكواكب القزمة والكويكبات والمذنّبات. وتحتوي الشمس على نحو 99.8% من كتلة المجموعة.',
            ),
            L(
              'The four inner planets, Mercury, Venus, Earth and Mars, are small and rocky. The outer planets, Jupiter, Saturn, Uranus and Neptune, are giants made mostly of gas and ice.',
              'الكواكب الداخلية الأربعة: عطارد والزهرة والأرض والمرّيخ، صغيرة وصخرية. أما الكواكب الخارجية: المشتري وزحل وأورانوس ونبتون، فعملاقة تتكوّن في معظمها من الغازات والجليد.',
            ),
            L(
              'Gravity keeps the planets in elliptical orbits around the Sun. The farther a planet is from the Sun, the longer its year.',
              'تُبقي الجاذبية الكواكب في مدارات إهليلجية حول الشمس. وكلّما ابتعد الكوكب عن الشمس طالت سنته.',
            ),
            L(
              'Earth is about 150 million km from the Sun, a distance called one astronomical unit (AU). Sunlight takes about 8 minutes to reach us.',
              'تبعد الأرض عن الشمس نحو 150 مليون km، وتُسمّى هذه المسافة وحدة فلكية (AU). ويستغرق ضوء الشمس نحو 8 دقائق ليصل إلينا.',
            ),
          ],
        },
        {
          id: 'l-astro-02',
          title: L('The Moon, Eclipses and Tides', 'القمر والكسوف والخسوف والمدّ والجزر'),
          kind: 'video',
          durationSec: 460,
          summary: L(
            'How the Moon’s motion explains what we see in the sky and at the shore.',
            'كيف تفسّر حركة القمر ما نراه في السماء وعلى الشاطئ.',
          ),
          points: [
            L(
              'The Moon orbits Earth about every 27.3 days and always shows us the same face, because it rotates once in each orbit.',
              'يدور القمر حول الأرض مرّة كلّ 27.3 يوماً تقريباً، ونرى منه الوجه نفسه دائماً لأنه يدور حول محوره مرّة واحدة في كلّ دورة حول الأرض.',
            ),
            L(
              'The phases of the Moon depend on how much of its sunlit half we can see from Earth. The full cycle of phases takes about 29.5 days.',
              'تعتمد أطوار القمر على مقدار ما نراه من الأرض من نصفه المضاء بالشمس. وتستغرق دورة الأطوار الكاملة نحو 29.5 يوماً.',
            ),
            L(
              'A solar eclipse occurs when the Moon passes between the Sun and Earth. A lunar eclipse occurs when Earth lies between the Sun and the Moon and its shadow falls on the Moon.',
              'يحدث كسوف الشمس عندما يمرّ القمر بين الشمس والأرض. ويحدث خسوف القمر عندما تقع الأرض بين الشمس والقمر فيسقط ظلّها عليه.',
            ),
            L(
              'The Moon’s gravity pulls on the oceans and causes tides. Most coasts have two high tides and two low tides roughly every day.',
              'تؤثّر جاذبية القمر في مياه المحيطات فتسبّب المدّ والجزر. ويحدث في معظم السواحل مدّان وجزران كلّ يوم تقريباً.',
            ),
          ],
        },
      ],
    },
    {
      id: 'ch-astro-2',
      title: L('Stars and Galaxies', 'النجوم والمجرّات'),
      lessons: [
        {
          id: 'l-astro-03',
          title: L('The Life Cycle of Stars', 'دورة حياة النجوم'),
          kind: 'video',
          durationSec: 520,
          summary: L(
            'From a cloud of gas to a white dwarf, a neutron star or a black hole.',
            'من سحابة غازية إلى قزم أبيض أو نجم نيوتروني أو ثقب أسود.',
          ),
          points: [
            L(
              'Stars are born in nebulae, huge clouds of gas and dust. Gravity pulls the material together until the centre becomes hot enough for nuclear fusion to begin.',
              'تولد النجوم في السُّدُم، وهي سحب هائلة من الغاز والغبار. تجمع الجاذبية هذه المادة حتى ترتفع حرارة المركز إلى الحدّ الكافي لبدء الاندماج النووي.',
            ),
            L(
              'In the main sequence, the longest stage of its life, a star fuses hydrogen into helium in its core. The Sun is about halfway through this stage.',
              'في مرحلة التتابع الرئيس، وهي أطول مراحل حياة النجم، يندمج الهيدروجين في قلب النجم مكوّناً الهيليوم. والشمس الآن في منتصف هذه المرحلة تقريباً.',
            ),
            L(
              'When the hydrogen in the core runs out, a star like the Sun swells into a red giant, then sheds its outer layers and leaves behind a white dwarf.',
              'عندما ينفد الهيدروجين من قلب نجم مثل الشمس يتمدّد النجم ويصير عملاقاً أحمر، ثم يطرح طبقاته الخارجية ويبقى منه قزم أبيض.',
            ),
            L(
              'A much more massive star ends in a supernova explosion and leaves a neutron star or a black hole. Supernovae scatter heavy elements from which new stars and planets form.',
              'أما النجم الأكبر كتلةً بكثير فينتهي بانفجار مستعر أعظم (سوبرنوفا) ويخلّف نجماً نيوترونيّاً أو ثقباً أسود. وتنثر هذه الانفجارات العناصر الثقيلة التي تتكوّن منها نجوم وكواكب جديدة.',
            ),
          ],
        },
        {
          id: 'l-astro-04',
          title: L('Galaxies and the Expanding Universe', 'المجرّات وتمدّد الكون'),
          kind: 'video',
          durationSec: 500,
          summary: L(
            'The scale of the universe and the evidence that it is growing.',
            'اتّساع الكون والأدلة على أنه يتمدّد.',
          ),
          points: [
            L(
              'A galaxy is a vast system of stars, gas and dust held together by gravity. Our galaxy, the Milky Way, is a spiral galaxy containing more than 100 billion stars.',
              'المجرّة نظام هائل من النجوم والغاز والغبار تربطه الجاذبية. ومجرّتنا، درب التبّانة، مجرّة حلزونية تضمّ أكثر من 100 مليار نجم.',
            ),
            L(
              'Distances in space are measured in light-years. One light-year is the distance light travels in a year, about 9.5 trillion km.',
              'تُقاس المسافات في الفضاء بالسنة الضوئية، وهي المسافة التي يقطعها الضوء في سنة واحدة، وتساوي نحو 9.5 تريليون km.',
            ),
            L(
              'Light from distant galaxies is shifted toward the red end of the spectrum, which shows that they are moving away from us. The farther away a galaxy is, the faster it recedes.',
              'ينزاح ضوء المجرّات البعيدة نحو الطرف الأحمر من الطيف، وهذا يدلّ على أنها تبتعد عنا. وكلّما كانت المجرّة أبعد كانت سرعة ابتعادها أكبر.',
            ),
            L(
              'This is evidence that the universe is expanding. Tracing the expansion backwards leads to the Big Bang model: the universe began in a hot, dense state about 13.8 billion years ago.',
              'وهذا دليل على أنّ الكون يتمدّد. وتتبّع هذا التمدّد رجوعاً في الزمن يقودنا إلى نموذج الانفجار العظيم: بدأ الكون من حالة شديدة الحرارة والكثافة قبل نحو 13.8 مليار سنة.',
            ),
          ],
        },
      ],
    },
  ],
};

export const courseSeeds: CourseSeed[] = [math, phys, chem, bio, eng, arabic, cs, stat, uni, crit, fin, astro];
