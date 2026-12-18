export interface PatientProfile {
  id: string;
  shortName: string;
  fullName: string;
  age: number;
  roleLabel: string;
  isChildManaged: boolean;
  city: string;
  bloodGroup: string;
  weightKg: string;
  allergies: string[];
  conditions: string[];
  kidneyNotes: string;
  liverNotes: string;
  currentMedicines: string[];
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
}

export const INITIAL_DEMO_PROFILES: PatientProfile[] = [
  {
    id: 'aaji',
    shortName: 'Aaji',
    fullName: 'Sunita Deshmukh',
    age: 68,
    roleLabel: 'Patient',
    isChildManaged: false,
    city: 'Pune',
    bloodGroup: 'B+',
    weightKg: '58 kg',
    allergies: ['Penicillin (causes rash and swelling)'],
    conditions: ['Atrial fibrillation', 'High blood pressure', 'Knee pain'],
    kidneyNotes: 'Mild reduced kidney function (eGFR 58, checked Jan 2026)',
    liverNotes: 'No known liver condition',
    currentMedicines: [
      'Warfarin 2 mg — evening',
      'Amlodipine 5 mg — morning',
      'Dolo 650 (Paracetamol) — as needed',
    ],
    emergencyContactName: 'Rohan Deshmukh',
    emergencyContactRelation: 'Son',
    emergencyContactPhone: '+91 98200 00000 (Demo)',
  },
  {
    id: 'rohan',
    shortName: 'Rohan',
    fullName: 'Rohan Deshmukh',
    age: 41,
    roleLabel: 'Caregiver',
    isChildManaged: false,
    city: 'Pune',
    bloodGroup: 'O+',
    weightKg: '74 kg',
    allergies: [],
    conditions: ['Seasonal allergic rhinitis'],
    kidneyNotes: 'No known kidney condition',
    liverNotes: 'No known liver condition',
    currentMedicines: ['Cetirizine 10 mg — as needed'],
    emergencyContactName: 'Meera Deshmukh',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '+91 98200 00001 (Demo)',
  },
  {
    id: 'aarav',
    shortName: 'Aarav',
    fullName: 'Aarav Deshmukh',
    age: 10,
    roleLabel: 'Child (parent-managed)',
    isChildManaged: true,
    city: 'Pune',
    bloodGroup: 'B+',
    weightKg: '31 kg',
    allergies: ['Sulfa medicines (causes hives)'],
    conditions: ['Mild seasonal asthma'],
    kidneyNotes: 'No known kidney condition',
    liverNotes: 'No known liver condition',
    currentMedicines: ['Salbutamol inhaler — as needed (with parent)'],
    emergencyContactName: 'Rohan Deshmukh',
    emergencyContactRelation: 'Father',
    emergencyContactPhone: '+91 98200 00000 (Demo)',
  },
];
