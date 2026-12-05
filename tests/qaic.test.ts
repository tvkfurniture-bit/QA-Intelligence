import { describe, expect, it } from 'vitest';
import { APP_CONFIG, REFERENCE_PLANS_CATALOG } from '../src/config/constants';
import { Checklist, Expense, Invoice, NcrPunchItem, QaDocument } from '../src/types';
import {
  calculateBillingEstimate,
  calculateFinancialSummary,
  calculateInvoiceAmounts,
  calculateProjectReadiness,
  formatDateShort,
  formatInr,
  isTruthyCell,
  safeJsonParse
} from '../src/utils/calculations';

describe('QAIC Deterministic Billing & Financial Calculations', () => {
  it('computes exact GST invoice amounts without discount', () => {
    const res = calculateInvoiceAmounts(25000, 0, 18);
    expect(res).toEqual({
      subtotal_inr: 25000,
      discount_inr: 0,
      tax_pct: 18,
      tax_inr: 4500,
      total_inr: 29500
    });
  });

  it('caps discount at subtotal so taxable base never goes negative', () => {
    const res = calculateInvoiceAmounts(25000, 40000, 18);
    expect(res.discount_inr).toBe(25000);
    expect(res.tax_inr).toBe(0);
    expect(res.total_inr).toBe(25000 - 25000);
  });

  it('handles fractional rounding deterministically to 2 decimal places', () => {
    const res = calculateInvoiceAmounts(1000.333, 100.111, 18);
    expect(res.subtotal_inr).toBe(1000.33);
    expect(res.discount_inr).toBe(100.11);
    expect(res.tax_inr).toBe(162.04);
    expect(res.total_inr).toBe(1062.26);
  });

  it('scales pilot estimator capacity blocks accurately by max_projects', () => {
    const pilotPlan = REFERENCE_PLANS_CATALOG[0]; // PILOT_SINGLE: ₹25,000, max_projects: 1
    const single = calculateBillingEstimate(pilotPlan, 1, 1, 0, 18);
    expect(single.monthly_inr).toBe(25000);
    expect(single.total_inr).toBe(29500);

    const twoPackagesTwoMonths = calculateBillingEstimate(pilotPlan, 2, 2, 0, 18);
    expect(twoPackagesTwoMonths.monthly_inr).toBe(50000);
    expect(twoPackagesTwoMonths.subtotal_inr).toBe(100000);
    expect(twoPackagesTwoMonths.tax_inr).toBe(18000);
    expect(twoPackagesTwoMonths.total_inr).toBe(118000);
  });

  it('computes Revenue vs Expenses net margin ignoring VOID invoices', () => {
    const invoices = [
      { status: 'PAID', total_inr: 76700 },
      { status: 'PROOF_SUBMITTED', total_inr: 29500 },
      { status: 'UNPAID', total_inr: 10000 },
      { status: 'VOID', total_inr: 99999 }
    ] as Invoice[];

    const expenses = [
      { amount_inr: 12000 },
      { amount_inr: 4500.5 }
    ] as Expense[];

    const summary = calculateFinancialSummary(invoices, expenses);
    expect(summary.paid_revenue_inr).toBe(76700);
    expect(summary.pending_revenue_inr).toBe(39500);
    expect(summary.total_expenses_inr).toBe(16500.5);
    expect(summary.net_margin_inr).toBe(60199.5);
  });
});

describe('QAIC Deterministic Project Readiness Calculations', () => {
  it('returns 0% when no checklists or documents exist', () => {
    expect(calculateProjectReadiness([], [], [])).toBe(0);
  });

  it('returns 100% when all checklists & docs are approved and all NCRs are closed', () => {
    const checklists = [{ approval_status: 'APPROVED' }, { approval_status: 'APPROVED' }] as Checklist[];
    const docs = [{ approval_status: 'APPROVED' }] as QaDocument[];
    const ncrs = [{ status: 'VERIFIED_CLOSED' }] as NcrPunchItem[];

    expect(calculateProjectReadiness(checklists, docs, ncrs)).toBe(100);
  });

  it('weights checklists (40), docs (35), and NCR closure (25) accurately for partial completion', () => {
    const checklists = [{ approval_status: 'APPROVED' }, { approval_status: 'SUBMITTED' }] as Checklist[];
    const docs = [{ approval_status: 'APPROVED' }, { approval_status: 'PENDING' }] as QaDocument[];
    const ncrs = [{ status: 'OPEN' }] as NcrPunchItem[];

    // 0.5*40 + 0.5*35 + 0*25 = 20 + 17.5 + 0 = 37.5 -> rounded to 38
    expect(calculateProjectReadiness(checklists, docs, ncrs)).toBe(38);
  });
});

describe('QAIC Formatting, Parsing & Configuration Invariants', () => {
  it('formats INR amounts with ₹ currency symbol', () => {
    expect(formatInr(25000)).toContain('25,000');
    expect(formatInr(135000)).toContain('1,35,000');
  });

  it('parses JSON safely with fallback on malformed input', () => {
    expect(safeJsonParse<string[]>('["a","b"]', [])).toEqual(['a', 'b']);
    expect(safeJsonParse<string[]>('not-json', ['fallback'])).toEqual(['fallback']);
  });

  it('evaluates Google Sheets boolean cells consistently', () => {
    expect(isTruthyCell(true)).toBe(true);
    expect(isTruthyCell('TRUE')).toBe(true);
    expect(isTruthyCell('true')).toBe(true);
    expect(isTruthyCell(false)).toBe(false);
    expect(isTruthyCell('FALSE')).toBe(false);
  });

  it('formats YYYY-MM-DD dates cleanly and handles empty values', () => {
    expect(formatDateShort('2025-05-12')).toBe('2025-05-12');
    expect(formatDateShort('')).toBe('—');
  });

  it('enforces 5 MB upload guardrail and illustrative ₹20k–₹1.5L plan bounds', () => {
    expect(APP_CONFIG.MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
    expect(APP_CONFIG.ALLOWED_MIME_TYPES).toEqual(['application/pdf', 'image/png', 'image/jpeg']);

    for (const plan of REFERENCE_PLANS_CATALOG) {
      expect(plan.monthly_inr).toBeGreaterThanOrEqual(20000);
      expect(plan.monthly_inr).toBeLessThanOrEqual(150000);
    }
  });
});
