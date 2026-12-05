import { BillingEstimate, Checklist, Expense, Invoice, NcrPunchItem, PlanOffering, QaDocument } from '../types';

/**
 * Deterministic invoice arithmetic matching backend Controllers.gs calculateInvoiceAmounts_().
 */
export function calculateInvoiceAmounts(
  subtotalInr: number,
  discountInr = 0,
  taxPct = 18
): {
  subtotal_inr: number;
  discount_inr: number;
  tax_pct: number;
  tax_inr: number;
  total_inr: number;
} {
  const sub = Math.max(0, Math.round(Number(subtotalInr || 0) * 100) / 100);
  const disc = Math.min(sub, Math.max(0, Math.round(Number(discountInr || 0) * 100) / 100));
  const taxable = Math.round((sub - disc) * 100) / 100;
  const rate = Math.max(0, Number(taxPct || 0));
  const taxInr = Math.round(taxable * (rate / 100) * 100) / 100;
  const totalInr = Math.round((taxable + taxInr) * 100) / 100;

  return {
    subtotal_inr: sub,
    discount_inr: disc,
    tax_pct: rate,
    tax_inr: taxInr,
    total_inr: totalInr
  };
}

/**
 * Deterministic transparent estimator for the Pricing & Pilot calculator.
 * Scales capacity blocks cleanly based on plan.max_projects.
 */
export function calculateBillingEstimate(
  plan: PlanOffering,
  months: number,
  packages: number,
  discountInr = 0,
  taxPct = 18
): BillingEstimate {
  const safeMonths = Math.max(1, Math.min(36, Math.floor(Number(months) || 1)));
  const safePackages = Math.max(1, Math.min(100, Math.floor(Number(packages) || 1)));
  const includedCapacity = Math.max(1, Number(plan.max_projects) || 1);
  const capacityBlocks = Math.ceil(safePackages / includedCapacity);

  const monthlyInr = Math.max(0, Number(plan.monthly_inr) || 0) * capacityBlocks;
  const rawSubtotal = monthlyInr * safeMonths;
  const amounts = calculateInvoiceAmounts(rawSubtotal, discountInr, taxPct);

  return {
    plan_code: plan.plan_code,
    months: safeMonths,
    packages: safePackages,
    monthly_inr: monthlyInr,
    subtotal_inr: amounts.subtotal_inr,
    discount_inr: amounts.discount_inr,
    tax_pct: amounts.tax_pct,
    tax_inr: amounts.tax_inr,
    total_inr: amounts.total_inr
  };
}

/**
 * Deterministic Revenue vs Expense financial summary for Admin dashboard.
 */
export function calculateFinancialSummary(
  invoices: Invoice[],
  expenses: Expense[]
): {
  paid_revenue_inr: number;
  pending_revenue_inr: number;
  total_expenses_inr: number;
  net_margin_inr: number;
} {
  let paid = 0;
  let pending = 0;
  for (const inv of invoices) {
    if (inv.status === 'PAID') {
      paid += Number(inv.total_inr || 0);
    } else if (inv.status !== 'VOID') {
      pending += Number(inv.total_inr || 0);
    }
  }

  let exp = 0;
  for (const e of expenses) {
    exp += Number(e.amount_inr || 0);
  }

  const paidRounded = Math.round(paid * 100) / 100;
  const pendingRounded = Math.round(pending * 100) / 100;
  const expRounded = Math.round(exp * 100) / 100;
  const netRounded = Math.round((paidRounded - expRounded) * 100) / 100;

  return {
    paid_revenue_inr: paidRounded,
    pending_revenue_inr: pendingRounded,
    total_expenses_inr: expRounded,
    net_margin_inr: netRounded
  };
}

/**
 * Deterministic Package Quality Readiness % matching backend Controllers.gs.
 */
export function calculateProjectReadiness(
  checklists: Checklist[],
  docs: QaDocument[],
  ncrs: NcrPunchItem[]
): number {
  if (checklists.length === 0 && docs.length === 0) return 0;

  const chkApproved = checklists.filter((c) => c.approval_status === 'APPROVED').length;
  const docApproved = docs.filter((d) => d.approval_status === 'APPROVED').length;
  const ncrClosed = ncrs.filter((n) => n.status === 'VERIFIED_CLOSED').length;

  const chkScore = checklists.length > 0 ? (chkApproved / checklists.length) * 40 : 0;
  const docScore = docs.length > 0 ? (docApproved / docs.length) * 35 : 0;
  const ncrScore = ncrs.length > 0 ? (ncrClosed / ncrs.length) * 25 : 25;

  const maxPossible = (checklists.length > 0 ? 40 : 0) + (docs.length > 0 ? 35 : 0) + 25;
  const pct = maxPossible > 0 ? Math.round(((chkScore + docScore + ncrScore) / maxPossible) * 100) : 0;
  return Math.max(0, Math.min(100, pct));
}

export function formatInr(amount: number | string): string {
  const num = Number(amount || 0);
  if (isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2
  }).format(num);
}

export function formatDateShort(raw: string | undefined | null): string {
  if (!raw) return '—';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dt = new Date(str);
  if (isNaN(dt.getTime())) return str;
  return dt.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

export function safeJsonParse<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isTruthyCell(val: boolean | string | undefined): boolean {
  return val === true || String(val).toUpperCase() === 'TRUE';
}
