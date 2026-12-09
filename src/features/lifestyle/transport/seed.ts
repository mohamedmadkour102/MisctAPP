import type { LText, ScenarioId } from '@/data/types';
import { addDays, dayKey } from '@/lib/time';
import { nextSchoolDay } from './logic';
import type { DayLog, TransportState } from './types';

const L = (en: string, ar: string): LText => ({ en, ar });

/**
 * Route 7 as the school's transport office set it up. Street names and people are fictional.
 * The timetable is fixed; what differs per scenario is whether the learner has ridden yet.
 */
export function seedTransport(scenario: ScenarioId, now: Date): TransportState {
  const fresh = scenario === 'new';

  // logs[1] is the last school day: boarded 06:52, as the parent portal was told.
  const logs: DayLog[] = fresh
    ? []
    : [
        { am: { board: 2, arrive: -1 }, pm: { depart: 0, drop: 1 } },
        { am: { board: 2, arrive: -1 }, pm: { depart: 1, drop: 0 } },
        { am: { board: 0, arrive: 0 }, pm: { depart: 0, drop: 3 } },
        { am: { board: 5, arrive: 4 }, pm: { depart: 0, drop: -1 } },
        { am: { board: 1, arrive: 0 }, pm: null },
        { am: { board: 0, arrive: -2 }, pm: { depart: 2, drop: 2 } },
        { am: { board: -1, arrive: -1 }, pm: { depart: 0, drop: 0 } },
        { am: { board: 2, arrive: 1 }, pm: { depart: 1, drop: 2 } },
        { am: { board: 1, arrive: 0 }, pm: { depart: 0, drop: 1 } },
      ];

  return {
    bus: {
      number: '7',
      plate: '21-48307',
      capacity: 28,
      riders: 22,
      route: L('Route 7 · Al Yasmeen line', 'الخط 7 · خط الياسمين'),
      driver: { name: L('Mr. Mahmoud Odeh', 'السيّد محمود عودة'), phone: '+962 7 0000 0707' },
      supervisor: { name: L('Ms. Hanan Saleh', 'السيّدة حنان صالح'), phone: '+962 7 0000 0708' },
    },
    amStart: '06:30',
    pmStart: '14:20',
    stops: [
      { id: 's1', no: 1, name: L('Al Nakheel Roundabout', 'دوّار النخيل'), am: 0, pm: 54 },
      { id: 's2', no: 2, name: L('Al Zaytoun Street', 'شارع الزيتون'), am: 6, pm: 48 },
      { id: 's3', no: 3, name: L('Al Rawda Park', 'حديقة الروضة'), am: 12, pm: 42 },
      { id: 's4', no: 4, name: L('Al Yasmeen Street', 'شارع الياسمين'), am: 20, pm: 35 },
      { id: 's5', no: 5, name: L('Al Bustan Square', 'ساحة البستان'), am: 28, pm: 26 },
      { id: 's6', no: 6, name: L('Al Waha Gardens', 'حدائق الواحة'), am: 36, pm: 18 },
      { id: 'school', no: 0, name: L('School · Gate 2', 'المدرسة · البوابة 2'), am: 55, pm: 0, school: true },
    ],
    myStopId: 's4',
    walkMin: 4,
    serviceFrom: dayKey(fresh ? nextSchoolDay(now) : addDays(now, -120)),
    logs,
    overrides: [],
    places: [
      { id: 'pl-academy', name: L('Sports academy', 'الأكاديمية الرياضية'), address: L('Al Bustan Sports Hall, next to the square', 'صالة البستان الرياضية، بجانب الساحة'), stopId: 's5' },
      { id: 'pl-grand', name: L('Grandparents’ home', 'بيت الجدّ والجدّة'), address: L('Building 14, facing Al Rawda Park', 'عمارة 14، مقابل حديقة الروضة'), stopId: 's3' },
      { id: 'pl-library', name: L('Neighbourhood library', 'مكتبة الحيّ'), address: L('Al Waha Gardens, east entrance', 'حدائق الواحة، المدخل الشرقي'), stopId: 's6' },
    ],
  };
}
