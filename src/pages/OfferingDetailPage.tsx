import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react';
import { APP_CONFIG, REFERENCE_PLANS_CATALOG, isBackendConfigured } from '../config/constants';
import { api } from '../services/api';
import { PlanOffering } from '../types';
import { calculateInvoiceAmounts, formatInr, isTruthyCell, safeJsonParse } from '../utils/calculations';
import { PublicLayout } from '../components/Layout';
import { AlertBanner, Card, HeroQaDiagramSvg, ShareButtons, StatusPill } from '../components/UI';

export const OfferingDetailPage: React.FC = () => {
  const { planCode } = useParams<{ planCode: string }>();
  const [plans, setPlans] = useState<PlanOffering[]>(REFERENCE_PLANS_CATALOG);
  const [taxPct, setTaxPct] = useState<number>(APP_CONFIG.DEFAULT_TAX_PCT);

  useEffect(() => {
    if (!isBackendConfigured()) return;
    let active = true;
    api
      .getPublicPlans()
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.plans)) {
          const activePlans = res.plans.filter((p) => isTruthyCell(p.active));
          if (activePlans.length > 0) {
            setPlans(activePlans);
            setTaxPct(res.tax_pct ?? APP_CONFIG.DEFAULT_TAX_PCT);
          }
        }
      })
      .catch(() => {
        // Fallback cleanly to reference catalog if network fails
      })
      .finally(() => {
        // No-op
      });
    return () => {
      active = false;
    };
  }, []);

  const offering: PlanOffering = useMemo(() => {
    const matched = plans.find((p) => p.plan_code === planCode);
    if (matched) return matched;
    return plans.length > 0 ? plans[0] : REFERENCE_PLANS_CATALOG[0];
  }, [plans, planCode]);

  const related = useMemo(
    () => plans.filter((p) => p.plan_code !== offering.plan_code),
    [plans, offering]
  );

  const scopeItems = safeJsonParse<string[]>(offering.scope_json, []);
  const featureItems = safeJsonParse<string[]>(offering.features_json, []);
  const invoiceSample = calculateInvoiceAmounts(offering.monthly_inr, 0, taxPct);
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <PublicLayout>
      <section className="section">
        <div className="container stack-lg">
          <div>
            <Link to="/pricing" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
              <ArrowLeft size={16} /> Back to Pricing &amp; Estimator
            </Link>
          </div>

          {/* Hero Offering Header */}
          <div className="grid-2" style={{ alignItems: 'start', gap: 32 }}>
            <div className="stack-md">
              <div className="row-wrap">
                <span className="mono text-xs badge badge-info">{offering.plan_code}</span>
                <StatusPill status="INSPECTOR GOVERNED" tone="success" />
              </div>
              <h1 className="hero-title" style={{ marginTop: 0 }}>
                {offering.name}
              </h1>
              <p className="section-lead">{offering.tagline}</p>

              <Card>
                <div className="stack-sm">
                  <div className="row-between">
                    <span className="text-sm text-muted">Base Monthly Rate (excl. tax)</span>
                    <strong className="mono" style={{ fontSize: '1.35rem' }}>
                      {formatInr(invoiceSample.subtotal_inr)} / mo
                    </strong>
                  </div>
                  <div className="row-between text-sm">
                    <span className="text-muted">Applicable GST ({invoiceSample.tax_pct}%)</span>
                    <span className="mono">{formatInr(invoiceSample.tax_inr)}</span>
                  </div>
                  <div className="row-between text-sm" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <strong>Total Monthly Invoice Amount</strong>
                    <strong className="mono" style={{ color: 'var(--primary)' }}>
                      {formatInr(invoiceSample.total_inr)}
                    </strong>
                  </div>
                </div>
              </Card>

              <div className="row-wrap">
                <Link to={`/contact?plan=${offering.plan_code}`} className="btn btn-primary btn-lg">
                  Request {offering.plan_code === 'PILOT_SINGLE' ? 'Paid Pilot' : 'This Package'} <ArrowRight size={18} />
                </Link>
                <Link to="/pricing" className="btn btn-secondary btn-lg">
                  Open Scope Estimator
                </Link>
              </div>

              <div className="stack-sm">
                <span className="text-xs text-muted">Share this offering specification:</span>
                <ShareButtons shareUrl={shareUrl} title={`QAIC — ${offering.name}`} />
              </div>
            </div>

            <div className="stack-md">
              <Card>
                <HeroQaDiagramSvg />
              </Card>
              <div className="grid-3">
                <div className="kpi-card">
                  <span className="kpi-label">
                    <Layers size={13} /> Projects
                  </span>
                  <span className="kpi-value">{offering.max_projects}</span>
                  <span className="kpi-sub">Concurrent packages</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">
                    <Users size={13} /> Users
                  </span>
                  <span className="kpi-value">{offering.max_users}</span>
                  <span className="kpi-sub">Engineers &amp; Inspectors</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">
                    <ShieldCheck size={13} /> AI Pre-Checks
                  </span>
                  <span className="kpi-value">{offering.ai_checks_limit}</span>
                  <span className="kpi-sub">Monthly advisory runs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Eligibility, Scope & Features */}
          <div className="grid-2">
            <Card>
              <div className="stack-md">
                <h3>Included Scope &amp; Specifications</h3>
                <ul className="stack-sm" style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-secondary)' }}>
                  {scopeItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </Card>

            <Card>
              <div className="stack-md">
                <h3>Eligibility &amp; Key Capabilities</h3>
                <div className="alert alert-info">
                  <div>
                    <strong>Best Suited For:</strong> {offering.eligibility}
                  </div>
                </div>
                <div className="stack-sm">
                  {featureItems.map((feat) => (
                    <div key={feat} className="row-wrap text-sm">
                      <CheckCircle2 size={16} color="var(--teal)" style={{ flexShrink: 0 }} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Offering FAQs & Verified Reviews Placeholder */}
          <div className="grid-2">
            <Card>
              <div className="stack-sm">
                <h3>Commercial &amp; Onboarding Terms</h3>
                <p className="text-sm text-muted">
                  &bull; <strong>Billing Cycle:</strong> Monthly or multi-month PO invoicing via NEFT/RTGS/UPI with
                  deterministic GST accounting.
                </p>
                <p className="text-sm text-muted">
                  &bull; <strong>Approval Governance:</strong> Inspectors retain 100% final approval authority over all
                  AI flags and package releases.
                </p>
                <p className="text-sm text-muted">
                  &bull; <strong>Data Ownership:</strong> Quality records and uploaded certificates remain isolated inside
                  your organisation&apos;s Google Drive vault.
                </p>
              </div>
            </Card>

            <Card>
              <div className="stack-sm">
                <h3>Verified Customer Reviews</h3>
                <AlertBanner tone="info" title="Pending Verified Pilot Sign-Off">
                  Customer reviews for this package tier will appear here once verified by active pilot organisations.
                  No synthetic or placeholder testimonials are published.
                </AlertBanner>
              </div>
            </Card>
          </div>

          {/* Related Offerings */}
          {related.length > 0 && (
            <div className="stack-md">
              <h3>Related Offerings</h3>
              <div className="grid-2">
                {related.map((rel) => (
                  <Card key={rel.plan_code}>
                    <div className="row-between">
                      <div className="stack-sm">
                        <span className="mono text-xs text-muted">{rel.plan_code}</span>
                        <h4>{rel.name}</h4>
                        <span className="text-sm text-muted">
                          {formatInr(rel.monthly_inr)} / month &middot; Up to {rel.max_projects} projects
                        </span>
                      </div>
                      <Link to={`/offerings/${rel.plan_code}`} className="btn btn-secondary btn-sm">
                        View Details
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
