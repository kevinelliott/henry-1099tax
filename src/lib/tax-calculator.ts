import {
  FEDERAL_BRACKETS,
  STANDARD_DEDUCTION,
  SE_SOCIAL_SECURITY_CAP,
  SE_SOCIAL_SECURITY_RATE,
  SE_MEDICARE_RATE,
  SE_ADDITIONAL_MEDICARE_THRESHOLD,
  SE_ADDITIONAL_MEDICARE_RATE,
  STATE_TAX_DATA,
  QUARTERLY_DUE_DATES,
  type FilingStatus,
  type TaxBracket,
} from './tax-data';

export interface TaxInput {
  annualIncome: number;
  filingStatus: FilingStatus;
  stateCode: string;
  deductions: number;
  useStandardDeduction: boolean;
  otherIncome: number; // W-2 or other non-SE income
  alreadyPaid: number; // estimated taxes already paid this year
}

export interface TaxBreakdown {
  // Income
  grossIncome: number;
  netSelfEmploymentIncome: number; // after 92.35% adjustment
  deductibleSETax: number; // half of SE tax
  adjustedGrossIncome: number;
  taxableIncome: number;
  effectiveDeduction: number;

  // Self-Employment Tax
  socialSecurityTax: number;
  medicareTax: number;
  additionalMedicareTax: number;
  totalSETax: number;

  // Federal Income Tax
  federalIncomeTax: number;
  federalEffectiveRate: number;
  federalMarginalRate: number;

  // State Tax
  stateTax: number;
  stateName: string;
  stateEffectiveRate: number;

  // Totals
  totalTax: number;
  totalEffectiveRate: number;
  takeHomePay: number;
  takeHomeMonthly: number;

  // Quarterly
  quarterlyPayment: number;
  quarterlyDueDates: typeof QUARTERLY_DUE_DATES;
  nextDueDate: { quarter: string; dueDate: string; label: string; daysUntil: number } | null;
  alreadyPaid: number;
  remainingOwed: number;

  // Salary Equivalent
  salaryEquivalent: number; // What W-2 salary this equals after accounting for employer FICA match

  // Breakdown percentages
  seTaxPercent: number;
  federalPercent: number;
  statePercent: number;
}

function calculateBracketTax(income: number, brackets: TaxBracket[]): { tax: number; marginalRate: number } {
  let tax = 0;
  let marginalRate = 0;
  for (const bracket of brackets) {
    if (income <= bracket.min) break;
    const taxableInBracket = Math.min(income, bracket.max) - bracket.min;
    tax += taxableInBracket * bracket.rate;
    marginalRate = bracket.rate;
  }
  return { tax, marginalRate };
}

