import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  FolderCheck,
  HardHat,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench
} from 'lucide-react';
import {
  APP_CONFIG,
  CUSTOMER_SEGMENTS,
  REFERENCE_PLANS_CATALOG,
  isBackendConfigured
} from '../config/constants';
import { api } from '../services/api';
import { PlanOffering } from '../types';
import { calculateBillingEstimate, formatInr, isTruthyCell, safeJsonParse } from '../utils/calculations';
import { PublicLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  HeroQaDiagramSvg,
  ShareButtons,
  StatusPill,
  useToast
} from '../components/UI';

function usePublicPlans(): { plans: PlanOffering[]; taxPct: number; isLive: boolean; loading: boolean } {
  const [plans, setPlans] = useState<PlanOffering[]>(REFERENCE_PLANS_CATALOG);
  const [taxPct, setTaxPct] = useState<number>(APP_CONFIG.DEFAULT_TAX_PCT);
  const [isLive, setIsLive] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!isBackendConfigured()) return;
    let active = true;
    setLoading(true);
    api
      .getPublicPlans()
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.plans)) {
          const activePlans = res.plans.filter((p) => isTruthyCell(p.active));
          if (activePlans.length > 0) {
            setPlans(activePlans);
            setTaxPct(res.tax_pct ?? APP_CONFIG.DEFAULT_TAX_PCT);
            setIsLive(true);
          }
        }
      })
      .catch(() => {
        // Retain fallback reference catalog if backend is unreachable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { plans, taxPct, isLive, loading };
}

// ============================================================================
// HOME PAGE
// ============================================================================

export const HomePage: React.FC = () => {
  const { plans } = usePublicPlans();
  const shareUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 36 }}>
            <div className="stack-md">
              <div>
                <span className="eyebrow">
                  <Sparkles size={14} /> AI Pre-Screens &middot; Inspectors Retain Approval Authority
                </span>
                <h1 className="hero-title">
                  Turn Scattered QA Spreadsheets into an Audit-Ready Quality System
                </h1>
              </div>
              <p className="section-lead">
                Quality Assurance Intelligence Cloud connects Inspection &amp; Test Plans (ITPs), checklists,
                test reports, material certificates (MTCs), NCRs, and punch lists into one traceable system—built
                for EPC subcontractors, fabrication shops, construction firms, and inspection agencies.
              </p>
              <div className="row-wrap" style={{ marginTop: 6 }}>
                <Link to="/contact" className="btn btn-primary btn-lg">
                  Request 30-Day Paid Pilot <ArrowRight size={18} />
                </Link>
                <Link to="/pricing" className="btn btn-secondary btn-lg">
                  Estimate Pilot Scope
                </Link>
              </div>
              <div className="row-wrap text-xs text-muted" style={{ gap: 16 }}>
                <span>✓ Start on 1 project or fabrication package</span>
                <span>✓ Deterministic INR billing &amp; GST</span>
                <span>✓ Isolated Google Drive vault</span>
              </div>
            </div>

            <Card>
              <HeroQaDiagramSvg />
            </Card>
          </div>
        </div>
      </section>

      {/* Problem vs Solution / Value Proposition */}
      <section className="section section-alt">
        <div className="container stack-lg">
          <div>
            <h2 className="section-title">Why Teams Replace Spreadsheets &amp; Folder Trackers</h2>
            <p className="section-lead">
              Manual trackers break down between fabrication, site inspection, and client dossier handover.
            </p>
          </div>
          <div className="grid-3">
            <Card>
              <div className="stack-sm">
                <span className="badge badge-info" style={{ width: 'fit-content' }}>
                  Connected Traceability
                </span>
                <h3>ITP → Checklist → MTC → NCR</h3>
                <p className="text-sm text-muted">
                  Every checklist, lab report, and heat/batch certificate maps directly to an ITP Hold or Witness point,
                  calculating real-time Package Quality Readiness %.
                </p>
              </div>
            </Card>
            <Card>
              <div className="stack-sm">
                <span className="badge badge-warning" style={{ width: 'fit-content' }}>
                  AI Advisory Pre-Check
                </span>
                <h3>Catch Missing Evidence Early</h3>
                <p className="text-sm text-muted">
                  AI screens uploaded reports and checklists for missing fields, expired calibrations, and standard
                  mismatches—flagging gaps before an inspector arrives.
                </p>
              </div>
            </Card>
            <Card>
              <div className="stack-sm">
                <span className="badge badge-success" style={{ width: 'fit-content' }}>
                  Inspector Governance
                </span>
                <h3>Human Sign-Off Enforced</h3>
                <p className="text-sm text-muted">
                  AI never auto-approves. Only certified Inspectors or Org Admins can approve inspections, close NCRs,
                  or override an AI flag with a logged engineering reason.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Target Customer Segments */}
      <section className="section">
        <div className="container stack-lg">
          <div>
            <h2 className="section-title">Built for Industrial &amp; Infrastructure Quality Teams</h2>
            <p className="section-lead">
              Validate value on a single live package before scaling across your entire organisation.
            </p>
          </div>
          <div className="grid-4">
            <Card>
              <div className="stack-sm">
                <HardHat size={24} color="var(--primary)" />
                <h4>EPC Subcontractors</h4>
                <p className="text-sm text-muted">
                  Deliver client-ready QA dossiers faster and eliminate milestone billing delays caused by missing test evidence.
                </p>
              </div>
            </Card>
            <Card>
              <div className="stack-sm">
                <Wrench size={24} color="var(--primary)" />
                <h4>Fabrication Shops</h4>
                <p className="text-sm text-muted">
                  Link weld logs, NDT reports, and MTC heat numbers per spool or skid without chasing Excel versions.
                </p>
              </div>
            </Card>
            <Card>
              <div className="stack-sm">
                <FolderCheck size={24} color="var(--primary)" />
                <h4>Construction Firms</h4>
                <p className="text-sm text-muted">
                  Coordinate Hold/Witness inspection schedules, pour/erection checklists, and punch list closure on site.
                </p>
              </div>
            </Card>
            <Card>
              <div className="stack-sm">
                <FileSearch size={24} color="var(--primary)" />
                <h4>Inspection Agencies (TPI)</h4>
                <p className="text-sm text-muted">
                  Pre-screen vendor dossiers with AI completeness scoring while keeping full inspector sign-off authority.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Highlight */}
      <section className="section section-alt">
        <div className="container stack-lg">
          <div className="row-between">
            <div>
              <h2 className="section-title">How a Paid Pilot Works</h2>
              <p className="section-lead">
                Go live on one project or fabrication package without multi-month enterprise lock-in.
              </p>
            </div>
            <Link to="/how-it-works" className="btn btn-secondary">
              Full Workflow <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid-4">
            {[
              { step: '01', title: 'Provision Pilot', desc: 'Isolated workspace & Google Drive dossier vault created for 1 live package.' },
              { step: '02', title: 'Load ITP & Evidence', desc: 'Add Hold/Witness steps, run digital checklists, and upload MTCs & test reports.' },
              { step: '03', title: 'AI Pre-Screen', desc: 'Gemini checks completeness and flags missing reference numbers or tolerances.' },
              { step: '04', title: 'Inspector Sign-Off', desc: 'Inspector approves or raises NCRs; readiness & defect benchmarks update automatically.' }
            ].map((item) => (
              <Card key={item.step}>
                <div className="mono text-xs" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                  STEP {item.step}
                </div>
                <h4 style={{ marginTop: 6, marginBottom: 6 }}>{item.title}</h4>
                <p className="text-sm text-muted">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Offerings Preview */}
      <section className="section">
        <div className="container stack-lg">
          <div className="row-between">
            <div>
              <h2 className="section-title">Transparent Pilot &amp; Subscription Tiers</h2>
              <p className="section-lead">
                Illustrative monthly plans from ₹25,000 to ₹1,35,000/month (+ applicable GST).
              </p>
            </div>
            <Link to="/pricing" className="btn btn-secondary">
              Open Interactive Estimator
            </Link>
          </div>
          <div className="grid-3">
            {plans.map((plan) => (
              <Card key={plan.plan_code}>
                <div className="stack-md" style={{ height: '100%', justifyContent: 'space-between' }}>
                  <div className="stack-sm">
                    <span className="mono text-xs text-muted">{plan.plan_code}</span>
                    <h3>{plan.name}</h3>
                    <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                      {formatInr(plan.monthly_inr)}
                      <span className="text-xs text-muted" style={{ fontWeight: 500 }}>
                        {' '}
                        / month
                      </span>
                    </div>
                    <p className="text-sm text-muted">{plan.tagline}</p>
                  </div>
                  <div className="row-wrap">
                    <Link to={`/offerings/${plan.plan_code}`} className="btn btn-primary btn-sm">
                      View Scope &amp; Eligibility
                    </Link>
                    <Link to={`/contact?plan=${plan.plan_code}`} className="btn btn-secondary btn-sm">
                      Request Pilot
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Customer Testimonials Placeholder (Strictly No Fabricated Reviews) */}
      <section className="section section-alt">
        <div className="container stack-md">
          <h2 className="section-title">Pilot Validation &amp; Customer Feedback</h2>
          <AlertBanner tone="info" title="Verified Pilot Reviews — Placeholder Notice">
            In line with our strict verification policy, customer testimonials and pilot ROI case studies will only be
            published here once signed off by active pilot organisations. Contact our team to schedule a live pilot
            evaluation on one project or fabrication package.
          </AlertBanner>
          <div className="row-between" style={{ marginTop: 8 }}>
            <span className="text-sm text-muted">Share QAIC with your QA/QC or fabrication leadership team:</span>
            <ShareButtons shareUrl={shareUrl} title="QAIC — Quality Assurance Intelligence Cloud" />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section">
        <div className="container">
          <Card>
            <div className="row-between">
              <div className="stack-sm">
                <h2>Ready to Replace Manual Quality Tracking on One Live Package?</h2>
                <p className="text-muted">
                  Submit your project scope and receive a structured pilot proposal and isolated workspace setup.
                </p>
              </div>
              <Link to="/contact" className="btn btn-primary btn-lg">
                Start Paid Pilot Inquiry <ArrowRight size={18} />
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// PLATFORM / MODULES PAGE
// ============================================================================

export const PlatformPage: React.FC = () => {
  const modules = [
    {
      icon: ClipboardCheck,
      title: 'ITP & Digital Checklists',
      desc: 'Define Hold, Witness, Review, and Surveillance steps linked to ASME/ASTM/IS standards. Execute checklists digitally and schedule witness dates directly onto Google Calendar.'
    },
    {
      icon: FileSearch,
      title: 'Test Reports & MTC Traceability Vault',
      desc: 'Upload Material Test Certificates, NDT reports, and weld maps into isolated per-project Google Drive folders with heat/batch indexing and RBAC-protected previews.'
    },
    {
      icon: Sparkles,
      title: 'Advisory AI Completeness Screening',
      desc: 'Gemini checks checklists and uploaded certificates for missing reference numbers, blanks, and standard mismatches—flagging issues while inspectors keep full sign-off control.'
    },
    {
      icon: ShieldAlert,
      title: 'NCR & Punch List CAPA Lifecycle',
      desc: 'Raise Critical/Major/Minor NCRs and punch items, track root cause & corrective action evidence, send batched overdue digests, and enforce Inspector-only closure.'
    },
    {
      icon: BarChart3,
      title: 'Defect Intelligence & Benchmarking',
      desc: 'Long-term quality moat: compare package readiness, defect category distributions, and NCR closure rates across your projects and anonymised industry baselines.'
    },
    {
      icon: Lock,
      title: 'Role-Based Access & Immutable Audit Logs',
      desc: 'Strict server-side tenant isolation across Viewers, Engineers, Inspectors, and Org Admins, with every approval, override, and closure permanently logged.'
    }
  ];

  return (
    <PublicLayout>
      <section className="section">
        <div className="container stack-lg">
          <div className="stack-sm">
            <span className="eyebrow">Connected QA/QC Platform</span>
            <h1 className="hero-title">Every Quality Record Connected in One Workspace</h1>
            <p className="section-lead">
              Designed specifically for industrial fabrication, EPC site execution, and inspection agencies.
            </p>
          </div>

          <div className="grid-3">
            {modules.map((m) => {
              const Icon = m.icon;
              return (
                <Card key={m.title}>
                  <div className="stack-sm">
                    <Icon size={24} color="var(--primary)" />
                    <h3>{m.title}</h3>
                    <p className="text-sm text-muted">{m.desc}</p>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="row-wrap">
            <Link to="/pricing" className="btn btn-primary">
              Compare Plans &amp; Pilot Scope
            </Link>
            <Link to="/contact" className="btn btn-secondary">
              Request Pilot Walkthrough
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// HOW IT WORKS PAGE
// ============================================================================

export const HowItWorksPage: React.FC = () => {
  const stages = [
    {
      num: '1',
      title: 'Pilot Request & Tenant Provisioning',
      detail:
        'Submit your organisation and active package details. Once approved, QAIC automatically provisions an isolated Tenant ID, a dedicated Google Drive vault folder, and an Organisation Admin invite.'
    },
    {
      num: '2',
      title: 'Configure ITP Milestones & Team Roles',
      detail:
        'Your Org Admin invites Site Engineers, QA/QC Inspectors, and optional Client Viewers. Engineers load the Inspection & Test Plan (Hold, Witness, Review points) for the project.'
    },
    {
      num: '3',
      title: 'Capture Checklists, MTCs & Test Reports',
      detail:
        'Engineers submit digital checklist observations and upload MTCs/NDT reports (PDF, PNG, JPEG). Hold/Witness inspection dates can be scheduled onto Google Calendar in one click.'
    },
    {
      num: '4',
      title: 'AI Completeness Pre-Screen (Advisory)',
      detail:
        'Before final inspection, AI inspects completeness and flags missing heat numbers, blanks, or inconsistencies. If AI is unavailable or rate-limited, workflows continue uninterrupted via manual review.'
    },
    {
      num: '5',
      title: 'Inspector Sign-Off, NCR Closure & Benchmarking',
      detail:
        'Inspectors review AI flags, approve or reject records (or log an override reason), and verify NCR/Punch CAPA closures. Package Readiness % and defect benchmarks update deterministically.'
    }
  ];

  return (
    <PublicLayout>
      <section className="section">
        <div className="container stack-lg">
          <div className="stack-sm">
            <span className="eyebrow">Operational Workflow</span>
            <h1 className="hero-title">From Manual Tracking to Connected QA Governance</h1>
          </div>

          <div className="stack-md">
            {stages.map((s) => (
              <Card key={s.num}>
                <div className="row-wrap" style={{ alignItems: 'flex-start' }}>
                  <span
                    className="brand-mark mono"
                    style={{ width: 38, height: 38, fontSize: '0.95rem', fontWeight: 800 }}
                  >
                    {s.num}
                  </span>
                  <div className="stack-sm" style={{ flex: 1 }}>
                    <h3>{s.title}</h3>
                    <p className="text-sm text-muted">{s.detail}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// PRICING & DETERMINISTIC ESTIMATOR PAGE
// ============================================================================

export const PricingPage: React.FC = () => {
  const { plans, taxPct, isLive } = usePublicPlans();
  const [selectedCode, setSelectedCode] = useState<string>('PILOT_SINGLE');
  const [months, setMonths] = useState<number>(1);
  const [packages, setPackages] = useState<number>(1);

  // Guarantee selectedPlan is never undefined even if catalog payload is empty
  const selectedPlan: PlanOffering = useMemo(() => {
    const found = plans.find((p) => p.plan_code === selectedCode);
    if (found) return found;
    return plans.length > 0 ? plans[0] : REFERENCE_PLANS_CATALOG[0];
  }, [plans, selectedCode]);

  const estimate = useMemo(
    () => calculateBillingEstimate(selectedPlan, months, packages, 0, taxPct),
    [selectedPlan, months, packages, taxPct]
  );

  return (
    <PublicLayout>
      <section className="section">
        <div className="container stack-lg">
          <div className="stack-sm">
            <span className="eyebrow">Pricing &amp; Paid Pilots</span>
            <h1 className="hero-title">Start with One Project Package. Scale When Proven.</h1>
            <p className="section-lead">
              Configurable plans aligned to Section A economics (₹20,000–₹1.5 lakh/month range).{' '}
              {isLive ? (
                <StatusPill status="LIVE CATALOG" tone="success" />
              ) : (
                <StatusPill status="ILLUSTRATIVE CATALOG" tone="info" />
              )}
            </p>
          </div>

          <div className="grid-3">
            {plans.map((plan) => {
              const features = safeJsonParse<string[]>(plan.features_json, []);
              return (
                <Card key={plan.plan_code}>
                  <div className="stack-md" style={{ height: '100%', justifyContent: 'space-between' }}>
                    <div className="stack-sm">
                      <div className="row-between">
                        <span className="mono text-xs text-muted">{plan.plan_code}</span>
                        <span className="badge badge-info">Up to {plan.max_projects} pkg</span>
                      </div>
                      <h3>{plan.name}</h3>
                      <div className="kpi-value">
                        {formatInr(plan.monthly_inr)}
                        <span className="text-xs text-muted" style={{ fontWeight: 500 }}>
                          {' '}
                          / month + GST
                        </span>
                      </div>
                      <p className="text-sm text-muted">{plan.tagline}</p>
                      <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: 'var(--ink-secondary)', fontSize: '0.86rem' }}>
                        {features.map((f) => (
                          <li key={f} style={{ marginBottom: 4 }}>
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="stack-sm">
                      <Link to={`/offerings/${plan.plan_code}`} className="btn btn-primary">
                        Inspect Full Scope &amp; Terms
                      </Link>
                      <Link to={`/contact?plan=${plan.plan_code}`} className="btn btn-secondary">
                        Request This Plan
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Deterministic Pilot & Subscription Estimator */}
          <Card>
            <div className="stack-md">
              <div>
                <h3>Deterministic Pilot &amp; Subscription Estimator</h3>
                <p className="text-sm text-muted">
                  Transparent calculation matching our backend invoice engine (GST {taxPct}%).
                </p>
              </div>
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="form-grid">
                  <div className="field field-full">
                    <label htmlFor="est-plan">Select Tier</label>
                    <select
                      id="est-plan"
                      className="select"
                      value={selectedPlan.plan_code}
                      onChange={(e) => setSelectedCode(e.target.value)}
                    >
                      {plans.map((p) => (
                        <option key={p.plan_code} value={p.plan_code}>
                          {p.name} ({formatInr(p.monthly_inr)}/mo, up to {p.max_projects} pkg)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="est-pkg">Active Projects / Packages</label>
                    <input
                      id="est-pkg"
                      type="number"
                      min={1}
                      max={100}
                      className="input"
                      value={packages}
                      onChange={(e) => setPackages(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="est-months">Duration (Months)</label>
                    <input
                      id="est-months"
                      type="number"
                      min={1}
                      max={36}
                      className="input"
                      value={months}
                      onChange={(e) => setMonths(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                </div>

                <div
                  className="card card-compact"
                  style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
                >
                  <div className="stack-sm text-sm">
                    <div className="row-between">
                      <span>Effective Monthly Rate</span>
                      <strong className="mono">{formatInr(estimate.monthly_inr)}</strong>
                    </div>
                    <div className="row-between">
                      <span>Subtotal ({estimate.months} month{estimate.months > 1 ? 's' : ''})</span>
                      <strong className="mono">{formatInr(estimate.subtotal_inr)}</strong>
                    </div>
                    <div className="row-between">
                      <span>GST ({estimate.tax_pct}%)</span>
                      <strong className="mono">{formatInr(estimate.tax_inr)}</strong>
                    </div>
                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-strong)', margin: '4px 0' }} />
                    <div className="row-between" style={{ fontSize: '1.05rem' }}>
                      <strong>Estimated Total (INR)</strong>
                      <strong className="mono" style={{ color: 'var(--primary)' }}>
                        {formatInr(estimate.total_inr)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// ABOUT PAGE
// ============================================================================

export const AboutPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container stack-lg" style={{ maxWidth: 900 }}>
        <div className="stack-sm">
          <span className="eyebrow">About QAIC</span>
          <h1 className="hero-title">Engineering Quality Intelligence Without Surrendering Control</h1>
          <p className="section-lead">
            Quality Assurance Intelligence Cloud was architected to solve a recurring industrial bottleneck: critical
            quality evidence trapped in disconnected spreadsheets while inspectors spend hours on clerical checking
            instead of engineering judgement.
          </p>
        </div>

        <div className="grid-2">
          <Card>
            <div className="stack-sm">
              <Award size={24} color="var(--primary)" />
              <h3>Inspector-First Design Principle</h3>
              <p className="text-sm text-muted">
                AI is effective at flagging missing fields, mismatched standards, and incomplete logs—but legal and
                technical sign-off belongs strictly to certified human inspectors.
              </p>
            </div>
          </Card>
          <Card>
            <div className="stack-sm">
              <ShieldCheck size={24} color="var(--teal)" />
              <h3>Structured Long-Term Moat</h3>
              <p className="text-sm text-muted">
                Every verified checklist, MTC, and closed NCR contributes to structured organisational defect intelligence
                and project-to-project readiness benchmarking.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  </PublicLayout>
);

// ============================================================================
// FAQS PAGE
// ============================================================================

export const FaqsPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const faqs = [
    {
      q: 'Does the AI approve or reject inspection checklists and test reports?',
      a: 'No. AI performs strictly advisory completeness and consistency pre-screening. Only users with INSPECTOR or ORG_ADMIN roles can approve, reject, or close NCRs on the backend.'
    },
    {
      q: 'What happens if the Gemini AI free-tier limit is reached?',
      a: 'QAIC never blocks your site workflow. If AI is unconfigured or rate-limited, records are cleanly marked AI_SKIPPED_MANUAL so inspectors can complete manual review immediately.'
    },
    {
      q: 'How is our company quality data isolated from other customers?',
      a: 'Every record carries an org_id validated server-side on every request, and uploaded files are stored inside private organisation/project Google Drive folders without public share links.'
    },
    {
      q: 'How does the paid pilot work?',
      a: 'You start on a single active project or fabrication package (replacing spreadsheets for 30 days) before expanding to multi-project or agency-wide subscriptions.'
    },
    {
      q: 'What file formats and sizes are supported for MTCs and Test Reports?',
      a: 'PDF, PNG, and JPEG files up to 5 MB per document are supported directly through the encrypted web upload flow.'
    }
  ];

  const filtered = faqs.filter(
    (f) => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PublicLayout>
      <section className="section">
        <div className="container stack-lg" style={{ maxWidth: 880 }}>
          <div className="stack-sm">
            <span className="eyebrow">Frequently Asked Questions</span>
            <h1 className="hero-title">Governance, Security &amp; Pilot FAQs</h1>
          </div>

          <div className="field" style={{ maxWidth: 420 }}>
            <label htmlFor="faq-search">Search FAQs</label>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--ink-soft)' }} />
              <input
                id="faq-search"
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Search AI, Drive, pilot, security..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="stack-md">
            {filtered.map((item) => (
              <Card key={item.q}>
                <h4 style={{ marginBottom: 6 }}>{item.q}</h4>
                <p className="text-sm text-muted">{item.a}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// CONTACT & PILOT REQUEST PAGE
// ============================================================================

export const ContactPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [orgName, setOrgName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [segment, setSegment] = useState<string>(CUSTOMER_SEGMENTS[0]);
  const [packageCount, setPackageCount] = useState<number>(1);
  const [referralCode, setReferralCode] = useState<string>(
    () => searchParams.get('ref') || sessionStorage.getItem('qaic_ref_code') || ''
  );
  const [message, setMessage] = useState(() => {
    const plan = searchParams.get('plan');
    return plan ? `Interested in starting with plan: ${plan}. ` : '';
  });

  const [submitting, setSubmitting] = useState(false);
  const [submittedLeadId, setSubmittedLeadId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const utmSource = searchParams.get('utm_source') || sessionStorage.getItem('qaic_utm_source') || '';
  const utmCampaign = searchParams.get('utm_campaign') || sessionStorage.getItem('qaic_utm_campaign') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await api.submitLead({
        org_name: orgName.trim(),
        contact_name: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        segment,
        package_count: packageCount,
        message: message.trim(),
        referral_code: referralCode.trim(),
        utm_source: utmSource,
        utm_campaign: utmCampaign
      });
      setSubmittedLeadId(res.lead_id);
      showToast(`Pilot inquiry submitted (${res.lead_id}).`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Submission failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'start', gap: 32 }}>
            <div className="stack-md">
              <span className="eyebrow">Paid Pilot Onboarding</span>
              <h1 className="hero-title">Request a Pilot for One Project or Fabrication Package</h1>
              <p className="section-lead">
                Tell us about your QA/QC scope. Our onboarding team reviews every submission and provisions an
                isolated workspace with Drive dossier storage.
              </p>
              <Card>
                <div className="stack-sm text-sm">
                  <h4>What happens next?</h4>
                  <p className="text-muted">1. Instant confirmation email with your reference ID.</p>
                  <p className="text-muted">2. Scope review &amp; pilot tier alignment within 1 business day.</p>
                  <p className="text-muted">3. Workspace &amp; Google Drive vault provisioning for your team.</p>
                </div>
              </Card>
              <div className="stack-sm">
                <span className="text-xs text-muted">Share this pilot link with a colleague:</span>
                <ShareButtons
                  shareUrl={typeof window !== 'undefined' ? window.location.href : ''}
                  title="Request a QAIC QA/QC Pilot"
                />
              </div>
            </div>

            <Card>
              {submittedLeadId ? (
                <div className="stack-md">
                  <AlertBanner tone="success" title="Pilot Inquiry Received">
                    Thank you! Your inquiry reference ID is <strong className="mono">{submittedLeadId}</strong>.
                  </AlertBanner>
                  <p className="text-sm text-muted">
                    A confirmation email has been queued to <strong>{email}</strong> (subject to free Gmail daily
                    quota). Keep your reference ID handy when speaking with onboarding.
                  </p>
                  <Button type="button" variant="secondary" onClick={() => setSubmittedLeadId('')}>
                    Submit Another Inquiry
                  </Button>
                </div>
              ) : (
                <form className="stack-md" onSubmit={handleSubmit}>
                  <h3>Pilot &amp; Contact Form</h3>
                  {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="lead-org">Organisation Name *</label>
                      <input
                        id="lead-org"
                        className="input"
                        required
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="e.g., Apex Heavy Fabrication Pvt Ltd"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lead-contact">Your Full Name *</label>
                      <input
                        id="lead-contact"
                        className="input"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="QA/QC Manager or Project Lead"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lead-email">Business Email *</label>
                      <input
                        id="lead-email"
                        type="email"
                        className="input"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lead-phone">Phone / WhatsApp</label>
                      <input
                        id="lead-phone"
                        className="input"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lead-segment">Organisation Type *</label>
                      <select
                        id="lead-segment"
                        className="select"
                        value={segment}
                        onChange={(e) => setSegment(e.target.value)}
                      >
                        {CUSTOMER_SEGMENTS.map((seg) => (
                          <option key={seg} value={seg}>
                            {seg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="lead-pkgs">Initial Packages / Projects</label>
                      <input
                        id="lead-pkgs"
                        type="number"
                        min={1}
                        max={200}
                        className="input"
                        value={packageCount}
                        onChange={(e) => setPackageCount(Math.max(1, Number(e.target.value) || 1))}
                      />
                    </div>
                    <div className="field field-full">
                      <label htmlFor="lead-ref">Partner / Customer Referral Code (Optional)</label>
                      <input
                        id="lead-ref"
                        className="input mono"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        placeholder="e.g., QAIC-A1B2C3"
                      />
                    </div>
                    <div className="field field-full">
                      <label htmlFor="lead-msg">Current QA Pain Points &amp; Pilot Scope</label>
                      <textarea
                        id="lead-msg"
                        className="textarea"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Describe your active package, standards (ASME/IS/ASTM), and current spreadsheet challenges..."
                      />
                    </div>
                  </div>

                  <Button type="submit" variant="primary" size="lg" loading={submitting}>
                    <CheckCircle2 size={18} /> Submit Pilot Request
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// TERMS & PRIVACY PAGES
// ============================================================================

export const TermsPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container stack-md" style={{ maxWidth: 860 }}>
        <h1>Terms &amp; Conditions</h1>
        <Card>
          <div className="stack-sm text-sm" style={{ color: 'var(--ink-secondary)' }}>
            <h4>1. Advisory AI &amp; Inspector Responsibility</h4>
            <p>
              QAIC provides automated completeness and consistency pre-screening using AI. AI outputs are strictly
              advisory. Customer organisations and their certified QA/QC Inspectors retain sole technical, contractual,
              and regulatory responsibility for all inspection approvals, material release decisions, and NCR closures.
            </p>
            <h4>2. Paid Pilots &amp; Subscriptions</h4>
            <p>
              Pilot engagements cover an agreed project or fabrication package duration. Subscription renewals and taxes
              (GST) are calculated deterministically per issued invoice.
            </p>
            <h4>3. Acceptable Use</h4>
            <p>
              Users must not attempt cross-organisation access, automated scraping, or uploading of malicious payloads.
            </p>
          </div>
        </Card>
      </div>
    </section>
  </PublicLayout>
);

export const PrivacyPage: React.FC = () => (
  <PublicLayout>
    <section className="section">
      <div className="container stack-md" style={{ maxWidth: 860 }}>
        <h1>Privacy Policy</h1>
        <Card>
          <div className="stack-sm text-sm" style={{ color: 'var(--ink-secondary)' }}>
            <h4>1. Tenant Data Isolation</h4>
            <p>
              All project, checklist, document, and NCR records are isolated by organisation ID on the backend. Uploaded
              documents are stored in private Google Drive folders without public link sharing.
            </p>
            <h4>2. Free-Tier AI Processing Disclosure</h4>
            <p>
              Optional AI completeness checks run through the Google Gemini API free tier. Organisations subject to
              strict export-control or defense non-disclosure clauses should avoid running AI scans on restricted files
              and rely on QAIC&apos;s manual inspector review workflow.
            </p>
            <h4>3. Anonymised Benchmarking</h4>
            <p>
              Cross-project industry baselines expose strictly aggregated numerical averages with zero company, client,
              or project identifiers.
            </p>
          </div>
        </Card>
      </div>
    </section>
  </PublicLayout>
);
