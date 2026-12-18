export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type DoseStatus = 'pending' | 'taken' | 'snoozed' | 'skipped';
export type PillShape = 'round-white' | 'oval-cream' | 'capsule-terracotta' | 'scored-peach' | 'inhaler';

export interface DemoDose {
  id: string;
  profileId: string;
  timeOfDay: TimeOfDay;
  timeLabel: string;
  medicineName: string;
  doseDetail: string;
  foodInstruction: string;
  pillShape: PillShape;
  status: DoseStatus;
  statusNote?: string;
}

export interface DemoWarningBanner {
  profileId: string;
  severity: 'danger' | 'caution' | 'unknown';
  title: string;
  summary: string;
  actionLabel: string;
}

export const TIME_OF_DAY_META: Record<TimeOfDay, { label: string; windowLabel: string }> = {
  morning: { label: 'Morning', windowLabel: '7:00 AM to 11:00 AM' },
  afternoon: { label: 'Afternoon', windowLabel: '12:00 PM to 4:00 PM' },
  evening: { label: 'Evening', windowLabel: '5:00 PM to 8:00 PM' },
  night: { label: 'Night', windowLabel: '8:30 PM to 10:30 PM' },
};

export const DEMO_WARNING_BANNERS: Record<string, DemoWarningBanner> = {
  aaji: {
    profileId: 'aaji',
    severity: 'danger',
    title: 'Medicines that clash',
    summary:
      'Ibuprofen clashes with Warfarin and can raise bleeding risk. Speak with your doctor or pharmacist before taking any painkiller.',
    actionLabel: 'Open Safety warnings',
  },
  rohan: {
    profileId: 'rohan',
    severity: 'unknown',
    title: 'One medicine could not be checked',
    summary:
      'An older herbal cough syrup entry was not found in our checked list. Confirm it with a pharmacist.',
    actionLabel: 'Open Safety warnings',
  },
  aarav: {
    profileId: 'aarav',
    severity: 'caution',
    title: 'Allergy reminder for parents',
    summary:
      'Aarav has a recorded Sulfa medicine allergy. Check any new prescription with your doctor.',
    actionLabel: 'Open Safety warnings',
  },
};

export const INITIAL_DEMO_DOSES: DemoDose[] = [
  // Aaji (68)
  {
    id: 'aaji-am-1',
    profileId: 'aaji',
    timeOfDay: 'morning',
    timeLabel: '8:00 AM',
    medicineName: 'Amlodipine 5 mg',
    doseDetail: '1 white round tablet',
    foodInstruction: 'After breakfast with plain water',
    pillShape: 'round-white',
    status: 'taken',
    statusNote: 'Taken at 8:06 AM',
  },
  {
    id: 'aaji-aft-1',
    profileId: 'aaji',
    timeOfDay: 'afternoon',
    timeLabel: '1:30 PM',
    medicineName: 'Dolo 650',
    doseDetail: '1 cream oval tablet (Paracetamol 650 mg)',
    foodInstruction: 'After lunch, only if knee aches',
    pillShape: 'oval-cream',
    status: 'pending',
  },
  {
    id: 'aaji-eve-1',
    profileId: 'aaji',
    timeOfDay: 'evening',
    timeLabel: '6:30 PM',
    medicineName: 'Shelcal 500',
    doseDetail: '1 oval tablet (Calcium + Vitamin D3)',
    foodInstruction: 'After evening tea or snack',
    pillShape: 'oval-cream',
    status: 'pending',
  },
  {
    id: 'aaji-night-1',
    profileId: 'aaji',
    timeOfDay: 'night',
    timeLabel: '9:00 PM',
    medicineName: 'Warfarin 2 mg',
    doseDetail: '1 peach scored tablet',
    foodInstruction: 'After dinner, same time each night',
    pillShape: 'scored-peach',
    status: 'pending',
  },

  // Rohan (41)
  {
    id: 'rohan-am-1',
    profileId: 'rohan',
    timeOfDay: 'morning',
    timeLabel: '8:30 AM',
    medicineName: 'Vitamin D3 60K',
    doseDetail: '1 terracotta capsule (weekly dose)',
    foodInstruction: 'After breakfast',
    pillShape: 'capsule-terracotta',
    status: 'taken',
    statusNote: 'Taken at 8:40 AM',
  },
  {
    id: 'rohan-night-1',
    profileId: 'rohan',
    timeOfDay: 'night',
    timeLabel: '9:30 PM',
    medicineName: 'Cetirizine 10 mg',
    doseDetail: '1 small white tablet',
    foodInstruction: 'After dinner if sneezing starts',
    pillShape: 'round-white',
    status: 'pending',
  },

  // Aarav (10, parent-managed)
  {
    id: 'aarav-am-1',
    profileId: 'aarav',
    timeOfDay: 'morning',
    timeLabel: '7:45 AM',
    medicineName: 'Salbutamol inhaler',
    doseDetail: '1 puff with spacer (with parent)',
    foodInstruction: 'Before school, rinse mouth after',
    pillShape: 'inhaler',
    status: 'taken',
    statusNote: 'Done with Rohan at 7:50 AM',
  },
  {
    id: 'aarav-night-1',
    profileId: 'aarav',
    timeOfDay: 'night',
    timeLabel: '8:30 PM',
    medicineName: 'Montelukast 5 mg',
    doseDetail: '1 chewable peach tablet (with parent)',
    foodInstruction: 'After dinner before bedtime',
    pillShape: 'scored-peach',
    status: 'pending',
  },
];