export function calculateTaxes(input: TaxInput): TaxBreakdown {
  const grossIncome = input.annualIncome;

  // Step 1: Self-Employment Tax
  const netSEIncome = grossIncome * 0.9235; // 92.35% of SE income is taxable for SE tax

  // Social Security (12.4% up to cap, considering other income)
  const ssCap = Math.max(0, SE_SOCIAL_SECURITY_CAP - input.otherIncome);
  const ssIncome = Math.min(netSEIncome, ssCap);
  const socialSecurityTax = ssIncome * SE_SOCIAL_SECURITY_RATE;

  // Medicare (2.9% on all SE income)
  const medicareTax = netSEIncome * SE_MEDICARE_RATE;

  // Additional Medicare (0.9% over threshold)
  const totalIncome = grossIncome + input.otherIncome;
  const medicareThreshold = SE_ADDITIONAL_MEDICARE_THRESHOLD[input.filingStatus];
  const additionalMedicareTax = totalIncome > medicareThreshold
    ? (totalIncome - medicareThreshold) * SE_ADDITIONAL_MEDICARE_RATE
    : 0;

  const totalSETax = socialSecurityTax + medicareTax + additionalMedicareTax;
  const deductibleSETax = (socialSecurityTax + medicareTax) / 2; // Deduct half of SE tax

  // Step 2: Federal Income Tax
  const agi = grossIncome + input.otherIncome - deductibleSETax;

  const standardDed = STANDARD_DEDUCTION[input.filingStatus];
  const effectiveDeduction = input.useStandardDeduction
    ? standardDed
    : Math.max(input.deductions, standardDed);

  const taxableIncome = Math.max(0, agi - effectiveDeduction);
  const { tax: federalIncomeTax, marginalRate: federalMarginalRate } = calculateBracketTax(
    taxableIncome,
    FEDERAL_BRACKETS[input.filingStatus]
  );
  const federalEffectiveRate = grossIncome > 0 ? federalIncomeTax / grossIncome : 0;

  // Step 3: State Tax
  const stateInfo = STATE_TAX_DATA[input.stateCode];
  let stateTax = 0;
  if (stateInfo?.hasIncomeTax) {
    const stateDeduction = stateInfo.standardDeduction || 0;
    const stateTaxableIncome = Math.max(0, grossIncome - stateDeduction);

    if (stateInfo.flatRate) {
      stateTax = stateTaxableIncome * stateInfo.flatRate;
    } else if (stateInfo.brackets) {
      stateTax = calculateBracketTax(stateTaxableIncome, stateInfo.brackets).tax;
    }
  }
  const stateEffectiveRate = grossIncome > 0 ? stateTax / grossIncome : 0;

  // Step 4: Totals
  const totalTax = totalSETax + federalIncomeTax + stateTax;
  const totalEffectiveRate = grossIncome > 0 ? totalTax / grossIncome : 0;
  const takeHomePay = grossIncome - totalTax;
  const takeHomeMonthly = takeHomePay / 12;

  // Step 5: Quarterly Payments
  const quarterlyPayment = totalTax / 4;

  // Next due date
  const now = new Date();
  let nextDueDate: TaxBreakdown['nextDueDate'] = null;
  for (const q of QUARTERLY_DUE_DATES) {
    const due = new Date(q.dueDate);
    const daysUntil = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntil >= 0) {
      nextDueDate = { quarter: q.quarter, dueDate: q.dueDate, label: q.label, daysUntil };
      break;
    }
  }

  // Remaining owed
  const remainingOwed = Math.max(0, totalTax - input.alreadyPaid);

  // Step 6: Salary Equivalent
  // A W-2 employee's employer pays 7.65% FICA match
  // So a freelancer earning $X is equivalent to a W-2 salary of roughly $X / 1.0765 minus extra costs
  // More accurately: take-home pay + benefits (health ins ~$7,200/yr avg individual)
  const salaryEquivalent = takeHomePay * 0.85; // Rough: 85% of take-home to account for benefits gap

  return {
    grossIncome,
    netSelfEmploymentIncome: netSEIncome,
    deductibleSETax,
    adjustedGrossIncome: agi,
    taxableIncome,
    effectiveDeduction,
    socialSecurityTax,
    medicareTax,
    additionalMedicareTax,
    totalSETax,
    federalIncomeTax,
    federalEffectiveRate,
    federalMarginalRate,
    stateTax,
    stateName: stateInfo?.name || 'Unknown',
    stateEffectiveRate,
    totalTax,
    totalEffectiveRate,
    takeHomePay,
    takeHomeMonthly,
    quarterlyPayment,
    quarterlyDueDates: QUARTERLY_DUE_DATES,
    nextDueDate,
    alreadyPaid: input.alreadyPaid,
    remainingOwed,
    salaryEquivalent,
    seTaxPercent: grossIncome > 0 ? totalSETax / grossIncome : 0,
    federalPercent: federalEffectiveRate,
    statePercent: stateEffectiveRate,
  };
}

// Calculate what hourly rate a freelancer needs to match a W-2 salary
export function hourlyRateForSalary(
  targetSalary: number,
  filingStatus: FilingStatus,
  stateCode: string,
  billableHoursPerWeek: number = 25,
  weeksPerYear: number = 48
): { hourlyRate: number; annualGross: number; breakdown: TaxBreakdown } {
  // Iterate to find the gross income that yields the target take-home
  let low = targetSalary;
  let high = targetSalary * 2.5;

  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2;
    const result = calculateTaxes({
      annualIncome: mid,
      filingStatus,
      stateCode,
      deductions: 0,
      useStandardDeduction: true,
      otherIncome: 0,
      alreadyPaid: 0,
    });

    if (result.takeHomePay < targetSalary) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const annualGross = Math.ceil((low + high) / 2);
  const billableHours = billableHoursPerWeek * weeksPerYear;
  const hourlyRate = Math.ceil(annualGross / billableHours);

  return {
    hourlyRate,
    annualGross,
    breakdown: calculateTaxes({
      annualIncome: annualGross,
      filingStatus,
      stateCode,
      deductions: 0,
      useStandardDeduction: true,
      otherIncome: 0,
      alreadyPaid: 0,
    }),
  };
}
