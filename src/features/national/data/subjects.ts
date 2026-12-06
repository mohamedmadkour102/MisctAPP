import type { LText } from '@/data/types';
import type { NChapter, NStandard, NSubject, NSubjectId } from './types';

export const tx = (en: string, ar: string): LText => ({ en, ar });
/** Content that is the same in both interface languages (an English sentence, an Arabic verse, a formula). */
export const same = (s: string): LText => ({ en: s, ar: s });
/** Wraps a formula in a left-to-right isolate so it keeps its order inside Arabic text. */
export const m = (s: string) => `⁦${s}⁩`;

const subject = (id: NSubjectId, teacherId: string, chapters: [string, string, string][], standards: [string, string, string][]): NSubject => ({
  id,
  teacherId,
  chapters: chapters.map(([cid, en, ar]) => ({ id: cid, subjectId: id, title: tx(en, ar) })),
  standards: standards.map(([sid, en, ar]) => ({ id: sid, subjectId: id, title: tx(en, ar) })),
});

export const subjects: NSubject[] = [
  subject(
    'math',
    't-math',
    [
      ['m-diff', 'Differentiation', 'التفاضل'],
      ['m-int', 'Integration', 'التكامل'],
      ['m-alg', 'Algebra and Functions', 'الجبر والدوال'],
      ['m-prob', 'Probability and Statistics', 'الاحتمالات والإحصاء'],
    ],
    [
      ['m-s1', 'Applies differentiation and integration rules', 'يطبّق قواعد الاشتقاق والتكامل'],
      ['m-s2', 'Solves applied and multi-step problems', 'يحلّ مسائل تطبيقية متعددة الخطوات'],
      ['m-s3', 'Reasons with functions, sequences and data', 'يستدلّ بالدوال والمتتاليات والبيانات'],
    ],
  ),
  subject(
    'physics',
    't-phys',
    [
      ['p-mech', 'Mechanics', 'الميكانيكا'],
      ['p-elec', 'Electricity and Magnetism', 'الكهرباء والمغناطيسية'],
      ['p-wave', 'Waves and Modern Physics', 'الموجات والفيزياء الحديثة'],
    ],
    [
      ['p-s1', 'Applies physical laws to calculate quantities', 'يطبّق القوانين الفيزيائية لحساب الكميات'],
      ['p-s2', 'Explains physical phenomena using concepts', 'يفسّر الظواهر الفيزيائية بالمفاهيم'],
    ],
  ),
  subject(
    'chemistry',
    't-chem',
    [
      ['c-stoich', 'The Mole and Stoichiometry', 'المول والحسابات الكيميائية'],
      ['c-acid', 'Acids, Bases and Equilibrium', 'الحموض والقواعد والاتزان'],
      ['c-org', 'Organic Chemistry', 'الكيمياء العضوية'],
    ],
    [
      ['c-s1', 'Performs chemical calculations', 'يُجري الحسابات الكيميائية'],
      ['c-s2', 'Explains reactions and equilibrium', 'يفسّر التفاعلات والاتزان'],
      ['c-s3', 'Identifies and names organic compounds', 'يميّز المركبات العضوية ويسمّيها'],
    ],
  ),
  subject(
    'biology',
    't-bio',
    [
      ['b-gen', 'Cells and Genetics', 'الخلية والوراثة'],
      ['b-phys', 'Human Physiology', 'فسيولوجيا الإنسان'],
    ],
    [
      ['b-s1', 'Explains biological structures and processes', 'يشرح التراكيب والعمليات الحيوية'],
      ['b-s2', 'Applies genetics and quantitative reasoning', 'يطبّق مبادئ الوراثة والاستدلال الكمّي'],
    ],
  ),
  subject(
    'english',
    't-eng',
    [
      ['e-gram', 'Grammar and Structure', 'القواعد والتراكيب'],
      ['e-read', 'Reading and Vocabulary', 'القراءة والمفردات'],
    ],
    [
      ['e-s1', 'Uses grammar accurately', 'يستخدم القواعد بدقة'],
      ['e-s2', 'Understands vocabulary and texts', 'يفهم المفردات والنصوص'],
    ],
  ),
  subject(
    'arabic',
    't-ar',
    [
      ['a-gram', 'Grammar and Morphology', 'النحو والصرف'],
      ['a-rhet', 'Rhetoric and Literary Analysis', 'البلاغة والتحليل الأدبي'],
    ],
    [
      ['a-s1', 'Applies grammar and morphology rules', 'يطبّق قواعد النحو والصرف'],
      ['a-s2', 'Analyses texts and rhetorical devices', 'يحلّل النصوص والأساليب البلاغية'],
    ],
  ),
];

export const subjectIds: NSubjectId[] = subjects.map((s) => s.id);
export const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s])) as Record<NSubjectId, NSubject>;
export const chapters: NChapter[] = subjects.flatMap((s) => s.chapters);
export const chapterById: Record<string, NChapter> = Object.fromEntries(chapters.map((c) => [c.id, c]));
export const standards: NStandard[] = subjects.flatMap((s) => s.standards);
export const standardById: Record<string, NStandard> = Object.fromEntries(standards.map((s) => [s.id, s]));
