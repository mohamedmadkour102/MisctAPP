import type { Learner, Teacher } from '../types';

/** All people in the demo are fictional. */
export const teachers: Teacher[] = [
  { id: 't-math', name: { en: 'Mr. Sami Haddad', ar: 'أ. سامي حداد' }, title: { en: 'Mathematics Teacher', ar: 'معلّم الرياضيات' }, subject: 'math', tone: 'navy' },
  { id: 't-phys', name: { en: 'Dr. Laila Nasser', ar: 'د. ليلى ناصر' }, title: { en: 'Physics Teacher', ar: 'معلّمة الفيزياء' }, subject: 'physics', tone: 'cyan' },
  { id: 't-chem', name: { en: 'Ms. Rana Al-Khatib', ar: 'أ. رنا الخطيب' }, title: { en: 'Chemistry Teacher', ar: 'معلّمة الكيمياء' }, subject: 'chemistry', tone: 'orange' },
  { id: 't-bio', name: { en: 'Mr. Omar Zein', ar: 'أ. عمر زين' }, title: { en: 'Biology Teacher', ar: 'معلّم الأحياء' }, subject: 'biology', tone: 'green' },
  { id: 't-eng', name: { en: 'Ms. Sarah Collins', ar: 'أ. سارة كولينز' }, title: { en: 'English Teacher', ar: 'معلّمة اللغة الإنجليزية' }, subject: 'english', tone: 'slate' },
  { id: 't-ar', name: { en: 'Mr. Fadi Mourad', ar: 'أ. فادي مراد' }, title: { en: 'Arabic Teacher', ar: 'معلّم اللغة العربية' }, subject: 'arabic', tone: 'navy' },
  { id: 't-cs', name: { en: 'Ms. Dana Aziz', ar: 'أ. دانا عزيز' }, title: { en: 'Computer Science Teacher', ar: 'معلّمة علوم الحاسوب' }, subject: 'cs', tone: 'cyan' },
];

export const learnerSeed: Omit<Learner, 'enrolledAt' | 'xp' | 'streakDays'> = {
  id: 'u-ahmed',
  studentId: 'MIS-2026-0417',
  name: { en: 'Ahmed Mansour', ar: 'أحمد منصور' },
  firstName: { en: 'Ahmed', ar: 'أحمد' },
  email: 'ahmed.mansour@almanara.example',
  phone: '+962 7 0000 0417',
  dateOfBirth: '2009-03-14',
  avatar: { kind: 'initials' },
  bio: '',
  school: { en: 'Al Manara International School', ar: 'مدرسة المنارة الدولية' },
  campus: { en: 'Secondary Campus', ar: 'مبنى المرحلة الثانوية' },
  grade: { en: 'Grade 12', ar: 'الصف الثاني عشر' },
  gradeLevel: 12,
  section: { en: 'Section B', ar: 'الشعبة ب' },
  track: { en: 'Scientific Track', ar: 'الفرع العلمي' },
  cohort: { en: 'Grade 12-B · Scientific', ar: 'الثاني عشر ب · علمي' },
  academicYear: '2026 / 2027',
  homeroomTeacherId: 't-math',
  guardian: {
    name: { en: 'Khaled Mansour', ar: 'خالد منصور' },
    relation: { en: 'Father', ar: 'الأب' },
    phone: '+962 7 0000 0101',
    email: 'khaled.mansour@family.example',
    linked: true,
  },
};
