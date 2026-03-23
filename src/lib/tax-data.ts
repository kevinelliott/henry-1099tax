// 2025/2026 Federal Tax Brackets (Single, MFJ, HoH)
export type FilingStatus = 'single' | 'mfj' | 'hoh';

export interface TaxBracket {
  min: number;
  max: number;
  rate: number;
}

export const FEDERAL_BRACKETS: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { min: 0, max: 11925, rate: 0.10 },
    { min: 11925, max: 48475, rate: 0.12 },
    { min: 48475, max: 103350, rate: 0.22 },
    { min: 103350, max: 197300, rate: 0.24 },
    { min: 197300, max: 250525, rate: 0.32 },
    { min: 250525, max: 626350, rate: 0.35 },
    { min: 626350, max: Infinity, rate: 0.37 },
  ],
  mfj: [
    { min: 0, max: 23850, rate: 0.10 },
    { min: 23850, max: 96950, rate: 0.12 },
    { min: 96950, max: 206700, rate: 0.22 },
    { min: 206700, max: 394600, rate: 0.24 },
    { min: 394600, max: 501050, rate: 0.32 },
    { min: 501050, max: 751600, rate: 0.35 },
    { min: 751600, max: Infinity, rate: 0.37 },
  ],
  hoh: [
    { min: 0, max: 17000, rate: 0.10 },
    { min: 17000, max: 64850, rate: 0.12 },
    { min: 64850, max: 103350, rate: 0.22 },
    { min: 103350, max: 197300, rate: 0.24 },
    { min: 197300, max: 250500, rate: 0.32 },
    { min: 250500, max: 626350, rate: 0.35 },
    { min: 626350, max: Infinity, rate: 0.37 },
  ],
};

export const STANDARD_DEDUCTION: Record<FilingStatus, number> = {
  single: 15000,
  mfj: 30000,
  hoh: 22500,
};

// Self-Employment Tax Constants
export const SE_TAX_RATE = 0.153; // 12.4% Social Security + 2.9% Medicare
export const SE_SOCIAL_SECURITY_CAP = 168600; // 2025 cap
export const SE_SOCIAL_SECURITY_RATE = 0.124;
export const SE_MEDICARE_RATE = 0.029;
export const SE_ADDITIONAL_MEDICARE_THRESHOLD: Record<FilingStatus, number> = {
  single: 200000,
  mfj: 250000,
  hoh: 200000,
};
export const SE_ADDITIONAL_MEDICARE_RATE = 0.009;

// Quarterly Due Dates for 2026
export const QUARTERLY_DUE_DATES = [
  { quarter: 'Q1', period: 'Jan 1 – Mar 31', dueDate: '2026-04-15', label: 'April 15, 2026' },
  { quarter: 'Q2', period: 'Apr 1 – May 31', dueDate: '2026-06-15', label: 'June 15, 2026' },
  { quarter: 'Q3', period: 'Jun 1 – Aug 31', dueDate: '2026-09-15', label: 'September 15, 2026' },
  { quarter: 'Q4', period: 'Sep 1 – Dec 31', dueDate: '2027-01-15', label: 'January 15, 2027' },
];

// State Tax Data — all 50 states + DC
export interface StateInfo {
  name: string;
  abbrev: string;
  hasIncomeTax: boolean;
  flatRate?: number; // For flat-rate states
  brackets?: TaxBracket[]; // For graduated states
  standardDeduction?: number; // Single filer
  notes?: string;
}

