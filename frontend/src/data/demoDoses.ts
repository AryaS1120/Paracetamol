export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type DoseLogStatus = 'taken' | 'snoozed' | 'skipped';
export type EffectiveDoseStatus = 'pending' | 'taken' | 'snoozed' | 'skipped' | 'missed';
export type PillShape =
  | 'round-white'
  | 'oval-cream'
  | 'capsule-terracotta'
  | 'scored-peach'
  | 'inhaler';

export interface DemoDose {
  id: string;
  profileId: string;
  timeOfDay: TimeOfDay;
  timeLabel: string;
  scheduledMinutes: number; // minutes from midnight (e.g. 8:00 AM = 480)
  medicineName: string;
  purpose?: string;
  doseDetail: string;
  foodInstruction: string;
  pillShape: PillShape;
  defaultStatus?: DoseLogStatus;
  defaultStatusTime?: string;
}

export const TIME_OF_DAY_META: Record<TimeOfDay, { label: string; windowLabel: string }> = {
  morning: { label: 'Morning', windowLabel: '7:00 AM to 11:00 AM' },
  afternoon: { label: 'Afternoon', windowLabel: '12:00 PM to 4:00 PM' },
  evening: { label: 'Evening', windowLabel: '5:00 PM to 8:00 PM' },
  night: { label: 'Night', windowLabel: '8:30 PM to 10:30 PM' },
};

export const INITIAL_DEMO_DOSES: DemoDose[] = [
  // Aaji (68)
  {
    id: 'aaji-am-1',
    profileId: 'aaji',
    timeOfDay: 'morning',
    timeLabel: '8:00 AM',
    scheduledMinutes: 8 * 60,
    medicineName: 'Amlodipine 5 mg',
    purpose: 'blood pressure',
    doseDetail: '1 white round tablet',
    foodInstruction: 'After breakfast with plain water',
    pillShape: 'round-white',
    defaultStatus: 'taken',
    defaultStatusTime: '8:06 AM',
  },
  {
    id: 'aaji-aft-1',
    profileId: 'aaji',
    timeOfDay: 'afternoon',
    timeLabel: '1:30 PM',
    scheduledMinutes: 13 * 60 + 30,
    medicineName: 'Dolo 650',
    purpose: 'fever and knee pain',
    doseDetail: '1 cream oval tablet (Paracetamol 650 mg)',
    foodInstruction: 'After lunch, only if knee aches',
    pillShape: 'oval-cream',
  },
  {
    id: 'aaji-eve-1',
    profileId: 'aaji',
    timeOfDay: 'evening',
    timeLabel: '6:30 PM',
    scheduledMinutes: 18 * 60 + 30,
    medicineName: 'Shelcal 500',
    purpose: 'bone health (calcium and vitamin D3)',
    doseDetail: '1 oval tablet (Calcium + Vitamin D3)',
    foodInstruction: 'After evening tea or snack',
    pillShape: 'oval-cream',
  },
  {
    id: 'aaji-night-1',
    profileId: 'aaji',
    timeOfDay: 'night',
    timeLabel: '9:00 PM',
    scheduledMinutes: 21 * 60,
    medicineName: 'Warfarin 2 mg',
    purpose: 'blood clot prevention',
    doseDetail: '1 peach scored tablet',
    foodInstruction: 'After dinner, same time each night',
    pillShape: 'scored-peach',
  },

  // Rohan (41)
  {
    id: 'rohan-am-1',
    profileId: 'rohan',
    timeOfDay: 'morning',
    timeLabel: '8:30 AM',
    scheduledMinutes: 8 * 60 + 30,
    medicineName: 'Vitamin D3 60K',
    purpose: 'vitamin D support',
    doseDetail: '1 terracotta capsule (weekly dose)',
    foodInstruction: 'After breakfast',
    pillShape: 'capsule-terracotta',
    defaultStatus: 'taken',
    defaultStatusTime: '8:40 AM',
  },
  {
    id: 'rohan-night-1',
    profileId: 'rohan',
    timeOfDay: 'night',
    timeLabel: '9:30 PM',
    scheduledMinutes: 21 * 60 + 30,
    medicineName: 'Cetirizine 10 mg',
    purpose: 'allergy and sneezing',
    doseDetail: '1 small white tablet',
    foodInstruction: 'After dinner if sneezing starts',
    pillShape: 'round-white',
  },

  // Aarav (10, parent-managed)
  {
    id: 'aarav-am-1',
    profileId: 'aarav',
    timeOfDay: 'morning',
    timeLabel: '7:45 AM',
    scheduledMinutes: 7 * 60 + 45,
    medicineName: 'Salbutamol inhaler',
    purpose: 'asthma and breathing relief',
    doseDetail: '1 puff with spacer (with parent)',
    foodInstruction: 'Before school, rinse mouth after',
    pillShape: 'inhaler',
    defaultStatus: 'taken',
    defaultStatusTime: '7:50 AM',
  },
  {
    id: 'aarav-night-1',
    profileId: 'aarav',
    timeOfDay: 'night',
    timeLabel: '8:30 PM',
    scheduledMinutes: 20 * 60 + 30,
    medicineName: 'Montelukast 5 mg',
    purpose: 'asthma and allergy prevention',
    doseDetail: '1 chewable peach tablet (with parent)',
    foodInstruction: 'After dinner before bedtime',
    pillShape: 'scored-peach',
  },
];
