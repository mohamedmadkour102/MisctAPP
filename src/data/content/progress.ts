import type { ProgressSeed } from './seedTypes';

/**
 * Where the active demo learner stands, roughly mid first term.
 * Every time is relative to "now"; lesson and attempt times use the { d, t } form.
 */
export const progressSeed: ProgressSeed = {
  enrollment: {
    'c-math': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-phys': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-chem': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-bio': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-eng': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-ar': { state: 'enrolled', assigned: true, enrolled: { d: -70, t: '09:00' } },
    'c-cs': { state: 'enrolled', assigned: true, enrolled: { d: -5, t: '09:00' } },
    'c-stat': { state: 'available', assigned: false },
    'c-uni': { state: 'available', assigned: false },
    'c-crit': { state: 'requestable', assigned: false },
    'c-fin': { state: 'requestable', assigned: false },
    'c-astro': { state: 'pending', assigned: false, requested: { d: -2, t: '16:00' } },
  },

  lessons: [
    // Calculus: chapters 1 and 2 done, chapter 3 under way
    { id: 'l-math-01', status: 'completed', at: { d: -54, t: '17:20' } },
    { id: 'l-math-02', status: 'completed', at: { d: -50, t: '18:05' } },
    { id: 'l-math-03', status: 'completed', at: { d: -45, t: '17:40' } },
    { id: 'l-math-04', status: 'completed', at: { d: -37, t: '19:10' } },
    { id: 'l-math-05', status: 'completed', at: { d: -30, t: '18:30' } },
    { id: 'l-math-06', status: 'completed', at: { d: -22, t: '17:15' } },
    { id: 'l-math-07', status: 'completed', at: { d: -2, t: '18:45' } },
    { id: 'l-math-08', status: 'inProgress', at: { d: -1, t: '21:05' }, positionSec: 240 },
    // Physics: chapter 1 done, chapter 2 started
    { id: 'l-phys-01', status: 'completed', at: { d: -40, t: '16:50' } },
    { id: 'l-phys-02', status: 'completed', at: { d: -33, t: '19:20' } },
    { id: 'l-phys-03', status: 'completed', at: { d: -25, t: '18:10' } },
    { id: 'l-phys-04', status: 'inProgress', at: { d: -3, t: '20:15' }, positionSec: 225 },
    // Chemistry: behind schedule
    { id: 'l-chem-01', status: 'completed', at: { d: -20, t: '17:30' } },
    { id: 'l-chem-02', status: 'inProgress', at: { d: -7, t: '19:40' }, positionSec: 210 },
    // Biology: finished
    { id: 'l-bio-01', status: 'completed', at: { d: -42, t: '16:30' } },
    { id: 'l-bio-02', status: 'completed', at: { d: -37, t: '17:45' } },
    { id: 'l-bio-03', status: 'completed', at: { d: -31, t: '18:20' } },
    { id: 'l-bio-04', status: 'completed', at: { d: -25, t: '17:10' } },
    // English: finished
    { id: 'l-eng-01', status: 'completed', at: { d: -44, t: '19:00' } },
    { id: 'l-eng-02', status: 'completed', at: { d: -39, t: '18:15' } },
    { id: 'l-eng-03', status: 'completed', at: { d: -34, t: '19:30' } },
    { id: 'l-eng-04', status: 'completed', at: { d: -29, t: '17:50' } },
    // Arabic: chapter 1 done
    { id: 'l-ar-01', status: 'completed', at: { d: -18, t: '18:00' } },
    { id: 'l-ar-02', status: 'completed', at: { d: -11, t: '17:25' } },
  ],

  // Oldest first. The two as-math-2 rows are the failed first try and the retake three days later.
  attempts: [
    { id: 'at-seed-1', kind: 'assessment', refId: 'as-math-1', at: { d: -43, t: '18:30' }, durationMin: 8, wrongQuestionIds: ['as-math-1-q5'] },
    { id: 'at-seed-2', kind: 'exercise', refId: 'ex-math-1', at: { d: -27, t: '17:50' }, durationMin: 9, wrongQuestionIds: ['ex-math-1-q3'] },
    { id: 'at-seed-3', kind: 'assessment', refId: 'as-eng-1', at: { d: -27, t: '19:15' }, durationMin: 12, wrongQuestionIds: ['as-eng-1-q5'] },
    { id: 'at-seed-4', kind: 'assessment', refId: 'as-bio-1', at: { d: -23, t: '18:40' }, durationMin: 16, wrongQuestionIds: ['as-bio-1-q8'] },
    {
      id: 'at-seed-5',
      kind: 'assessment',
      refId: 'as-math-2',
      at: { d: -13, t: '18:20' },
      durationMin: 12,
      wrongQuestionIds: ['as-math-2-q5', 'as-math-2-q6', 'as-math-2-q7', 'as-math-2-q8', 'as-math-2-q9'],
    },
    { id: 'at-seed-6', kind: 'assessment', refId: 'as-math-2', at: { d: -10, t: '17:40' }, durationMin: 10, wrongQuestionIds: ['as-math-2-q6', 'as-math-2-q8'] },
    { id: 'at-seed-7', kind: 'assessment', refId: 'as-phys-1', at: { d: -8, t: '19:05' }, durationMin: 9, wrongQuestionIds: ['as-phys-1-q4', 'as-phys-1-q7'] },
    { id: 'at-seed-8', kind: 'exercise', refId: 'ex-chem-1', at: { d: -8, t: '20:10' }, durationMin: 7, wrongQuestionIds: ['ex-chem-1-q4', 'ex-chem-1-q5'] },
    { id: 'at-seed-9', kind: 'assessment', refId: 'as-ar-1', at: { d: -7, t: '18:25' }, durationMin: 8, wrongQuestionIds: ['as-ar-1-q4'] },
    {
      id: 'at-seed-10',
      kind: 'assessment',
      refId: 'as-chem-1',
      at: { d: -6, t: '19:30' },
      durationMin: 9,
      wrongQuestionIds: ['as-chem-1-q4', 'as-chem-1-q6', 'as-chem-1-q7', 'as-chem-1-q8', 'as-chem-1-q9'],
    },
  ],

  assignments: [
    { id: 'asg-math-1', assigned: { d: -5, t: '10:00' }, due: { d: 2, t: '23:59' } },
    { id: 'asg-phys-1', assigned: { d: -6, t: '09:00' }, due: { d: 1, t: '18:00' } },
    { id: 'asg-chem-1', assigned: { d: -9, t: '11:00' }, due: { d: -2, t: '23:59' } },
    {
      id: 'asg-ar-1',
      assigned: { d: -6, t: '12:30' },
      due: { d: 3, t: '23:59' },
      submission: {
        at: { d: -1, t: '20:40' },
        text:
          'تدور الفكرة العامة للمقطع حول عودة الأمل إلى النفس بعد طول انتظار، وقد جعل الشاعر المطر رمزاً لهذا الأمل. وتسيطر على الأبيات عاطفة الشوق الممزوج بالفرح، ونلمسها في ألفاظ مثل «انتظرتُ» و«عاد» و«ارتوت».\n\n' +
          'وأبرز ما في النص من صور قوله «ضحكت الحقولُ»، وهي استعارة مكنية شبّه فيها الحقول بإنسان يضحك، ثم حذف المشبّه به وأبقى شيئاً من لوازمه وهو الضحك. وأثرها أنها بثّت الحياة في الطبيعة وجعلتها تشارك الشاعر فرحته. وفي قوله «جفّ الانتظارُ وارتوى اللقاء» طباق بين «جفّ» و«ارتوى» يُبرز التحوّل من الحرمان إلى الامتلاء.\n\n' +
          'وسأتناول في الفقرة الآتية الإيقاع وأثر تكرار كلمة «المطر» في بناء المقطع.',
      },
    },
    {
      id: 'asg-eng-1',
      assigned: { d: -19, t: '10:00' },
      due: { d: -11, t: '23:59' },
      submission: { at: { d: -12, t: '21:10' }, files: [{ name: 'Argumentative_Essay_Ahmed_Mansour.docx', sizeKb: 86, kind: 'doc' }] },
      grade: { score: 18, at: { d: -9, t: '14:20' }, feedbackId: 'fb-eng-1' },
    },
    {
      id: 'asg-bio-1',
      assigned: { d: -30, t: '10:00' },
      due: { d: -22, t: '23:59' },
      submission: {
        at: { d: -23, t: '20:05' },
        text:
          'Albinism is recessive, so I use A for the normal allele and a for the albinism allele. The child has albinism, so the child must be aa. One a allele came from each parent, which means that both parents carry a. Because both parents have normal pigmentation, each of them must also have A, so both are heterozygous (Aa).\n\n' +
          'Punnett square for Aa × Aa: the first row gives AA and Aa, and the second row gives Aa and aa. The genotype ratio is 1 AA : 2 Aa : 1 aa and the phenotype ratio is 3 normal : 1 albinism.\n\n' +
          'The probability that the next child has albinism is therefore 1/4 (25%). Each birth is independent, so having one affected child does not change the probability for the next one.',
      },
      grade: { score: 9, at: { d: -18, t: '11:00' }, feedbackId: 'fb-bio-1' },
    },
    {
      id: 'asg-math-0',
      assigned: { d: -30, t: '09:30' },
      due: { d: -23, t: '23:59' },
      submission: { at: { d: -24, t: '19:45' }, files: [{ name: 'Limits_Worksheet_Ahmed_Mansour.pdf', sizeKb: 540, kind: 'pdf' }] },
      grade: { score: 14, at: { d: -20, t: '15:30' }, feedbackId: 'fb-math-0' },
    },
    {
      id: 'asg-phys-0',
      assigned: { d: -24, t: '10:00' },
      due: { d: -17, t: '23:59' },
      submission: { at: { d: -16, t: '07:50' }, files: [{ name: 'Coulombs_Law_Solutions_Ahmed_Mansour.pdf', sizeKb: 730, kind: 'pdf' }], late: true },
      grade: { score: 15, at: { d: -13, t: '12:10' }, feedbackId: 'fb-phys-0' },
    },
    { id: 'asg-cs-1', assigned: { d: -4, t: '09:00' }, due: { d: 6, t: '23:59' } },
  ],

  assessmentDates: [
    { id: 'as-math-3', due: { d: 3, t: '23:59' } },
    { id: 'as-phys-2', scheduled: { d: 5, t: '10:00' } },
    { id: 'as-math-4', scheduled: { d: 16, t: '09:00' } },
    { id: 'as-chem-1', due: { d: 6, t: '23:59' } },
  ],

  handsOnDone: {
    'c-phys': ['hs-phys-1', 'hs-phys-2'],
  },

  downloads: [
    { lessonId: 'l-math-07', at: { d: -2, t: '18:50' } },
    { lessonId: 'l-phys-03', at: { d: -10, t: '21:00' } },
    { lessonId: 'l-math-05', at: { d: -15, t: '16:20' } },
  ],
};