export const STATE_TAX_DATA: Record<string, StateInfo> = {
  AL: { name: 'Alabama', abbrev: 'AL', hasIncomeTax: true, brackets: [
    { min: 0, max: 500, rate: 0.02 }, { min: 500, max: 3000, rate: 0.04 }, { min: 3000, max: Infinity, rate: 0.05 }
  ], standardDeduction: 2500, notes: 'Federal income tax is deductible on state return' },
  AK: { name: 'Alaska', abbrev: 'AK', hasIncomeTax: false, notes: 'No state income tax' },
  AZ: { name: 'Arizona', abbrev: 'AZ', hasIncomeTax: true, flatRate: 0.025, notes: 'Flat rate as of 2023' },
  AR: { name: 'Arkansas', abbrev: 'AR', hasIncomeTax: true, brackets: [
    { min: 0, max: 4400, rate: 0.02 }, { min: 4400, max: 8800, rate: 0.04 }, { min: 8800, max: Infinity, rate: 0.044 }
  ], standardDeduction: 2340 },
  CA: { name: 'California', abbrev: 'CA', hasIncomeTax: true, brackets: [
    { min: 0, max: 10412, rate: 0.01 }, { min: 10412, max: 24684, rate: 0.02 }, { min: 24684, max: 38959, rate: 0.04 },
    { min: 38959, max: 54081, rate: 0.06 }, { min: 54081, max: 68350, rate: 0.08 }, { min: 68350, max: 349137, rate: 0.093 },
    { min: 349137, max: 418961, rate: 0.103 }, { min: 418961, max: 698271, rate: 0.113 }, { min: 698271, max: 1000000, rate: 0.123 },
    { min: 1000000, max: Infinity, rate: 0.133 }
  ], standardDeduction: 5540, notes: 'Highest marginal rate in the US (13.3%). Mental Health Services Tax above $1M.' },
  CO: { name: 'Colorado', abbrev: 'CO', hasIncomeTax: true, flatRate: 0.044, notes: 'Flat rate' },
  CT: { name: 'Connecticut', abbrev: 'CT', hasIncomeTax: true, brackets: [
    { min: 0, max: 10000, rate: 0.02 }, { min: 10000, max: 50000, rate: 0.045 }, { min: 50000, max: 100000, rate: 0.055 },
    { min: 100000, max: 200000, rate: 0.06 }, { min: 200000, max: 250000, rate: 0.065 }, { min: 250000, max: 500000, rate: 0.069 },
    { min: 500000, max: Infinity, rate: 0.0699 }
  ] },
  DE: { name: 'Delaware', abbrev: 'DE', hasIncomeTax: true, brackets: [
    { min: 0, max: 2000, rate: 0 }, { min: 2000, max: 5000, rate: 0.022 }, { min: 5000, max: 10000, rate: 0.039 },
    { min: 10000, max: 20000, rate: 0.048 }, { min: 20000, max: 25000, rate: 0.052 }, { min: 25000, max: 60000, rate: 0.0555 },
    { min: 60000, max: Infinity, rate: 0.066 }
  ], standardDeduction: 3250 },
  FL: { name: 'Florida', abbrev: 'FL', hasIncomeTax: false, notes: 'No state income tax' },
  GA: { name: 'Georgia', abbrev: 'GA', hasIncomeTax: true, flatRate: 0.0549, notes: 'Flat rate as of 2024' },
  HI: { name: 'Hawaii', abbrev: 'HI', hasIncomeTax: true, brackets: [
    { min: 0, max: 2400, rate: 0.014 }, { min: 2400, max: 4800, rate: 0.032 }, { min: 4800, max: 9600, rate: 0.055 },
    { min: 9600, max: 14400, rate: 0.064 }, { min: 14400, max: 19200, rate: 0.068 }, { min: 19200, max: 24000, rate: 0.072 },
    { min: 24000, max: 36000, rate: 0.076 }, { min: 36000, max: 48000, rate: 0.079 }, { min: 48000, max: 150000, rate: 0.0825 },
    { min: 150000, max: 175000, rate: 0.09 }, { min: 175000, max: 200000, rate: 0.10 }, { min: 200000, max: Infinity, rate: 0.11 }
  ], standardDeduction: 2200 },
  ID: { name: 'Idaho', abbrev: 'ID', hasIncomeTax: true, flatRate: 0.058, notes: 'Flat rate as of 2023' },
  IL: { name: 'Illinois', abbrev: 'IL', hasIncomeTax: true, flatRate: 0.0495, notes: 'Flat rate' },
  IN: { name: 'Indiana', abbrev: 'IN', hasIncomeTax: true, flatRate: 0.0305, notes: 'Flat rate. County taxes may apply (0.5-3.4%).' },
  IA: { name: 'Iowa', abbrev: 'IA', hasIncomeTax: true, flatRate: 0.038, notes: 'Flat rate as of 2026' },
  KS: { name: 'Kansas', abbrev: 'KS', hasIncomeTax: true, brackets: [
    { min: 0, max: 15000, rate: 0.031 }, { min: 15000, max: 30000, rate: 0.0525 }, { min: 30000, max: Infinity, rate: 0.057 }
  ], standardDeduction: 3500 },
  KY: { name: 'Kentucky', abbrev: 'KY', hasIncomeTax: true, flatRate: 0.04, notes: 'Flat rate as of 2024' },
  LA: { name: 'Louisiana', abbrev: 'LA', hasIncomeTax: true, brackets: [
    { min: 0, max: 12500, rate: 0.0185 }, { min: 12500, max: 50000, rate: 0.035 }, { min: 50000, max: Infinity, rate: 0.0425 }
  ] },
  ME: { name: 'Maine', abbrev: 'ME', hasIncomeTax: true, brackets: [
    { min: 0, max: 24500, rate: 0.058 }, { min: 24500, max: 58050, rate: 0.0675 }, { min: 58050, max: Infinity, rate: 0.0715 }
  ], standardDeduction: 14600 },
  MD: { name: 'Maryland', abbrev: 'MD', hasIncomeTax: true, brackets: [
    { min: 0, max: 1000, rate: 0.02 }, { min: 1000, max: 2000, rate: 0.03 }, { min: 2000, max: 3000, rate: 0.04 },
    { min: 3000, max: 100000, rate: 0.0475 }, { min: 100000, max: 125000, rate: 0.05 }, { min: 125000, max: 150000, rate: 0.0525 },
    { min: 150000, max: 250000, rate: 0.055 }, { min: 250000, max: Infinity, rate: 0.0575 }
  ], standardDeduction: 2550, notes: 'County taxes also apply (2.25-3.2%)' },
  MA: { name: 'Massachusetts', abbrev: 'MA', hasIncomeTax: true, flatRate: 0.05, notes: 'Flat rate. 4% surtax on income over $1M.' },
  MI: { name: 'Michigan', abbrev: 'MI', hasIncomeTax: true, flatRate: 0.0425, notes: 'Flat rate. Some cities have additional tax.' },
  MN: { name: 'Minnesota', abbrev: 'MN', hasIncomeTax: true, brackets: [
    { min: 0, max: 30070, rate: 0.0535 }, { min: 30070, max: 98760, rate: 0.068 }, { min: 98760, max: 183340, rate: 0.0785 },
    { min: 183340, max: Infinity, rate: 0.0985 }
  ], standardDeduction: 14575 },
  MS: { name: 'Mississippi', abbrev: 'MS', hasIncomeTax: true, flatRate: 0.047, notes: 'Flat rate as of 2026. First $10,000 exempt.' },
  MO: { name: 'Missouri', abbrev: 'MO', hasIncomeTax: true, brackets: [
    { min: 0, max: 1207, rate: 0.02 }, { min: 1207, max: 2414, rate: 0.025 }, { min: 2414, max: 3621, rate: 0.03 },
    { min: 3621, max: 4828, rate: 0.035 }, { min: 4828, max: 6035, rate: 0.04 }, { min: 6035, max: 7242, rate: 0.045 },
    { min: 7242, max: 8449, rate: 0.05 }, { min: 8449, max: Infinity, rate: 0.048 }
  ], standardDeduction: 14600 },
  MT: { name: 'Montana', abbrev: 'MT', hasIncomeTax: true, brackets: [
    { min: 0, max: 20500, rate: 0.047 }, { min: 20500, max: Infinity, rate: 0.059 }
  ], standardDeduction: 5540 },
  NE: { name: 'Nebraska', abbrev: 'NE', hasIncomeTax: true, brackets: [
    { min: 0, max: 3700, rate: 0.0246 }, { min: 3700, max: 22170, rate: 0.0351 }, { min: 22170, max: 35730, rate: 0.0501 },
    { min: 35730, max: Infinity, rate: 0.0584 }
  ], standardDeduction: 7900 },
  NV: { name: 'Nevada', abbrev: 'NV', hasIncomeTax: false, notes: 'No state income tax' },
  NH: { name: 'New Hampshire', abbrev: 'NH', hasIncomeTax: false, notes: 'No tax on earned income. Interest & dividend tax repealed as of 2025.' },
  NJ: { name: 'New Jersey', abbrev: 'NJ', hasIncomeTax: true, brackets: [
    { min: 0, max: 20000, rate: 0.014 }, { min: 20000, max: 35000, rate: 0.0175 }, { min: 35000, max: 40000, rate: 0.035 },
    { min: 40000, max: 75000, rate: 0.05525 }, { min: 75000, max: 500000, rate: 0.0637 }, { min: 500000, max: 1000000, rate: 0.0897 },
    { min: 1000000, max: Infinity, rate: 0.1075 }
  ] },
  NM: { name: 'New Mexico', abbrev: 'NM', hasIncomeTax: true, brackets: [
    { min: 0, max: 5500, rate: 0.017 }, { min: 5500, max: 11000, rate: 0.032 }, { min: 11000, max: 16000, rate: 0.047 },
    { min: 16000, max: 210000, rate: 0.049 }, { min: 210000, max: Infinity, rate: 0.059 }
  ], standardDeduction: 14600 },
  NY: { name: 'New York', abbrev: 'NY', hasIncomeTax: true, brackets: [
    { min: 0, max: 8500, rate: 0.04 }, { min: 8500, max: 11700, rate: 0.045 }, { min: 11700, max: 13900, rate: 0.0525 },
    { min: 13900, max: 80650, rate: 0.055 }, { min: 80650, max: 215400, rate: 0.06 }, { min: 215400, max: 1077550, rate: 0.0685 },
    { min: 1077550, max: 5000000, rate: 0.0965 }, { min: 5000000, max: 25000000, rate: 0.103 }, { min: 25000000, max: Infinity, rate: 0.109 }
  ], standardDeduction: 8000, notes: 'NYC residents pay additional 3.078-3.876%. Yonkers 16.75% surcharge.' },
  NC: { name: 'North Carolina', abbrev: 'NC', hasIncomeTax: true, flatRate: 0.045, notes: 'Flat rate, decreasing annually' },
  ND: { name: 'North Dakota', abbrev: 'ND', hasIncomeTax: true, flatRate: 0.0195, notes: 'Effectively flat. First $44,725 exempt.' },
  OH: { name: 'Ohio', abbrev: 'OH', hasIncomeTax: true, brackets: [
    { min: 0, max: 26050, rate: 0 }, { min: 26050, max: 100000, rate: 0.0275 }, { min: 100000, max: Infinity, rate: 0.035 }
  ], notes: 'No tax on first $26,050. Some cities have additional tax.' },
  OK: { name: 'Oklahoma', abbrev: 'OK', hasIncomeTax: true, brackets: [
    { min: 0, max: 1000, rate: 0.0025 }, { min: 1000, max: 2500, rate: 0.0075 }, { min: 2500, max: 3750, rate: 0.0175 },
    { min: 3750, max: 4900, rate: 0.0275 }, { min: 4900, max: 7200, rate: 0.0375 }, { min: 7200, max: Infinity, rate: 0.0475 }
  ], standardDeduction: 6350 },
  OR: { name: 'Oregon', abbrev: 'OR', hasIncomeTax: true, brackets: [
    { min: 0, max: 4050, rate: 0.0475 }, { min: 4050, max: 10200, rate: 0.0675 }, { min: 10200, max: 125000, rate: 0.0875 },
    { min: 125000, max: Infinity, rate: 0.099 }
  ], standardDeduction: 2745, notes: 'No sales tax, so income tax rates are high' },
  PA: { name: 'Pennsylvania', abbrev: 'PA', hasIncomeTax: true, flatRate: 0.0307, notes: 'Flat rate. Local taxes may apply (up to 3.8% in Philadelphia).' },
  RI: { name: 'Rhode Island', abbrev: 'RI', hasIncomeTax: true, brackets: [
    { min: 0, max: 73450, rate: 0.0375 }, { min: 73450, max: 166950, rate: 0.0475 }, { min: 166950, max: Infinity, rate: 0.0599 }
  ], standardDeduction: 10550 },
  SC: { name: 'South Carolina', abbrev: 'SC', hasIncomeTax: true, brackets: [
    { min: 0, max: 3460, rate: 0 }, { min: 3460, max: 17330, rate: 0.03 }, { min: 17330, max: Infinity, rate: 0.064 }
  ], standardDeduction: 14600 },
  SD: { name: 'South Dakota', abbrev: 'SD', hasIncomeTax: false, notes: 'No state income tax' },
  TN: { name: 'Tennessee', abbrev: 'TN', hasIncomeTax: false, notes: 'No state income tax (Hall Tax on investment income repealed 2021)' },
  TX: { name: 'Texas', abbrev: 'TX', hasIncomeTax: false, notes: 'No state income tax' },
  UT: { name: 'Utah', abbrev: 'UT', hasIncomeTax: true, flatRate: 0.0465, notes: 'Flat rate' },
  VT: { name: 'Vermont', abbrev: 'VT', hasIncomeTax: true, brackets: [
    { min: 0, max: 45400, rate: 0.0335 }, { min: 45400, max: 110050, rate: 0.066 }, { min: 110050, max: 229550, rate: 0.076 },
    { min: 229550, max: Infinity, rate: 0.0875 }
  ], standardDeduction: 7000 },
  VA: { name: 'Virginia', abbrev: 'VA', hasIncomeTax: true, brackets: [
    { min: 0, max: 3000, rate: 0.02 }, { min: 3000, max: 5000, rate: 0.03 }, { min: 5000, max: 17000, rate: 0.05 },
    { min: 17000, max: Infinity, rate: 0.0575 }
  ], standardDeduction: 8000 },
  WA: { name: 'Washington', abbrev: 'WA', hasIncomeTax: false, notes: 'No state income tax. 7% capital gains tax on gains over $270K.' },
  WV: { name: 'West Virginia', abbrev: 'WV', hasIncomeTax: true, brackets: [
    { min: 0, max: 10000, rate: 0.0236 }, { min: 10000, max: 25000, rate: 0.0315 }, { min: 25000, max: 40000, rate: 0.0354 },
    { min: 40000, max: 60000, rate: 0.0472 }, { min: 60000, max: Infinity, rate: 0.0512 }
  ], standardDeduction: 2000 },
  WI: { name: 'Wisconsin', abbrev: 'WI', hasIncomeTax: true, brackets: [
    { min: 0, max: 14320, rate: 0.035 }, { min: 14320, max: 28640, rate: 0.044 }, { min: 28640, max: 315310, rate: 0.053 },
    { min: 315310, max: Infinity, rate: 0.0765 }
  ], standardDeduction: 12760 },
  WY: { name: 'Wyoming', abbrev: 'WY', hasIncomeTax: false, notes: 'No state income tax' },
  DC: { name: 'District of Columbia', abbrev: 'DC', hasIncomeTax: true, brackets: [
    { min: 0, max: 10000, rate: 0.04 }, { min: 10000, max: 40000, rate: 0.06 }, { min: 40000, max: 60000, rate: 0.065 },
    { min: 60000, max: 250000, rate: 0.085 }, { min: 250000, max: 500000, rate: 0.0925 }, { min: 500000, max: 1000000, rate: 0.0975 },
    { min: 1000000, max: Infinity, rate: 0.1075 }
  ], standardDeduction: 14600 },
};

