export type HistoryEventCategory = 'hospital' | 'clinic' | 'medicine' | 'lab';

export interface YearlyHealthPoint {
  year: number;
  medicineConsistencyPct: number;
  hospitalVisits: number;
  clinicVisits: number;
  activeMedicinesCount: number;
  headline: string;
}

export interface HealthHistoryEvent {
  id: string;
  year: number;
  dateLabel: string;
  category: HistoryEventCategory;
  title: string;
  detail: string;
  place?: string;
}

export interface PersonYearlyHistory {
  profileId: string;
  yearlyPoints: YearlyHealthPoint[];
  events: HealthHistoryEvent[];
}

export const DEMO_YEARLY_HISTORY: Record<string, PersonYearlyHistory> = {
  aaji: {
    profileId: 'aaji',
    yearlyPoints: [
      {
        year: 2022,
        medicineConsistencyPct: 72,
        hospitalVisits: 1,
        clinicVisits: 5,
        activeMedicinesCount: 3,
        headline: 'Atrial fibrillation diagnosed; started Warfarin and blood pressure plan.',
      },
      {
        year: 2023,
        medicineConsistencyPct: 81,
        hospitalVisits: 0,
        clinicVisits: 4,
        activeMedicinesCount: 3,
        headline: 'INR readings stabilised with regular quarterly cardiology checkups.',
      },
      {
        year: 2024,
        medicineConsistencyPct: 86,
        hospitalVisits: 1,
        clinicVisits: 3,
        activeMedicinesCount: 3,
        headline: 'Short observation visit for knee pain; flagged NSAID clash with Warfarin.',
      },
      {
        year: 2025,
        medicineConsistencyPct: 91,
        hospitalVisits: 0,
        clinicVisits: 3,
        activeMedicinesCount: 2,
        headline: 'Steady daily doses with caregiver alerts; routine kidney and INR tests.',
      },
      {
        year: 2026,
        medicineConsistencyPct: 94,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 2,
        headline: 'No hospital visits this year; steady morning and night routine.',
      },
    ],
    events: [
      {
        id: 'aaji-2026-1',
        year: 2026,
        dateLabel: 'Jan 2026',
        category: 'lab',
        title: 'Routine kidney and blood check',
        detail: 'Routine January blood review completed; Warfarin 2 mg continued unchanged.',
        place: 'Sample Diagnostic Lab, Pune',
      },
      {
        id: 'aaji-2025-2',
        year: 2025,
        dateLabel: 'Oct 2025',
        category: 'clinic',
        title: 'Cardiology follow-up visit',
        detail: 'Blood pressure steady at 128/80 mmHg; advised continuing night Warfarin routine.',
        place: 'Sample Heart Clinic, Pune',
      },
      {
        id: 'aaji-2025-1',
        year: 2025,
        dateLabel: 'Apr 2025',
        category: 'medicine',
        title: 'Switched knee pain relief to Dolo 650 (as needed)',
        detail: 'Confirmed paracetamol-only option to avoid Warfarin + NSAID bleeding risk.',
      },
      {
        id: 'aaji-2024-1',
        year: 2024,
        dateLabel: 'Aug 2024',
        category: 'hospital',
        title: 'Day-care hospital review for knee swelling',
        detail: 'Short observation visit; physiotherapy advised and penicillin allergy reaffirmed on card.',
        place: 'Sample City Hospital, Pune',
      },
      {
        id: 'aaji-2023-1',
        year: 2023,
        dateLabel: 'May 2023',
        category: 'clinic',
        title: 'Half-yearly INR & blood pressure review',
        detail: 'Doses kept steady; caregiver reminders started for evening schedule.',
        place: 'Sample Heart Clinic, Pune',
      },
      {
        id: 'aaji-2022-2',
        year: 2022,
        dateLabel: 'Nov 2022',
        category: 'medicine',
        title: 'Started Warfarin 2 mg once at night',
        detail: 'Prescribed after hospital discharge with food and bleeding-sign guidance.',
      },
      {
        id: 'aaji-2022-1',
        year: 2022,
        dateLabel: 'Oct 2022',
        category: 'hospital',
        title: '2-day hospital admission for fast heartbeat',
        detail: 'Diagnosed with atrial fibrillation; discharged with updated medication plan.',
        place: 'Sample City Hospital, Pune',
      },
    ],
  },
  rohan: {
    profileId: 'rohan',
    yearlyPoints: [
      {
        year: 2022,
        medicineConsistencyPct: 78,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 1,
        headline: 'Seasonal allergy checkup during monsoon.',
      },
      {
        year: 2023,
        medicineConsistencyPct: 84,
        hospitalVisits: 0,
        clinicVisits: 1,
        activeMedicinesCount: 1,
        headline: 'Annual preventive health check; all baseline labs normal.',
      },
      {
        year: 2024,
        medicineConsistencyPct: 88,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 1,
        headline: 'Routine ENT visit for allergic rhinitis.',
      },
      {
        year: 2025,
        medicineConsistencyPct: 90,
        hospitalVisits: 0,
        clinicVisits: 1,
        activeMedicinesCount: 1,
        headline: 'Annual checkup clear; occasional Calpol for viral fever.',
      },
      {
        year: 2026,
        medicineConsistencyPct: 92,
        hospitalVisits: 0,
        clinicVisits: 1,
        activeMedicinesCount: 1,
        headline: 'No hospital visits; healthy baseline maintained.',
      },
    ],
    events: [
      {
        id: 'rohan-2026-1',
        year: 2026,
        dateLabel: 'Feb 2026',
        category: 'clinic',
        title: 'Annual general physician checkup',
        detail: 'Blood pressure 118/76 mmHg; no daily prescription medicines needed.',
        place: 'Sample General Clinic, Pune',
      },
      {
        id: 'rohan-2024-1',
        year: 2024,
        dateLabel: 'Sep 2024',
        category: 'medicine',
        title: 'Short allergy course during pollen season',
        detail: 'Completed 10-day nasal spray and seasonal antihistamine course.',
      },
      {
        id: 'rohan-2023-1',
        year: 2023,
        dateLabel: 'Nov 2023',
        category: 'lab',
        title: 'Annual preventive blood panel',
        detail: 'Fasting sugar, lipid profile, kidney, and liver tests within normal range.',
        place: 'Sample Diagnostic Lab, Pune',
      },
    ],
  },
  aarav: {
    profileId: 'aarav',
    yearlyPoints: [
      {
        year: 2022,
        medicineConsistencyPct: 85,
        hospitalVisits: 0,
        clinicVisits: 3,
        activeMedicinesCount: 1,
        headline: 'Routine pediatric checkups and seasonal cold recovery.',
      },
      {
        year: 2023,
        medicineConsistencyPct: 88,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 1,
        headline: 'Growth check and school vaccination update.',
      },
      {
        year: 2024,
        medicineConsistencyPct: 91,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 1,
        headline: 'Short fever episode managed with parent-guided syrup schedule.',
      },
      {
        year: 2025,
        medicineConsistencyPct: 93,
        hospitalVisits: 0,
        clinicVisits: 2,
        activeMedicinesCount: 1,
        headline: 'Annual pediatric checkup; height and weight tracking steady.',
      },
      {
        year: 2026,
        medicineConsistencyPct: 95,
        hospitalVisits: 0,
        clinicVisits: 1,
        activeMedicinesCount: 1,
        headline: 'Parent-managed vitamin and routine schedule on track.',
      },
    ],
    events: [
      {
        id: 'aarav-2026-1',
        year: 2026,
        dateLabel: 'Jan 2026',
        category: 'clinic',
        title: 'Pediatric growth & routine checkup',
        detail: 'Weight and height on track; parent-managed routine continued.',
        place: 'Sample Children Clinic, Pune',
      },
      {
        id: 'aarav-2024-1',
        year: 2024,
        dateLabel: 'Jul 2024',
        category: 'medicine',
        title: '3-day fever medicine course',
        detail: 'Parent followed product dosing chart and pediatrician advice; recovered cleanly.',
      },
      {
        id: 'aarav-2023-1',
        year: 2023,
        dateLabel: 'Aug 2023',
        category: 'clinic',
        title: 'Routine childhood booster visit',
        detail: 'Updated immunization record with pediatrician.',
        place: 'Sample Children Clinic, Pune',
      },
    ],
  },
};

export function getDemoHistoryForProfile(profileId: string): PersonYearlyHistory {
  return DEMO_YEARLY_HISTORY[profileId] ?? DEMO_YEARLY_HISTORY.aaji;
}
