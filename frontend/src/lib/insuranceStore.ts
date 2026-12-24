export type PolicyType = 'private' | 'government_scheme' | 'employer' | 'other';
export type ClaimStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'approved'
  | 'partially_approved'
  | 'rejected';

export interface InsurancePolicy {
  id: string;
  memberLabel: string;
  insurerName: string;
  planName: string;
  policyType: PolicyType;
  /** Strictly at most 4 alphanumeric characters — NEVER stores full policy number. */
  policyNumberLast4: string;
  validUntil: string; // YYYY-MM-DD or ''
  helplinePhone: string;
  notes: string;
}

export interface InsuranceClaim {
  id: string;
  policyId: string;
  claimTitle: string;
  hospitalOrProvider: string;
  submittedDate: string; // YYYY-MM-DD
  amountInr: number | null;
  status: ClaimStatus;
  notes: string;
}

export interface OfficialEligibilityLink {
  id: string;
  title: string;
  authority: string;
  description: string;
  url: string;
}

export const POLICY_TYPE_LABELS: Record<PolicyType, string> = {
  private: 'Private health insurance',
  government_scheme: 'Government health scheme',
  employer: 'Employer / group cover',
  other: 'Other',
};

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  in_review: 'In review',
  approved: 'Approved',
  partially_approved: 'Partially approved',
  rejected: 'Rejected',
};

export const OFFICIAL_ELIGIBILITY_LINKS: OfficialEligibilityLink[] = [
  {
    id: 'pmjay-beneficiary',
    title: 'Ayushman Bharat PM-JAY — Beneficiary Eligibility Portal',
    authority: 'National Health Authority (Govt. of India)',
    description:
      'Check family eligibility, senior citizen (70+) Ayushman Vay Vandana cover, and e-KYC status.',
    url: 'https://beneficiary.nha.gov.in/',
  },
  {
    id: 'pmjay-info',
    title: 'Ayushman Bharat PM-JAY — Official Scheme Website',
    authority: 'National Health Authority (Govt. of India)',
    description: 'Read official scheme details, empanelled hospital search, and coverage rules.',
    url: 'https://pmjay.gov.in/',
  },
  {
    id: 'mjpjay',
    title: 'Mahatma Jyotirao Phule Jan Arogya Yojana (MJPJAY)',
    authority: 'Government of Maharashtra',
    description: 'Official Maharashtra state health assurance eligibility and network hospital portal.',
    url: 'https://www.jeevandayee.gov.in/',
  },
  {
    id: 'irdai',
    title: 'IRDAI — Policyholder Rights & Insurance Information',
    authority: 'Insurance Regulatory and Development Authority of India',
    description: 'Official regulator information on health insurance norms and grievance channels.',
    url: 'https://www.irdai.gov.in/',
  },
];

/**
 * Strips non-alphanumeric characters and keeps AT MOST the last 4 characters.
 * Guarantees that a full policy number is never stored.
 */
export function extractPolicyLast4(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!cleaned) return '';
  return cleaned.slice(-4);
}

export function formatMaskedPolicyNumber(last4: string): string {
  const safe = extractPolicyLast4(last4);
  return safe ? `•••• ${safe}` : '••••';
}

const POLICIES_STORAGE_KEY = 'paracetamol.demo.insurance.policies.v1';
const CLAIMS_STORAGE_KEY = 'paracetamol.demo.insurance.claims.v1';

export function buildSeedDemoPolicies(): InsurancePolicy[] {
  return [
    {
      id: 'demo-pol-1',
      memberLabel: 'Deshmukh Family (Aaji, Rohan, Aarav)',
      insurerName: 'Sample Family Health Plan (Demo)',
      planName: 'Family Floater Silver',
      policyType: 'private',
      policyNumberLast4: '4821',
      validUntil: '2027-03-31',
      helplinePhone: '1800-000-0000 (Demo)',
      notes: 'Keep physical card copy in emergency folder.',
    },
    {
      id: 'demo-pol-2',
      memberLabel: 'Sunita Deshmukh (Aaji)',
      insurerName: 'Government Scheme Note (Demo)',
      planName: 'Check eligibility on official portal',
      policyType: 'government_scheme',
      policyNumberLast4: '904A',
      validUntil: '',
      helplinePhone: '',
      notes: 'Sample record for demo preview only.',
    },
  ];
}

export function buildSeedDemoClaims(): InsuranceClaim[] {
  return [
    {
      id: 'demo-claim-1',
      policyId: 'demo-pol-1',
      claimTitle: 'Knee physiotherapy follow-up reimbursement (Demo)',
      hospitalOrProvider: 'Sample Pune Clinic',
      submittedDate: '2026-11-18',
      amountInr: 4500,
      status: 'in_review',
      notes: 'Submitted receipts and doctor prescription.',
    },
  ];
}

export function loadDemoPolicies(): InsurancePolicy[] {
  try {
    const raw = localStorage.getItem(POLICIES_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedDemoPolicies();
      localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as InsurancePolicy[];
    if (!Array.isArray(parsed)) return buildSeedDemoPolicies();
    // Enforce last-4 invariant defensively on read
    return parsed.map((p) => ({
      ...p,
      policyNumberLast4: extractPolicyLast4(String(p.policyNumberLast4 || '')),
    }));
  } catch {
    return buildSeedDemoPolicies();
  }
}

export function saveDemoPolicies(items: InsurancePolicy[]): void {
  try {
    const sanitized = items.map((p) => ({
      ...p,
      policyNumberLast4: extractPolicyLast4(p.policyNumberLast4),
    }));
    localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDemoClaims(): InsuranceClaim[] {
  try {
    const raw = localStorage.getItem(CLAIMS_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedDemoClaims();
      localStorage.setItem(CLAIMS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as InsuranceClaim[];
    return Array.isArray(parsed) ? parsed : buildSeedDemoClaims();
  } catch {
    return buildSeedDemoClaims();
  }
}

export function saveDemoClaims(items: InsuranceClaim[]): void {
  try {
    localStorage.setItem(CLAIMS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}
