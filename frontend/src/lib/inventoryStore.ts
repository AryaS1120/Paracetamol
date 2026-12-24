export interface InventoryItem {
  id: string;
  profileId: string;
  medicineName: string;
  unitLabel: string;
  quantityOnHand: number;
  dailyUsage: number;
  refillThreshold: number;
  notes: string;
  updatedAt: string;
}

export interface ExternalPharmacyLink {
  id: string;
  name: string;
  description: string;
  url: string;
}

/**
 * Plain outbound links only. No partnership, sponsorship, or referral arrangement.
 */
export const EXTERNAL_PHARMACY_LINKS: ExternalPharmacyLink[] = [
  {
    id: 'jan-aushadhi',
    name: 'Jan Aushadhi Kendra (PMBJP, Govt. of India)',
    description: 'Official government portal to locate generic Jan Aushadhi medicine stores.',
    url: 'https://janaushadhi.gov.in/',
  },
  {
    id: 'apollo',
    name: 'Apollo Pharmacy',
    description: 'External pharmacy website.',
    url: 'https://www.apollopharmacy.in/',
  },
  {
    id: '1mg',
    name: 'Tata 1mg',
    description: 'External pharmacy website.',
    url: 'https://www.1mg.com/',
  },
  {
    id: 'pharmeasy',
    name: 'PharmEasy',
    description: 'External pharmacy website.',
    url: 'https://pharmeasy.in/',
  },
  {
    id: 'netmeds',
    name: 'Netmeds',
    description: 'External pharmacy website.',
    url: 'https://www.netmeds.com/',
  },
];

export function getStockStatus(item: Pick<InventoryItem, 'quantityOnHand' | 'refillThreshold'>): 'out' | 'refill' | 'ok' {
  if (item.quantityOnHand <= 0) return 'out';
  if (item.quantityOnHand <= item.refillThreshold) return 'refill';
  return 'ok';
}

export function estimateDaysRemaining(quantityOnHand: number, dailyUsage: number): number | null {
  if (dailyUsage <= 0 || quantityOnHand < 0) return null;
  return Math.floor(quantityOnHand / dailyUsage);
}

const STORAGE_KEY = 'paracetamol.demo.inventory.v1';

export function buildSeedDemoInventory(): InventoryItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'demo-inv-aaji-1',
      profileId: 'aaji',
      medicineName: 'Warfarin 2 mg',
      unitLabel: 'tablets',
      quantityOnHand: 4,
      dailyUsage: 1,
      refillThreshold: 7,
      notes: 'Keep prescription slip ready when buying refills.',
      updatedAt: now,
    },
    {
      id: 'demo-inv-aaji-2',
      profileId: 'aaji',
      medicineName: 'Amlodipine 5 mg',
      unitLabel: 'tablets',
      quantityOnHand: 18,
      dailyUsage: 1,
      refillThreshold: 7,
      notes: '1 strip left in bedside box.',
      updatedAt: now,
    },
    {
      id: 'demo-inv-aaji-3',
      profileId: 'aaji',
      medicineName: 'Dolo 650',
      unitLabel: 'tablets',
      quantityOnHand: 10,
      dailyUsage: 0,
      refillThreshold: 4,
      notes: 'As needed only.',
      updatedAt: now,
    },
    {
      id: 'demo-inv-rohan-1',
      profileId: 'rohan',
      medicineName: 'Cetirizine 10 mg',
      unitLabel: 'tablets',
      quantityOnHand: 3,
      dailyUsage: 1,
      refillThreshold: 5,
      notes: 'Seasonal strip.',
      updatedAt: now,
    },
    {
      id: 'demo-inv-aarav-1',
      profileId: 'aarav',
      medicineName: 'Salbutamol inhaler',
      unitLabel: 'puffs',
      quantityOnHand: 28,
      dailyUsage: 1,
      refillThreshold: 30,
      notes: 'Managed by parent.',
      updatedAt: now,
    },
  ];
}

export function loadDemoInventory(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedDemoInventory();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as InventoryItem[];
    return Array.isArray(parsed) ? parsed : buildSeedDemoInventory();
  } catch {
    return buildSeedDemoInventory();
  }
}

export function saveDemoInventory(items: InventoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}