// Common freelancer deductions
export interface DeductionItem {
  id: string;
  name: string;
  description: string;
  category: 'business' | 'health' | 'retirement' | 'vehicle' | 'home_office';
  avgAmount?: number;
}

export const COMMON_DEDUCTIONS: DeductionItem[] = [
  { id: 'home_office', name: 'Home Office', description: 'Simplified: $5/sq ft, max 300 sq ft ($1,500). Or actual expenses pro-rated by office %.', category: 'home_office', avgAmount: 1500 },
  { id: 'health_insurance', name: 'Health Insurance Premiums', description: 'Self-employed health insurance deduction (above-the-line). Includes dental and long-term care.', category: 'health', avgAmount: 7200 },
  { id: 'sep_ira', name: 'SEP-IRA / Solo 401(k)', description: 'Up to 25% of net SE income (max $69,000 for 2024). Reduces both income tax and SE tax basis.', category: 'retirement', avgAmount: 10000 },
  { id: 'vehicle', name: 'Vehicle / Mileage', description: 'Standard rate: $0.67/mile (2024). Track business miles separately from personal.', category: 'vehicle', avgAmount: 5000 },
  { id: 'software', name: 'Software & Subscriptions', description: 'Business tools, SaaS subscriptions, cloud hosting, domain names.', category: 'business', avgAmount: 2400 },
  { id: 'equipment', name: 'Equipment & Supplies', description: 'Computer, monitor, desk, office supplies. Section 179 for full-year deduction.', category: 'business', avgAmount: 3000 },
  { id: 'education', name: 'Education & Training', description: 'Courses, books, conferences related to your current business.', category: 'business', avgAmount: 1500 },
  { id: 'professional', name: 'Professional Services', description: 'Accountant, attorney, bookkeeping fees.', category: 'business', avgAmount: 2000 },
  { id: 'marketing', name: 'Marketing & Advertising', description: 'Website hosting, ads, business cards, portfolio sites.', category: 'business', avgAmount: 1800 },
  { id: 'phone_internet', name: 'Phone & Internet', description: 'Business percentage of phone and internet bills.', category: 'business', avgAmount: 1200 },
  { id: 'meals', name: 'Business Meals', description: '50% deductible for meals with clients/prospects. Must document business purpose.', category: 'business', avgAmount: 1000 },
  { id: 'coworking', name: 'Coworking / Rent', description: 'Coworking membership, office rent, shared workspace fees.', category: 'business', avgAmount: 3600 },
];
