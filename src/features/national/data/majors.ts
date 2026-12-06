import { tx } from './subjects';
import type { NMajor } from './types';

/** Illustrative university programmes. Requirements are examples for the prototype, not those of a real admissions board. */
export const majors: NMajor[] = [
  {
    id: 'medicine',
    title: tx('Medicine', 'الطب البشري'),
    college: tx('College of Medicine', 'كلية الطب'),
    description: tx(
      'Six years of study that move from basic medical sciences to clinical training in hospitals. The most competitive programme: it asks for consistently high results in Biology and Chemistry.',
      'ست سنوات دراسية تنتقل من العلوم الطبية الأساسية إلى التدريب السريري في المستشفيات. وهو أكثر التخصصات تنافساً، ويتطلب نتائج مرتفعة ثابتة في الأحياء والكيمياء.',
    ),
    years: 6,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'biology', weight: 35 },
      { subjectId: 'chemistry', weight: 35 },
      { subjectId: 'physics', weight: 15 },
      { subjectId: 'english', weight: 15 },
    ],
    minOverall: 85,
    subjectMins: [
      { subjectId: 'biology', min: 80 },
      { subjectId: 'chemistry', min: 80 },
    ],
  },
  {
    id: 'pharmacy',
    title: tx('Pharmacy', 'الصيدلة'),
    college: tx('College of Pharmacy', 'كلية الصيدلة'),
    description: tx(
      'Five years on how medicines are designed, made and used safely. Chemistry is the backbone of the programme, supported by Biology and careful calculation.',
      'خمس سنوات لدراسة تصميم الأدوية وتصنيعها واستخدامها الآمن. الكيمياء عماد هذا التخصص، تساندها الأحياء والدقة في الحساب.',
    ),
    years: 5,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'chemistry', weight: 40 },
      { subjectId: 'biology', weight: 30 },
      { subjectId: 'math', weight: 15 },
      { subjectId: 'english', weight: 15 },
    ],
    minOverall: 80,
    subjectMins: [
      { subjectId: 'chemistry', min: 75 },
      { subjectId: 'biology', min: 70 },
    ],
  },
  {
    id: 'comp-eng',
    title: tx('Computer Engineering', 'هندسة الحاسوب'),
    college: tx('College of Engineering', 'كلية الهندسة'),
    description: tx(
      'Five years combining electronics, digital systems and software. You design the hardware and the low-level programs that make computers and smart devices work.',
      'خمس سنوات تجمع بين الإلكترونيات والأنظمة الرقمية والبرمجيات، تصمّم فيها العتاد والبرامج الأساسية التي تشغّل الحواسيب والأجهزة الذكية.',
    ),
    years: 5,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'math', weight: 40 },
      { subjectId: 'physics', weight: 35 },
      { subjectId: 'english', weight: 15 },
      { subjectId: 'chemistry', weight: 10 },
    ],
    minOverall: 80,
    subjectMins: [
      { subjectId: 'math', min: 80 },
      { subjectId: 'physics', min: 75 },
    ],
  },
  {
    id: 'civil-eng',
    title: tx('Civil Engineering', 'الهندسة المدنية'),
    college: tx('College of Engineering', 'كلية الهندسة'),
    description: tx(
      'Five years on the design and construction of buildings, roads, bridges and water systems. Mechanics and applied mathematics are used every day.',
      'خمس سنوات لدراسة تصميم المباني والطرق والجسور وشبكات المياه وتنفيذها. الميكانيكا والرياضيات التطبيقية حاضرتان فيه كل يوم.',
    ),
    years: 5,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'math', weight: 40 },
      { subjectId: 'physics', weight: 40 },
      { subjectId: 'chemistry', weight: 10 },
      { subjectId: 'english', weight: 10 },
    ],
    minOverall: 75,
    subjectMins: [
      { subjectId: 'math', min: 75 },
      { subjectId: 'physics', min: 70 },
    ],
  },
  {
    id: 'cs',
    title: tx('Computer Science', 'علوم الحاسوب'),
    college: tx('College of Information Technology', 'كلية تكنولوجيا المعلومات'),
    description: tx(
      'Four years on programming, algorithms, data and artificial intelligence. Strong logical and mathematical thinking matters more than any single science subject.',
      'أربع سنوات في البرمجة والخوارزميات والبيانات والذكاء الاصطناعي. التفكير المنطقي والرياضي المتين أهمّ فيه من أي مادة علمية بعينها.',
    ),
    years: 4,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'math', weight: 50 },
      { subjectId: 'english', weight: 30 },
      { subjectId: 'physics', weight: 20 },
    ],
    minOverall: 70,
    subjectMins: [{ subjectId: 'math', min: 70 }],
  },
  {
    id: 'architecture',
    title: tx('Architecture', 'هندسة العمارة'),
    college: tx('College of Architecture and Design', 'كلية العمارة والتصميم'),
    description: tx(
      'Five years of design studios, building technology and the history of architecture. It joins spatial imagination with the mathematics and physics of structures.',
      'خمس سنوات من مراسم التصميم وتقنيات البناء وتاريخ العمارة، تجمع بين الخيال المكاني ورياضيات المنشآت وفيزيائها.',
    ),
    years: 5,
    tracks: ['scientific'],
    keySubjects: [
      { subjectId: 'math', weight: 35 },
      { subjectId: 'physics', weight: 30 },
      { subjectId: 'english', weight: 20 },
      { subjectId: 'arabic', weight: 15 },
    ],
    minOverall: 75,
    subjectMins: [
      { subjectId: 'math', min: 70 },
      { subjectId: 'physics', min: 65 },
    ],
  },
  {
    id: 'business',
    title: tx('Business Administration', 'إدارة الأعمال'),
    college: tx('College of Business', 'كلية الأعمال'),
    description: tx(
      'Four years on management, marketing, finance and entrepreneurship. Open to both tracks; it rewards clear communication in two languages and comfort with numbers.',
      'أربع سنوات في الإدارة والتسويق والتمويل وريادة الأعمال. متاح للفرعين، ويناسب من يتقن التواصل باللغتين ويرتاح للتعامل مع الأرقام.',
    ),
    years: 4,
    tracks: ['scientific', 'literary'],
    keySubjects: [
      { subjectId: 'math', weight: 35 },
      { subjectId: 'english', weight: 35 },
      { subjectId: 'arabic', weight: 30 },
    ],
    minOverall: 65,
    subjectMins: [
      { subjectId: 'math', min: 55 },
      { subjectId: 'english', min: 60 },
    ],
  },
  {
    id: 'eng-lit',
    title: tx('English Literature', 'الأدب الإنجليزي'),
    college: tx('College of Arts', 'كلية الآداب'),
    description: tx(
      'Four years of literature, linguistics and translation. It suits strong readers and writers and opens paths to teaching, translation, media and publishing.',
      'أربع سنوات في الأدب واللسانيات والترجمة. يناسب المتمكنين من القراءة والكتابة ويفتح أبواب التعليم والترجمة والإعلام والنشر.',
    ),
    years: 4,
    tracks: ['scientific', 'literary'],
    keySubjects: [
      { subjectId: 'english', weight: 60 },
      { subjectId: 'arabic', weight: 40 },
    ],
    minOverall: 60,
    subjectMins: [{ subjectId: 'english', min: 75 }],
  },
];

export const majorById: Record<string, NMajor> = Object.fromEntries(majors.map((x) => [x.id, x]));
