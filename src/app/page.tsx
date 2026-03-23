'use client';

import { useState, useMemo, useCallback } from 'react';
import { calculateTaxes, hourlyRateForSalary, type TaxBreakdown } from '@/lib/tax-calculator';
import { STATE_TAX_DATA, COMMON_DEDUCTIONS, type FilingStatus } from '@/lib/tax-data';

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function formatPercent(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

const STATES = Object.entries(STATE_TAX_DATA)
  .map(([code, info]) => ({ code, name: info.name }))
  .sort((a, b) => a.name.localeCompare(b.name));

// Donut chart component
function TaxDonut({ breakdown }: { breakdown: TaxBreakdown }) {
  const segments = [
    { label: 'Take Home', pct: 1 - breakdown.totalEffectiveRate, color: '#22c55e' },
    { label: 'SE Tax', pct: breakdown.seTaxPercent, color: '#f59e0b' },
    { label: 'Federal', pct: breakdown.federalPercent, color: '#ef4444' },
    { label: 'State', pct: breakdown.statePercent, color: '#8b5cf6' },
  ];

  let cumulative = 0;
  const size = 180;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
        {segments.map((seg, i) => {
          const offset = cumulative * circumference;
          cumulative += seg.pct;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${seg.pct * circumference} ${circumference}`}
              strokeDashoffset={-offset}
              className="transition-all duration-500"
            />
          );
        })}
      </svg>
      <div className="flex flex-wrap justify-center gap-3">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-zinc-400">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
            {seg.label} {formatPercent(seg.pct)}
          </div>
        ))}
      </div>
    </div>
  );
}

// Deadline countdown component
function DeadlineCountdown({ nextDue }: { nextDue: TaxBreakdown['nextDueDate'] }) {
  if (!nextDue) return null;
  const urgent = nextDue.daysUntil <= 30;
  const critical = nextDue.daysUntil <= 14;

  return (
    <div className={`rounded-xl border p-5 ${
      critical ? 'border-red-500/50 bg-red-950/30' :
      urgent ? 'border-amber-500/40 bg-amber-950/20' :
      'border-zinc-800 bg-zinc-900/50'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-zinc-400">Next Payment Due</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
          critical ? 'bg-red-500/20 text-red-400 pulse-urgent' :
          urgent ? 'bg-amber-500/20 text-amber-400' :
          'bg-emerald-500/15 text-emerald-400'
        }`}>
          {nextDue.quarter}
        </span>
      </div>
      <div className="text-2xl font-bold mb-1">
        <span className={critical ? 'text-red-400' : urgent ? 'text-amber-400' : 'text-white'}>
          {nextDue.daysUntil}
        </span>
        <span className="text-zinc-500 text-base ml-1">days</span>
      </div>
      <div className="text-sm text-zinc-500">{nextDue.label}</div>
      {critical && (
        <div className="mt-3 text-xs text-red-400 font-medium">
          ⚠️ Penalty risk! Late payments incur ~8% annual interest.
        </div>
      )}
    </div>
  );
}

// Salary comparison component
function SalaryComparison({ breakdown }: { breakdown: TaxBreakdown }) {
  const equivalentSalary = breakdown.salaryEquivalent;
  const difference = breakdown.grossIncome - equivalentSalary;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
      <h3 className="text-sm font-medium text-zinc-400 mb-3">W-2 Salary Equivalent</h3>
      <div className="space-y-2">
        <div className="flex justify-between items-baseline">
          <span className="text-zinc-400 text-sm">Your freelance income</span>
          <span className="text-white font-semibold">{formatCurrency(breakdown.grossIncome)}</span>
        </div>
        <div className="flex justify-between items-baseline">
          <span className="text-zinc-400 text-sm">≈ W-2 salary equivalent</span>
          <span className="text-amber-400 font-semibold">{formatCurrency(equivalentSalary)}</span>
        </div>
        <div className="border-t border-zinc-800 pt-2 mt-2">
          <div className="flex justify-between items-baseline">
            <span className="text-zinc-500 text-xs">Self-employment premium</span>
            <span className="text-red-400 text-sm font-medium">−{formatCurrency(difference)}</span>
          </div>
          <p className="text-xs text-zinc-600 mt-2">
            This accounts for employer FICA match, health insurance, retirement, and other benefits a W-2 employer typically provides.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [income, setIncome] = useState<string>('');
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [stateCode, setStateCode] = useState('CA');
  const [otherIncome, setOtherIncome] = useState<string>('0');
  const [alreadyPaid, setAlreadyPaid] = useState<string>('0');
  const [useStandardDed, setUseStandardDed] = useState(true);
  const [customDeductions, setCustomDeductions] = useState<string>('0');
  const [selectedDeductions, setSelectedDeductions] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'estimate' | 'hourly' | 'deductions'>('estimate');
  const [showResults, setShowResults] = useState(false);

  // Hourly rate calculator
  const [targetSalary, setTargetSalary] = useState<string>('');
  const [billableHours, setBillableHours] = useState<string>('25');
  const [workWeeks, setWorkWeeks] = useState<string>('48');

  const breakdown = useMemo<TaxBreakdown | null>(() => {
    const inc = parseFloat(income);
    if (!inc || inc <= 0) return null;
    return calculateTaxes({
      annualIncome: inc,
      filingStatus,
      stateCode,
      deductions: useStandardDed ? 0 : parseFloat(customDeductions) || 0,
      useStandardDeduction: useStandardDed,
      otherIncome: parseFloat(otherIncome) || 0,
      alreadyPaid: parseFloat(alreadyPaid) || 0,
    });
  }, [income, filingStatus, stateCode, otherIncome, alreadyPaid, useStandardDed, customDeductions]);

  const hourlyResult = useMemo(() => {
    const target = parseFloat(targetSalary);
    if (!target || target <= 0) return null;
    return hourlyRateForSalary(
      target,
      filingStatus,
      stateCode,
      parseFloat(billableHours) || 25,
      parseFloat(workWeeks) || 48
    );
  }, [targetSalary, filingStatus, stateCode, billableHours, workWeeks]);

  const deductionTotal = useMemo(() => {
    return COMMON_DEDUCTIONS
      .filter(d => selectedDeductions.has(d.id))
      .reduce((sum, d) => sum + (d.avgAmount || 0), 0);
  }, [selectedDeductions]);

  const toggleDeduction = useCallback((id: string) => {
    setSelectedDeductions(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleCalculate = () => {
    if (parseFloat(income) > 0) {
      setShowResults(true);
    }
  };

  const stateInfo = STATE_TAX_DATA[stateCode];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <header className="border-b border-zinc-800/50">
        <div className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">
              <span className="text-emerald-400">1099</span>Tax
            </h1>
            <p className="text-xs text-zinc-500">Quarterly Tax Estimator</p>
          </div>
          <a href="#calculator" className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors">
            Calculate Now →
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 pt-16 pb-12">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
            Next quarterly payment due April 15, 2026
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold leading-tight mb-4">
            Stop guessing.{' '}
            <span className="text-emerald-400">Know your taxes.</span>
          </h2>
          <p className="text-lg text-zinc-400 mb-2 max-w-2xl">
            60 million freelancers in the US. Most don&apos;t know they owe quarterly taxes.
            Miss a payment? <span className="text-red-400 font-medium">8% penalty.</span>
          </p>
          <p className="text-zinc-500 mb-8 max-w-2xl">
            1099Tax calculates your federal, state, and self-employment tax across all 50 states.
            See exactly what you owe, when it&apos;s due, and what your freelance income
            <em> actually </em>equals as a salary.
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2 text-zinc-400">
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              50-state tax brackets
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              Self-employment tax
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              Quarterly deadlines
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              100% private — nothing leaves your browser
            </div>
          </div>
        </div>
      </section>

      {/* Main Calculator */}
      <section id="calculator" className="max-w-6xl mx-auto px-4 pb-20">
        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-zinc-900 rounded-lg p-1 max-w-md">
          {([
            ['estimate', '📊 Tax Estimate'],
            ['hourly', '⏱️ Hourly Rate'],
            ['deductions', '🧾 Deductions'],
          ] as [typeof activeTab, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                activeTab === key
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Input Panel */}
          <div className="lg:col-span-2">
            <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-6 sticky top-6">
              {activeTab === 'estimate' && (
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold mb-4">Your Numbers</h3>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">Annual 1099 Income</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                      <input
                        type="number"
                        value={income}
                        onChange={(e) => { setIncome(e.target.value); setShowResults(false); }}
                        placeholder="75,000"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-4 py-2.5 text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">Filing Status</label>
                    <select
                      value={filingStatus}
                      onChange={(e) => { setFilingStatus(e.target.value as FilingStatus); setShowResults(false); }}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:border-emerald-500 focus:outline-none transition-colors pr-8"
                    >
                      <option value="single">Single</option>
                      <option value="mfj">Married Filing Jointly</option>
                      <option value="hoh">Head of Household</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">State</label>
                    <select
                      value={stateCode}
                      onChange={(e) => { setStateCode(e.target.value); setShowResults(false); }}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:border-emerald-500 focus:outline-none transition-colors pr-8"
                    >
                      {STATES.map(s => (
                        <option key={s.code} value={s.code}>
                          {s.name} {STATE_TAX_DATA[s.code].hasIncomeTax ? '' : '(No Income Tax)'}
                        </option>
                      ))}
                    </select>
                    {stateInfo?.notes && (
                      <p className="text-xs text-zinc-600 mt-1">{stateInfo.notes}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">Other Income (W-2, etc.)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                      <input
                        type="number"
                        value={otherIncome}
                        onChange={(e) => { setOtherIncome(e.target.value); setShowResults(false); }}
                        placeholder="0"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-4 py-2.5 text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">Already Paid (Estimated Taxes)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                      <input
                        type="number"
                        value={alreadyPaid}
                        onChange={(e) => { setAlreadyPaid(e.target.value); setShowResults(false); }}
                        placeholder="0"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-4 py-2.5 text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="checkbox"
                        id="standardDed"
                        checked={useStandardDed}
                        onChange={(e) => { setUseStandardDed(e.target.checked); setShowResults(false); }}
                        className="rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
                      />
                      <label htmlFor="standardDed" className="text-sm text-zinc-400">Use standard deduction</label>
                    </div>
                    {!useStandardDed && (
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                        <input
                          type="number"
                          value={customDeductions}
                          onChange={(e) => { setCustomDeductions(e.target.value); setShowResults(false); }}
                          placeholder="Itemized deductions"
                          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-4 py-2.5 text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleCalculate}
                    disabled={!income || parseFloat(income) <= 0}
                    className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold transition-colors"
                  >
                    Calculate My Taxes
                  </button>
                </div>
              )}

              {activeTab === 'hourly' && (
                <div className="space-y-5">
                  <h3 className="text-lg font-semibold mb-4">What Should I Charge?</h3>
                  <p className="text-sm text-zinc-500 mb-4">
                    Enter your desired take-home pay (like a W-2 salary) and we&apos;ll calculate the hourly rate you need to charge.
                  </p>

                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">Desired Annual Take-Home</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                      <input
                        type="number"
                        value={targetSalary}
                        onChange={(e) => setTargetSalary(e.target.value)}
                        placeholder="75,000"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-4 py-2.5 text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm text-zinc-400 mb-1.5">Billable hrs/week</label>
                      <input
                        type="number"
                        value={billableHours}
                        onChange={(e) => setBillableHours(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-zinc-400 mb-1.5">Work weeks/year</label>
                      <input
                        type="number"
                        value={workWeeks}
                        onChange={(e) => setWorkWeeks(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="text-xs text-zinc-600">
                    💡 Most freelancers bill 20-30 hours/week (admin, marketing, invoicing eat the rest). We default to 25 hrs × 48 weeks.
                  </div>

                  {/* State selector (reused) */}
                  <div>
                    <label className="block text-sm text-zinc-400 mb-1.5">State</label>
                    <select
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-white focus:border-emerald-500 focus:outline-none transition-colors pr-8"
                    >
                      {STATES.map(s => (
                        <option key={s.code} value={s.code}>
                          {s.name} {STATE_TAX_DATA[s.code].hasIncomeTax ? '' : '(No Income Tax)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'deductions' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold mb-2">Deduction Checklist</h3>
                  <p className="text-sm text-zinc-500 mb-4">
                    Common freelancer deductions. Check the ones that apply to you.
                  </p>

                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {COMMON_DEDUCTIONS.map(d => (
                      <button
                        key={d.id}
                        onClick={() => toggleDeduction(d.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          selectedDeductions.has(d.id)
                            ? 'border-emerald-500/40 bg-emerald-950/20'
                            : 'border-zinc-800 bg-zinc-800/50 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="text-sm font-medium flex items-center gap-2">
                              {selectedDeductions.has(d.id) ? '✅' : '⬜'} {d.name}
                            </div>
                            <p className="text-xs text-zinc-500 mt-1 ml-6">{d.description}</p>
                          </div>
                          {d.avgAmount && (
                            <span className="text-xs text-zinc-500 whitespace-nowrap ml-2">
                              ~{formatCurrency(d.avgAmount)}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-zinc-800 pt-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-zinc-400">Estimated Total Deductions</span>
                      <span className="text-lg font-bold text-emerald-400">{formatCurrency(deductionTotal)}</span>
                    </div>
                    <p className="text-xs text-zinc-600 mt-1">
                      These are average amounts. Adjust your actual numbers in the Tax Estimate tab under itemized deductions.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-3 space-y-6">
            {activeTab === 'estimate' && showResults && breakdown && (
              <>
                {/* Big Numbers */}
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5 text-center">
                    <div className="text-sm text-zinc-500 mb-1">Total Annual Tax</div>
                    <div className="text-3xl font-bold text-red-400 animate-count">
                      {formatCurrency(breakdown.totalTax)}
                    </div>
                    <div className="text-xs text-zinc-600 mt-1">{formatPercent(breakdown.totalEffectiveRate)} effective</div>
                  </div>
                  <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5 text-center">
                    <div className="text-sm text-zinc-500 mb-1">Quarterly Payment</div>
                    <div className="text-3xl font-bold text-amber-400 animate-count">
                      {formatCurrency(breakdown.quarterlyPayment)}
                    </div>
                    <div className="text-xs text-zinc-600 mt-1">Due 4× per year</div>
                  </div>
                  <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5 text-center">
                    <div className="text-sm text-zinc-500 mb-1">Take Home Pay</div>
                    <div className="text-3xl font-bold text-emerald-400 animate-count">
                      {formatCurrency(breakdown.takeHomePay)}
                    </div>
                    <div className="text-xs text-zinc-600 mt-1">{formatCurrency(breakdown.takeHomeMonthly)}/mo</div>
                  </div>
                </div>

                {/* Deadline + Donut */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <DeadlineCountdown nextDue={breakdown.nextDueDate} />
                  <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5 flex items-center justify-center">
                    <TaxDonut breakdown={breakdown} />
                  </div>
                </div>

                {/* Remaining Balance */}
                {breakdown.alreadyPaid > 0 && (
                  <div className={`rounded-xl border p-5 ${
                    breakdown.remainingOwed > 0
                      ? 'border-amber-500/30 bg-amber-950/20'
                      : 'border-emerald-500/30 bg-emerald-950/20'
                  }`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="text-sm text-zinc-400">Already Paid</div>
                        <div className="text-xl font-bold text-white">{formatCurrency(breakdown.alreadyPaid)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-zinc-400">Still Owed</div>
                        <div className={`text-xl font-bold ${breakdown.remainingOwed > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {breakdown.remainingOwed > 0 ? formatCurrency(breakdown.remainingOwed) : 'Overpaid! 🎉'}
                        </div>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-3 h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          breakdown.remainingOwed > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, (breakdown.alreadyPaid / breakdown.totalTax) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Tax Breakdown Detail */}
                <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-6">
                  <h3 className="text-lg font-semibold mb-4">Full Breakdown</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-zinc-800/50">
                      <span className="text-zinc-400">Gross 1099 Income</span>
                      <span className="font-semibold">{formatCurrency(breakdown.grossIncome)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-zinc-800/50">
                      <span className="text-zinc-400">½ SE Tax Deduction</span>
                      <span className="text-emerald-400">−{formatCurrency(breakdown.deductibleSETax)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-zinc-800/50">
                      <span className="text-zinc-400">Adjusted Gross Income</span>
                      <span className="font-semibold">{formatCurrency(breakdown.adjustedGrossIncome)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-zinc-800/50">
                      <span className="text-zinc-400">Deduction ({useStandardDed ? 'Standard' : 'Itemized'})</span>
                      <span className="text-emerald-400">−{formatCurrency(breakdown.effectiveDeduction)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-zinc-800/50">
                      <span className="text-zinc-400">Taxable Income</span>
                      <span className="font-semibold">{formatCurrency(breakdown.taxableIncome)}</span>
                    </div>

                    <div className="pt-3 space-y-2">
                      <div className="text-sm font-medium text-zinc-300">Self-Employment Tax</div>
                      <div className="flex justify-between pl-4">
                        <span className="text-zinc-500 text-sm">Social Security (12.4%)</span>
                        <span className="text-amber-400">{formatCurrency(breakdown.socialSecurityTax)}</span>
                      </div>
                      <div className="flex justify-between pl-4">
                        <span className="text-zinc-500 text-sm">Medicare (2.9%)</span>
                        <span className="text-amber-400">{formatCurrency(breakdown.medicareTax)}</span>
                      </div>
                      {breakdown.additionalMedicareTax > 0 && (
                        <div className="flex justify-between pl-4">
                          <span className="text-zinc-500 text-sm">Additional Medicare (0.9%)</span>
                          <span className="text-amber-400">{formatCurrency(breakdown.additionalMedicareTax)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pl-4 border-t border-zinc-800/50 pt-1">
                        <span className="text-zinc-400 text-sm font-medium">Total SE Tax</span>
                        <span className="text-amber-400 font-semibold">{formatCurrency(breakdown.totalSETax)}</span>
                      </div>
                    </div>

                    <div className="pt-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-zinc-300">Federal Income Tax</span>
                        <span className="text-red-400 font-semibold">{formatCurrency(breakdown.federalIncomeTax)}</span>
                      </div>
                      <div className="flex justify-between pl-4">
                        <span className="text-zinc-500 text-sm">Marginal rate</span>
                        <span className="text-zinc-400">{formatPercent(breakdown.federalMarginalRate)}</span>
                      </div>
                      <div className="flex justify-between pl-4">
                        <span className="text-zinc-500 text-sm">Effective rate</span>
                        <span className="text-zinc-400">{formatPercent(breakdown.federalEffectiveRate)}</span>
                      </div>
                    </div>

                    <div className="pt-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-zinc-300">{breakdown.stateName} State Tax</span>
                        <span className="text-purple-400 font-semibold">{formatCurrency(breakdown.stateTax)}</span>
                      </div>
                      <div className="flex justify-between pl-4">
                        <span className="text-zinc-500 text-sm">Effective rate</span>
                        <span className="text-zinc-400">{formatPercent(breakdown.stateEffectiveRate)}</span>
                      </div>
                    </div>

                    <div className="border-t-2 border-zinc-700 pt-3 mt-4">
                      <div className="flex justify-between">
                        <span className="font-semibold">Total Tax</span>
                        <span className="font-bold text-lg text-red-400">{formatCurrency(breakdown.totalTax)}</span>
                      </div>
                      <div className="flex justify-between mt-2">
                        <span className="font-semibold text-emerald-400">Take Home</span>
                        <span className="font-bold text-lg text-emerald-400">{formatCurrency(breakdown.takeHomePay)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quarterly Schedule */}
                <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-6">
                  <h3 className="text-lg font-semibold mb-4">2026 Quarterly Schedule</h3>
                  <div className="space-y-3">
                    {breakdown.quarterlyDueDates.map((q) => {
                      const due = new Date(q.dueDate);
                      const now = new Date();
                      const isPast = due < now;
                      const isNext = breakdown.nextDueDate?.quarter === q.quarter;
                      return (
                        <div
                          key={q.quarter}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            isNext ? 'border-emerald-500/30 bg-emerald-950/20' :
                            isPast ? 'border-zinc-800/50 bg-zinc-900/30 opacity-60' :
                            'border-zinc-800 bg-zinc-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-sm font-bold w-8 ${isNext ? 'text-emerald-400' : 'text-zinc-500'}`}>
                              {q.quarter}
                            </span>
                            <div>
                              <div className="text-sm">{q.label}</div>
                              <div className="text-xs text-zinc-600">{q.period}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`font-semibold ${isNext ? 'text-emerald-400' : 'text-zinc-400'}`}>
                              {formatCurrency(breakdown.quarterlyPayment)}
                            </div>
                            {isPast && <div className="text-xs text-zinc-600">Past</div>}
                            {isNext && <div className="text-xs text-emerald-500">Next →</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 p-3 rounded-lg bg-zinc-800/50 border border-zinc-800">
                    <p className="text-xs text-zinc-500">
                      <strong className="text-zinc-400">Safe Harbor Rule:</strong> Pay at least 100% of last year&apos;s tax (110% if AGI &gt; $150K) in quarterly installments to avoid underpayment penalties. Use{' '}
                      <a href="https://www.irs.gov/forms-pubs/about-form-1040-es" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
                        IRS Form 1040-ES
                      </a>{' '}
                      to submit payments.
                    </p>
                  </div>
                </div>

                {/* Salary Equivalent */}
                <SalaryComparison breakdown={breakdown} />

                {/* Monthly Savings Target */}
                <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-6">
                  <h3 className="text-lg font-semibold mb-4">💰 Monthly Savings Target</h3>
                  <div className="text-center py-4">
                    <div className="text-sm text-zinc-500 mb-1">Set aside each month</div>
                    <div className="text-4xl font-bold text-emerald-400">
                      {formatCurrency(breakdown.totalTax / 12)}
                    </div>
                    <div className="text-sm text-zinc-500 mt-2">
                      That&apos;s {formatPercent(breakdown.totalEffectiveRate)} of your gross income
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                      <div className="text-xs text-zinc-500">Per Week</div>
                      <div className="text-lg font-semibold text-zinc-300">{formatCurrency(breakdown.totalTax / 52)}</div>
                    </div>
                    <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                      <div className="text-xs text-zinc-500">Per Day</div>
                      <div className="text-lg font-semibold text-zinc-300">{formatCurrency(breakdown.totalTax / 365)}</div>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-600 mt-3">
                    Pro tip: Open a separate savings account and auto-transfer this amount from every payment you receive. Never spend your tax money.
                  </p>
                </div>
              </>
            )}

            {activeTab === 'estimate' && !showResults && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="text-6xl mb-4">📊</div>
                <h3 className="text-xl font-semibold text-zinc-400 mb-2">Enter your income to get started</h3>
                <p className="text-sm text-zinc-600 max-w-sm">
                  We&apos;ll calculate your federal, state, and self-employment taxes instantly. All computation happens in your browser — your data never leaves this page.
                </p>
              </div>
            )}

            {activeTab === 'hourly' && (
              <>
                {hourlyResult ? (
                  <div className="space-y-6">
                    <div className="bg-zinc-900/80 rounded-2xl border border-emerald-500/30 p-8 text-center">
                      <div className="text-sm text-zinc-500 mb-2">You need to charge at least</div>
                      <div className="text-5xl font-bold text-emerald-400 mb-2">
                        ${hourlyResult.hourlyRate}/hr
                      </div>
                      <div className="text-zinc-500">
                        to take home {formatCurrency(parseFloat(targetSalary))}/year in {STATE_TAX_DATA[stateCode]?.name}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-4 text-center">
                        <div className="text-xs text-zinc-500 mb-1">Required Gross</div>
                        <div className="text-xl font-bold text-white">{formatCurrency(hourlyResult.annualGross)}</div>
                      </div>
                      <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-4 text-center">
                        <div className="text-xs text-zinc-500 mb-1">Total Tax</div>
                        <div className="text-xl font-bold text-red-400">{formatCurrency(hourlyResult.breakdown.totalTax)}</div>
                      </div>
                      <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-4 text-center">
                        <div className="text-xs text-zinc-500 mb-1">Billable Hours</div>
                        <div className="text-xl font-bold text-zinc-300">{(parseFloat(billableHours) || 25) * (parseFloat(workWeeks) || 48)}</div>
                      </div>
                    </div>

                    <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5">
                      <h4 className="text-sm font-medium text-zinc-300 mb-3">The Math</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Desired take-home</span>
                          <span className="text-white">{formatCurrency(parseFloat(targetSalary))}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">+ Federal tax</span>
                          <span className="text-red-400">+{formatCurrency(hourlyResult.breakdown.federalIncomeTax)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">+ SE tax (15.3%)</span>
                          <span className="text-amber-400">+{formatCurrency(hourlyResult.breakdown.totalSETax)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">+ State tax</span>
                          <span className="text-purple-400">+{formatCurrency(hourlyResult.breakdown.stateTax)}</span>
                        </div>
                        <div className="flex justify-between border-t border-zinc-800 pt-2">
                          <span className="text-zinc-300 font-medium">= Required gross income</span>
                          <span className="font-bold">{formatCurrency(hourlyResult.annualGross)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">÷ {(parseFloat(billableHours) || 25) * (parseFloat(workWeeks) || 48)} billable hours</span>
                          <span className="font-bold text-emerald-400">${hourlyResult.hourlyRate}/hr</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-5">
                      <h4 className="text-sm font-medium text-amber-400 mb-2">⚠️ Why freelancers undercharge</h4>
                      <ul className="text-sm text-zinc-400 space-y-1.5">
                        <li>• You only bill ~60% of your time (admin, marketing, invoicing = free)</li>
                        <li>• Self-employment tax adds 15.3% most employees never see</li>
                        <li>• No employer health insurance, 401k match, or paid time off</li>
                        <li>• A $50/hr rate ≠ $100K salary. It&apos;s closer to $42K after taxes and expenses.</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="text-6xl mb-4">⏱️</div>
                    <h3 className="text-xl font-semibold text-zinc-400 mb-2">Enter your desired take-home pay</h3>
                    <p className="text-sm text-zinc-600 max-w-sm">
                      We&apos;ll reverse-engineer the hourly rate you need to charge to actually net that amount after all taxes.
                    </p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'deductions' && (
              <div className="space-y-6">
                <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-6">
                  <h3 className="text-lg font-semibold mb-4">Selected Deductions Summary</h3>
                  {selectedDeductions.size > 0 ? (
                    <div className="space-y-2">
                      {COMMON_DEDUCTIONS.filter(d => selectedDeductions.has(d.id)).map(d => (
                        <div key={d.id} className="flex justify-between py-2 border-b border-zinc-800/50">
                          <span className="text-zinc-400">{d.name}</span>
                          <span className="text-emerald-400">{formatCurrency(d.avgAmount || 0)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-3 border-t border-zinc-700">
                        <span className="font-semibold">Total Estimated Deductions</span>
                        <span className="font-bold text-lg text-emerald-400">{formatCurrency(deductionTotal)}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-zinc-500 text-sm">Select deductions from the checklist to see your potential tax savings.</p>
                  )}
                </div>

                {selectedDeductions.size > 0 && (
                  <div className="bg-zinc-900/80 rounded-2xl border border-emerald-500/20 p-6">
                    <h3 className="text-lg font-semibold mb-2">Potential Tax Savings</h3>
                    <p className="text-sm text-zinc-500 mb-4">
                      Based on your selected deductions, here&apos;s what you could save:
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-center">
                        <div className="text-xs text-zinc-500 mb-1">At 22% bracket</div>
                        <div className="text-xl font-bold text-emerald-400">{formatCurrency(deductionTotal * 0.22)}</div>
                        <div className="text-xs text-zinc-600">Federal savings</div>
                      </div>
                      <div className="bg-zinc-800/50 rounded-lg p-4 text-center">
                        <div className="text-xs text-zinc-500 mb-1">At 32% bracket</div>
                        <div className="text-xl font-bold text-emerald-400">{formatCurrency(deductionTotal * 0.32)}</div>
                        <div className="text-xs text-zinc-600">Federal savings</div>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-600 mt-3">
                      Remember: Deductions only reduce your <em>taxable income</em>, not your tax bill dollar-for-dollar. Your actual savings depend on your marginal tax bracket.
                    </p>
                  </div>
                )}

                <div className="bg-zinc-900/80 rounded-xl border border-zinc-800 p-5">
                  <h4 className="text-sm font-medium text-zinc-300 mb-3">📋 Deduction Tips for Freelancers</h4>
                  <ul className="text-sm text-zinc-400 space-y-2">
                    <li>• <strong>Track everything.</strong> Use a separate business bank account and credit card.</li>
                    <li>• <strong>Home office:</strong> Simplified method ($5/sq ft, max $1,500) is easier. Actual method requires tracking utilities, rent, insurance proportionally.</li>
                    <li>• <strong>SEP-IRA:</strong> Contribute up to 25% of net SE income. Reduces income tax AND is your retirement. Max $69,000.</li>
                    <li>• <strong>Health insurance:</strong> 100% deductible above-the-line if you&apos;re not eligible for employer coverage.</li>
                    <li>• <strong>Mileage:</strong> $0.67/mile in 2024. Log every trip — the IRS wants date, destination, business purpose, and miles.</li>
                    <li>• <strong>Standard vs Itemized:</strong> Only itemize if your deductions exceed {formatCurrency(15000)} (single) or {formatCurrency(30000)} (MFJ).</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="border-t border-zinc-800 bg-zinc-900/30">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold mb-3">Tax Calendar & Reminders</h2>
            <p className="text-zinc-400">
              Never miss a quarterly deadline again. Get personalized reminders with your exact payment amount.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6">
              <div className="text-sm text-zinc-500 mb-1">Free</div>
              <div className="text-3xl font-bold mb-4">$0</div>
              <ul className="space-y-2 text-sm text-zinc-400 mb-6">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Unlimited tax calculations
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  50-state tax brackets
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Hourly rate calculator
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Deduction checklist
                </li>
              </ul>
              <div className="text-xs text-zinc-600">Currently using</div>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/10 p-6 relative">
              <div className="absolute -top-3 left-4 px-3 py-0.5 bg-emerald-500 text-xs font-bold rounded-full text-black">
                COMING SOON
              </div>
              <div className="text-sm text-emerald-400 mb-1">Pro</div>
              <div className="text-3xl font-bold mb-4">$4.99<span className="text-lg text-zinc-500">/yr</span></div>
              <ul className="space-y-2 text-sm text-zinc-400 mb-6">
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Everything in Free
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Email reminders before each deadline
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Income tracking throughout the year
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  PDF tax summary for your accountant
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Form 1040-ES pre-fill guide
                </li>
              </ul>
              <button className="w-full py-2.5 rounded-lg border border-emerald-500/30 text-emerald-400 text-sm font-medium hover:bg-emerald-500/10 transition-colors">
                Join Waitlist
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-sm text-zinc-600">
              <span className="text-emerald-400 font-semibold">1099</span>Tax — Built for freelancers who&apos;d rather work than worry about taxes.
            </div>
            <div className="text-xs text-zinc-700">
              Not tax advice. Consult a CPA for your specific situation. Estimates based on 2025/2026 rates.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
