import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Database,
  HelpCircle,
  LayoutDashboard,
  Mail,
  Play,
  Plus,
  RefreshCw,
  Settings
} from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../config/constants';
import { api } from '../services/api';
import {
  AdminOverviewData,
  AuditLogEntry,
  CampaignChannel,
  CampaignRecord,
  Expense,
  ExpenseCategory,
  Invoice,
  LeadRecord,
  LeadStatus,
  NotificationItem,
  OrgStatus,
  Organisation,
  PlanOffering,
  SupportTicket,
  TicketStatus
} from '../types';
import {
  calculateFinancialSummary,
  calculateInvoiceAmounts,
  formatDateShort,
  formatInr,
  isTruthyCell
} from '../utils/calculations';
import { WorkspaceLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Modal,
  ProgressBar,
  StatusPill,
  useToast
} from '../components/UI';

type AdminTab =
  | 'overview'
  | 'leads'
  | 'customers'
  | 'billing'
  | 'operations'
  | 'automation'
  | 'settings';

function getLocalTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AdminPortalPage: React.FC<{ initialTab?: AdminTab }> = ({ initialTab = 'overview' }) => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Core Admin Data
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [orgs, setOrgs] = useState<Organisation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [plans, setPlans] = useState<PlanOffering[]>([]);
  const [taxPct, setTaxPct] = useState<number>(18);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Campaign Modal
  const [cmpModalOpen, setCmpModalOpen] = useState(false);
  const [cmpName, setCmpName] = useState('');
  const [cmpChannel, setCmpChannel] = useState<CampaignChannel>('LINKEDIN');
  const [cmpUtm, setCmpUtm] = useState('');
  const [cmpBudget, setCmpBudget] = useState(0);
  const [cmpNotes, setCmpNotes] = useState('');
  const [savingCmp, setSavingCmp] = useState(false);

  // Lead Follow-up Modal
  const [editLead, setEditLead] = useState<LeadRecord | null>(null);
  const [leadStatus, setLeadStatus] = useState<LeadStatus>('NEW');
  const [leadFollowupDate, setLeadFollowupDate] = useState('');
  const [leadFollowupNotes, setLeadFollowupNotes] = useState('');
  const [savingLead, setSavingLead] = useState(false);

  // Pilot Provisioning Modal
  const [provisionLead, setProvisionLead] = useState<LeadRecord | null>(null);
  const [provPlanCode, setProvPlanCode] = useState('PILOT_SINGLE');
  const [provDuration, setProvDuration] = useState(30);
  const [provDiscount, setProvDiscount] = useState(0);
  const [provisioning, setProvisioning] = useState(false);
  const [provisionedResult, setProvisionedResult] = useState<{
    org_id: string;
    invite_token: string;
    invoice_id: string;
    email_sent: boolean;
  } | null>(null);

  // Org Management Modals
  const [editOrg, setEditOrg] = useState<Organisation | null>(null);
  const [orgStatus, setOrgStatus] = useState<OrgStatus>('ACTIVE');
  const [orgPlanEnd, setOrgPlanEnd] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);

  const [commOrg, setCommOrg] = useState<Organisation | null>(null);
  const [commSubject, setCommSubject] = useState('');
  const [commMsg, setCommMsg] = useState('');
  const [sendingComm, setSendingComm] = useState(false);

  // Billing & Expense Modals
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [newInvOrgId, setNewInvOrgId] = useState('');
  const [newInvPlanCode, setNewInvPlanCode] = useState('STANDARD_PROJECT');
  const [newInvStart, setNewInvStart] = useState('');
  const [newInvEnd, setNewInvEnd] = useState('');
  const [newInvSubtotal, setNewInvSubtotal] = useState(65000);
  const [newInvDiscount, setNewInvDiscount] = useState(0);
  const [creatingInv, setCreatingInv] = useState(false);

  const [verifyInvTarget, setVerifyInvTarget] = useState<{ invoice: Invoice; status: 'PAID' | 'VOID' } | null>(null);
  const [verifyingInv, setVerifyingInv] = useState(false);

  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('ONBOARDING');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(0);
  const [expDate, setExpDate] = useState(getLocalTodayYmd);
  const [expOrgId, setExpOrgId] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  // Support Ticket Modal
  const [editTicket, setEditTicket] = useState<SupportTicket | null>(null);
  const [tktStatus, setTktStatus] = useState<TicketStatus>('IN_PROGRESS');
  const [tktNotes, setTktNotes] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  // Plan Editor Modal
  const [editPlan, setEditPlan] = useState<PlanOffering | null>(null);
  const [planName, setPlanName] = useState('');
  const [planMonthly, setPlanMonthly] = useState(0);
  const [planProjects, setPlanProjects] = useState(1);
  const [planUsers, setPlanUsers] = useState(8);
  const [planAiLimit, setPlanAiLimit] = useState(120);
  const [planActive, setPlanActive] = useState(true);
  const [savingPlan, setSavingPlan] = useState(false);

  // Maintenance Job State
  const [runningJob, setRunningJob] = useState('');
  const [lastJobOutput, setLastJobOutput] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [ovRes, lcRes, orgRes, beRes, slRes, nRes] = await Promise.all([
        api.adminOverview(),
        api.adminLeadsAndCampaigns(),
        api.adminListOrgs(),
        api.adminBillingAndExpenses(),
        api.adminSupportAndLogs(),
        api.listNotifications()
      ]);
      setOverview(ovRes);
      setLeads(lcRes.leads);
      setCampaigns(lcRes.campaigns);
      setOrgs(orgRes.organisations);
      setInvoices(beRes.invoices);
      setExpenses(beRes.expenses);
      setPlans(beRes.plans);
      setTaxPct(beRes.tax_pct);
      setTickets(slRes.tickets);
      setLogs(slRes.logs);
      setNotifications(nRes.notifications);
      if (orgRes.organisations.length > 0) {
        setNewInvOrgId((prev) => prev || orgRes.organisations[0].org_id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load Admin Command Centre.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const finSummary = useMemo(() => calculateFinancialSummary(invoices, expenses), [invoices, expenses]);
  const unreadNotifs = notifications.filter((n) => !isTruthyCell(n.is_read)).length;
  const newInvPreview = useMemo(
    () => calculateInvoiceAmounts(newInvSubtotal, newInvDiscount, taxPct),
    [newInvSubtotal, newInvDiscount, taxPct]
  );

  // ---------------- Handlers ----------------
  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCmp(true);
    try {
      await api.adminSaveCampaign({
        name: cmpName.trim(),
        channel: cmpChannel,
        utm_campaign: cmpUtm.trim(),
        budget_inr: cmpBudget,
        status: 'ACTIVE',
        notes: cmpNotes.trim()
      });
      setCmpModalOpen(false);
      setCmpName('');
      setCmpUtm('');
      setCmpBudget(0);
      setCmpNotes('');
      await loadAll();
      showToast('Campaign created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save campaign.', 'error');
    } finally {
      setSavingCmp(false);
    }
  };

  const handleUpdateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLead) return;
    setSavingLead(true);
    try {
      await api.adminUpdateLead({
        lead_id: editLead.lead_id,
        status: leadStatus,
        next_followup_at: leadFollowupDate,
        followup_notes: leadFollowupNotes.trim()
      });
      setEditLead(null);
      await loadAll();
      showToast('Lead follow-up updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lead update failed.', 'error');
    } finally {
      setSavingLead(false);
    }
  };

  const handleApprovePilot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provisionLead) return;
    setProvisioning(true);
    try {
      const res = await api.adminApprovePilot({
        lead_id: provisionLead.lead_id,
        plan_code: provPlanCode,
        duration_days: provDuration,
        discount_inr: provDiscount
      });
      setProvisionedResult({
        org_id: res.organisation.org_id,
        invite_token: res.invite_token,
        invoice_id: res.invoice.invoice_id,
        email_sent: res.email_sent
      });
      await loadAll();
      showToast(`Provisioned ${res.organisation.org_id} & Drive vault.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Provisioning failed.', 'error');
    } finally {
      setProvisioning(false);
    }
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOrg) return;
    setSavingOrg(true);
    try {
      await api.adminUpdateOrgStatus({
        org_id: editOrg.org_id,
        status: orgStatus,
        plan_end: orgPlanEnd
      });
      setEditOrg(null);
      await loadAll();
      showToast('Organisation status updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update org.', 'error');
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSendComm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commOrg) return;
    setSendingComm(true);
    try {
      const res = await api.adminSendOrgEmail({
        org_id: commOrg.org_id,
        subject: commSubject.trim(),
        message: commMsg.trim()
      });
      setCommOrg(null);
      setCommSubject('');
      setCommMsg('');
      showToast(
        res.sent ? 'Communication emailed & in-app alert created.' : 'In-app alert created (email quota skipped).',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Communication failed.', 'error');
    } finally {
      setSendingComm(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingInv(true);
    try {
      await api.adminCreateInvoice({
        org_id: newInvOrgId,
        plan_code: newInvPlanCode,
        period_start: newInvStart,
        period_end: newInvEnd,
        subtotal_inr: newInvSubtotal,
        discount_inr: newInvDiscount
      });
      setInvModalOpen(false);
      await loadAll();
      showToast('Deterministic invoice issued.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invoice creation failed.', 'error');
    } finally {
      setCreatingInv(false);
    }
  };

  const handleVerifyInvoice = async () => {
    if (!verifyInvTarget) return;
    setVerifyingInv(true);
    try {
      await api.adminVerifyInvoice(verifyInvTarget.invoice.invoice_id, verifyInvTarget.status);
      setVerifyInvTarget(null);
      await loadAll();
      showToast(`Invoice marked ${verifyInvTarget.status}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invoice verification failed.', 'error');
    } finally {
      setVerifyingInv(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExp(true);
    try {
      await api.adminAddExpense({
        category: expCategory,
        description: expDesc.trim(),
        amount_inr: expAmount,
        expense_date: expDate,
        related_org_id: expOrgId || undefined
      });
      setExpModalOpen(false);
      setExpDesc('');
      setExpAmount(0);
      await loadAll();
      showToast('Expense recorded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record expense.', 'error');
    } finally {
      setSavingExp(false);
    }
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTicket) return;
    setSavingTicket(true);
    try {
      await api.adminUpdateTicket({
        ticket_id: editTicket.ticket_id,
        status: tktStatus,
        admin_notes: tktNotes.trim()
      });
      setEditTicket(null);
      await loadAll();
      showToast('Support ticket updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ticket update failed.', 'error');
    } finally {
      setSavingTicket(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPlan) return;
    setSavingPlan(true);
    try {
      await api.adminSavePlan({
        plan_code: editPlan.plan_code,
        name: planName.trim(),
        tagline: editPlan.tagline,
        monthly_inr: planMonthly,
        max_projects: planProjects,
        max_users: planUsers,
        ai_checks_limit: planAiLimit,
        active: planActive
      });
      setEditPlan(null);
      await loadAll();
      showToast('Pricing plan updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Plan update failed.', 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleRunJob = async (job: 'DAILY_DIGEST' | 'RENEWAL_CHECK' | 'WEEKLY_DIGEST' | 'BACKUP') => {
    setRunningJob(job);
    setLastJobOutput('');
    try {
      const res = await api.adminRunMaintenance(job);
      setLastJobOutput(JSON.stringify(res.result, null, 2));
      await loadAll();
      showToast(`Maintenance job ${job} executed.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Job failed.', 'error');
    } finally {
      setRunningJob('');
    }
  };

  const handleMarkNotifsRead = async () => {
    try {
      await api.markNotificationRead();
      await loadAll();
    } catch {
      // Ignore
    }
  };

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Admin Command Centre',
    leads: 'Leads, Campaigns & Pilot Provisioning',
    customers: 'Customer Organisations',
    billing: 'Billing, Invoices & Expenses',
    operations: 'Global Operations & Support',
    automation: 'Automation & Notification Centre',
    settings: 'Audit Trail & Pricing Catalog'
  };

  return (
    <WorkspaceLayout mode="admin" title={tabTitles[activeTab]} unreadCount={unreadNotifs}>
      <div className="stack-lg">
        <div className="row-between">
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button type="button" className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
              <LayoutDashboard size={14} /> Overview
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'leads' ? 'active' : ''}`} onClick={() => setActiveTab('leads')}>
              <Activity size={14} /> Leads &amp; Campaigns ({leads.filter((l) => l.status === 'NEW').length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'customers' ? 'active' : ''}`} onClick={() => setActiveTab('customers')}>
              <Building2 size={14} /> Orgs ({orgs.length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'billing' ? 'active' : ''}`} onClick={() => setActiveTab('billing')}>
              <CreditCard size={14} /> Billing &amp; Expenses
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'operations' ? 'active' : ''}`} onClick={() => setActiveTab('operations')}>
              <HelpCircle size={14} /> Support ({tickets.filter((t) => t.status !== 'RESOLVED').length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'automation' ? 'active' : ''}`} onClick={() => setActiveTab('automation')}>
              <Bell size={14} /> Automation
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
              <Settings size={14} /> Audit &amp; Plans
            </button>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>

        {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

        {loading && !overview ? (
          <LoadingState message="Loading Super Admin telemetry..." />
        ) : activeTab === 'overview' && overview ? (
          /* ---------------- 1. OVERVIEW ---------------- */
          <div className="stack-lg">
            <div className="grid-4">
              <div className="kpi-card">
                <span className="kpi-label">Organisations</span>
                <span className="kpi-value">{overview.summary.total_orgs}</span>
                <span className="kpi-sub">
                  Pilots: {overview.summary.active_pilots} · Paid: {overview.summary.active_paid_orgs}
                </span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Paid Revenue</span>
                <span className="kpi-value" style={{ color: 'var(--teal)' }}>
                  {formatInr(finSummary.paid_revenue_inr)}
                </span>
                <span className="kpi-sub">Pending: {formatInr(finSummary.pending_revenue_inr)}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Operating Expenses</span>
                <span className="kpi-value">{formatInr(finSummary.total_expenses_inr)}</span>
                <span className="kpi-sub">Net Margin: {formatInr(finSummary.net_margin_inr)}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Pipeline &amp; Support</span>
                <span className="kpi-value">{overview.summary.new_leads}</span>
                <span className="kpi-sub">New leads · Open tickets: {overview.summary.open_tickets}</span>
              </div>
            </div>

            <div className="grid-2">
              <Card>
                <div className="stack-md">
                  <h3>Google Free-Tier Quota Monitor</h3>
                  <ProgressBar
                    value={overview.quotas.drive.used_pct}
                    label={`Google Drive Storage (${overview.quotas.drive.used_mb} MB / ${overview.quotas.drive.limit_mb} MB)`}
                  />
                  <div className="row-between text-sm">
                    <span>Remaining Daily Gmail Quota</span>
                    <strong className="mono">{overview.quotas.mail.remaining_daily_emails} emails</strong>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="stack-sm">
                  <h3>Global Quality Volume</h3>
                  <div className="row-between text-sm">
                    <span>Total Tracked Projects / Packages</span>
                    <strong className="mono">{overview.summary.total_projects}</strong>
                  </div>
                  <div className="row-between text-sm">
                    <span>Total NCRs &amp; Punch Items</span>
                    <strong className="mono">{overview.summary.total_ncr_punch}</strong>
                  </div>
                  <div className="row-between text-sm">
                    <span>Unread Admin Alerts</span>
                    <strong className="mono">{unreadNotifs}</strong>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        ) : activeTab === 'leads' ? (
          /* ---------------- 2. LEADS & CAMPAIGNS ---------------- */
          <div className="stack-lg">
            <Card>
              <div className="card-header">
                <div>
                  <h3>Marketing Campaigns &amp; UTM Attribution</h3>
                  <p className="text-xs text-muted">Measure 60–90 day acquisition experiments by UTM campaign.</p>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={() => setCmpModalOpen(true)}>
                  <Plus size={14} /> Add Campaign
                </Button>
              </div>
              {campaigns.length === 0 ? (
                <EmptyState title="No Campaigns Defined" description="Create UTM campaigns to measure lead conversion channels." />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Campaign</th>
                        <th>Channel</th>
                        <th>UTM Slug</th>
                        <th>Attributed Leads</th>
                        <th>Budget INR</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaigns.map((c) => {
                        const matchedLeads = leads.filter((l) => l.utm_campaign === c.utm_campaign).length;
                        return (
                          <tr key={c.campaign_id}>
                            <td><strong>{c.name}</strong></td>
                            <td><StatusPill status={c.channel} tone="info" /></td>
                            <td className="mono">{c.utm_campaign}</td>
                            <td className="mono">{matchedLeads}</td>
                            <td className="mono">{formatInr(c.budget_inr)}</td>
                            <td><StatusPill status={c.status} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card>
              <div className="card-header">
                <h3>Pilot Inquiries &amp; Follow-Up Pipeline</h3>
              </div>
              {leads.length === 0 ? (
                <EmptyState title="No Leads Yet" description="Incoming pilot requests from /contact appear here." />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Lead</th>
                        <th>Contact</th>
                        <th>Segment</th>
                        <th>Attribution</th>
                        <th>Next Follow-Up</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((l) => (
                        <tr key={l.lead_id}>
                          <td>
                            <strong>{l.org_name}</strong>
                            <div className="mono text-xs text-muted">{l.lead_id} · {l.package_count} pkg</div>
                          </td>
                          <td>
                            <div>{l.contact_name}</div>
                            <div className="text-xs mono text-muted">{l.email}</div>
                          </td>
                          <td>{l.segment}</td>
                          <td className="text-xs mono">
                            {l.referral_code ? `Ref: ${l.referral_code}` : 'Direct'}
                            {l.utm_campaign ? ` · UTM: ${l.utm_campaign}` : ''}
                          </td>
                          <td className="mono text-xs">{formatDateShort(l.next_followup_at)}</td>
                          <td><StatusPill status={l.status} /></td>
                          <td>
                            <div className="row-wrap">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setEditLead(l);
                                  setLeadStatus(l.status);
                                  setLeadFollowupDate(l.next_followup_at || '');
                                  setLeadFollowupNotes(l.followup_notes || '');
                                }}
                              >
                                Follow-Up
                              </Button>
                              {l.status !== 'PILOT_APPROVED' && (
                                <Button
                                  type="button"
                                  variant="teal"
                                  size="sm"
                                  onClick={() => {
                                    setProvisionLead(l);
                                    setProvisionedResult(null);
                                  }}
                                >
                                  Provision Pilot
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        ) : activeTab === 'customers' ? (
          /* ---------------- 3. CUSTOMER ORGANISATIONS ---------------- */
          <Card>
            <div className="card-header">
              <h3>Tenant Organisations</h3>
            </div>
            {orgs.length === 0 ? (
              <EmptyState title="No Organisations Provisioned" description="Approve a pilot lead to automatically provision an organisation workspace and Drive vault." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Organisation</th>
                      <th>Plan</th>
                      <th>Status</th>
                      <th>Plan End</th>
                      <th>Usage</th>
                      <th>Referral</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgs.map((o) => (
                      <tr key={o.org_id}>
                        <td>
                          <strong>{o.name}</strong>
                          <div className="mono text-xs text-muted">{o.org_id} · {o.segment}</div>
                        </td>
                        <td className="mono">{o.plan_code}</td>
                        <td><StatusPill status={o.status} /></td>
                        <td className="mono text-xs">{formatDateShort(o.plan_end)}</td>
                        <td className="mono text-xs">{o.project_count || 0} prj · {o.user_count || 0} usr</td>
                        <td className="mono text-xs">
                          {o.referral_code} {o.referred_by ? `(by ${o.referred_by})` : ''}
                        </td>
                        <td>
                          <div className="row-wrap">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setEditOrg(o);
                                setOrgStatus(o.status);
                                setOrgPlanEnd(o.plan_end || '');
                              }}
                            >
                              Status
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => setCommOrg(o)}
                            >
                              <Mail size={13} /> Message
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ) : activeTab === 'billing' ? (
          /* ---------------- 4. BILLING, INVOICES & EXPENSES ---------------- */
          <div className="stack-lg">
            <div className="grid-4">
              <div className="kpi-card">
                <span className="kpi-label">Paid Revenue</span>
                <span className="kpi-value" style={{ color: 'var(--teal)' }}>{formatInr(finSummary.paid_revenue_inr)}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Receivables</span>
                <span className="kpi-value">{formatInr(finSummary.pending_revenue_inr)}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Recorded Expenses</span>
                <span className="kpi-value">{formatInr(finSummary.total_expenses_inr)}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Net Operating Margin</span>
                <span className="kpi-value" style={{ color: finSummary.net_margin_inr >= 0 ? 'var(--teal)' : 'var(--red)' }}>
                  {formatInr(finSummary.net_margin_inr)}
                </span>
              </div>
            </div>

            <Card>
              <div className="card-header">
                <h3>Invoices Ledger</h3>
                {orgs.length > 0 && (
                  <Button type="button" variant="primary" size="sm" onClick={() => setInvModalOpen(true)}>
                    <Plus size={14} /> Issue Invoice
                  </Button>
                )}
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Org ID</th>
                      <th>Plan</th>
                      <th>Total (incl. GST)</th>
                      <th>UTR / Ref</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.invoice_id}>
                        <td className="mono">{inv.invoice_id}</td>
                        <td className="mono text-xs">{inv.org_id}</td>
                        <td className="mono text-xs">{inv.plan_code}</td>
                        <td className="mono"><strong>{formatInr(inv.total_inr)}</strong></td>
                        <td className="mono text-xs">{inv.payment_ref || '—'}</td>
                        <td><StatusPill status={inv.status} /></td>
                        <td>
                          {(inv.status === 'UNPAID' || inv.status === 'PROOF_SUBMITTED') && (
                            <div className="row-wrap">
                              <Button
                                type="button"
                                variant="teal"
                                size="sm"
                                onClick={() => setVerifyInvTarget({ invoice: inv, status: 'PAID' })}
                              >
                                <CheckCircle2 size={13} /> Verify PAID
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setVerifyInvTarget({ invoice: inv, status: 'VOID' })}
                              >
                                Void
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <div className="card-header">
                <h3>Operating &amp; Pilot Expenses</h3>
                <Button type="button" variant="secondary" size="sm" onClick={() => setExpModalOpen(true)}>
                  <Plus size={14} /> Record Expense
                </Button>
              </div>
              {expenses.length === 0 ? (
                <EmptyState title="No Expenses Recorded" description="Track onboarding, support, and campaign costs for deterministic net margin calculation." />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Date</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Org</th>
                        <th>Amount INR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((ex) => (
                        <tr key={ex.expense_id}>
                          <td className="mono text-xs">{ex.expense_id}</td>
                          <td className="mono text-xs">{formatDateShort(ex.expense_date)}</td>
                          <td><StatusPill status={ex.category} tone="neutral" /></td>
                          <td>{ex.description}</td>
                          <td className="mono text-xs">{ex.related_org_id || 'Platform'}</td>
                          <td className="mono"><strong>{formatInr(ex.amount_inr)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        ) : activeTab === 'operations' ? (
          /* ---------------- 5. SUPPORT & OPERATIONS ---------------- */
          <Card>
            <div className="card-header">
              <h3>Customer Support Tickets</h3>
            </div>
            {tickets.length === 0 ? (
              <EmptyState title="No Support Tickets" description="Customer support requests appear here." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Ticket</th>
                      <th>Org</th>
                      <th>Subject</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map((t) => (
                      <tr key={t.ticket_id}>
                        <td className="mono text-xs">{t.ticket_id}</td>
                        <td className="mono text-xs">{t.org_id}</td>
                        <td>
                          <strong>{t.subject}</strong>
                          <div className="text-xs text-muted">{t.description}</div>
                        </td>
                        <td><StatusPill status={t.priority} /></td>
                        <td><StatusPill status={t.status} /></td>
                        <td>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditTicket(t);
                              setTktStatus(t.status);
                              setTktNotes(t.admin_notes || '');
                            }}
                          >
                            Respond
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ) : activeTab === 'automation' ? (
          /* ---------------- 6. AUTOMATION & NOTIFICATION CENTRE ---------------- */
          <div className="stack-lg">
            <Card>
              <div className="card-header">
                <div>
                  <h3>Scheduled Automation &amp; Backup Runner</h3>
                  <p className="text-xs text-muted">
                    Manually trigger or verify Apps Script time-driven batches. All executions are audit logged.
                  </p>
                </div>
              </div>
              <div className="row-wrap">
                {(['DAILY_DIGEST', 'RENEWAL_CHECK', 'WEEKLY_DIGEST', 'BACKUP'] as const).map((job) => (
                  <Button
                    key={job}
                    type="button"
                    variant="secondary"
                    loading={runningJob === job}
                    onClick={() => handleRunJob(job)}
                  >
                    {job === 'BACKUP' ? <Database size={14} /> : <Play size={14} />} Run {job.replace('_', ' ')}
                  </Button>
                ))}
              </div>
              {lastJobOutput && (
                <pre
                  className="mono text-xs"
                  style={{ marginTop: 14, background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, overflowX: 'auto' }}
                >
                  {lastJobOutput}
                </pre>
              )}
            </Card>

            <Card>
              <div className="card-header">
                <h3>Admin Alerts ({unreadNotifs} unread)</h3>
                {unreadNotifs > 0 && (
                  <Button type="button" variant="secondary" size="sm" onClick={handleMarkNotifsRead}>
                    <Check size={14} /> Mark All Read
                  </Button>
                )}
              </div>
              <div className="stack-sm">
                {notifications.slice(0, 15).map((n) => (
                  <div key={n.notif_id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div className="row-wrap">
                        <StatusPill status={n.category} tone="info" />
                        <strong className="text-sm">{n.title}</strong>
                      </div>
                      <div className="text-xs text-muted">{n.message}</div>
                    </div>
                    <span className="text-xs text-muted">{formatDateShort(n.created_at)}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 style={{ marginBottom: 12 }}>Automation &amp; Error Execution Logs</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Action</th>
                      <th>Status</th>
                      <th>Details</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs
                      .filter((l) => l.log_type === 'AUTOMATION' || l.log_type === 'ERROR')
                      .map((l) => (
                        <tr key={l.log_id}>
                          <td><StatusPill status={l.log_type} /></td>
                          <td className="mono text-xs">{l.action}</td>
                          <td><StatusPill status={l.status} /></td>
                          <td className="mono text-xs">{l.details_json}</td>
                          <td className="text-xs">{formatDateShort(l.created_at)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        ) : (
          /* ---------------- 7. AUDIT TRAIL & PRICING PLANS ---------------- */
          <div className="stack-lg">
            <Card>
              <h3 style={{ marginBottom: 12 }}>Configurable Offerings &amp; Pricing Catalog</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Monthly INR</th>
                      <th>Limits (Prj / Usr / AI)</th>
                      <th>Active</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => (
                      <tr key={p.plan_code}>
                        <td className="mono">{p.plan_code}</td>
                        <td><strong>{p.name}</strong></td>
                        <td className="mono">{formatInr(p.monthly_inr)}</td>
                        <td className="mono text-xs">{p.max_projects} / {p.max_users} / {p.ai_checks_limit}</td>
                        <td><StatusPill status={isTruthyCell(p.active) ? 'ACTIVE' : 'DISABLED'} /></td>
                        <td>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditPlan(p);
                              setPlanName(p.name);
                              setPlanMonthly(Number(p.monthly_inr));
                              setPlanProjects(Number(p.max_projects));
                              setPlanUsers(Number(p.max_users));
                              setPlanAiLimit(Number(p.ai_checks_limit));
                              setPlanActive(isTruthyCell(p.active));
                            }}
                          >
                            Edit Tier
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <h3 style={{ marginBottom: 12 }}>Immutable Security &amp; Operations Audit Trail</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Org</th>
                      <th>Actor</th>
                      <th>Status</th>
                      <th>Details</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs
                      .filter((l) => l.log_type === 'AUDIT')
                      .map((l) => (
                        <tr key={l.log_id}>
                          <td className="mono text-xs">{l.action}</td>
                          <td className="mono text-xs">{l.org_id}</td>
                          <td className="mono text-xs">{l.actor_user_id}</td>
                          <td><StatusPill status={l.status} /></td>
                          <td className="mono text-xs">{l.details_json}</td>
                          <td className="text-xs">{formatDateShort(l.created_at)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* CAMPAIGN MODAL */}
        <Modal open={cmpModalOpen} onClose={() => setCmpModalOpen(false)} title="Create UTM Marketing Campaign">
          <form className="stack-md" onSubmit={handleSaveCampaign}>
            <div className="form-grid">
              <div className="field field-full">
                <label>Campaign Name *</label>
                <input className="input" required value={cmpName} onChange={(e) => setCmpName(e.target.value)} />
              </div>
              <div className="field">
                <label>Channel</label>
                <select className="select" value={cmpChannel} onChange={(e) => setCmpChannel(e.target.value as CampaignChannel)}>
                  <option value="LINKEDIN">LinkedIn</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="EMAIL">Email</option>
                  <option value="REFERRAL">Referral</option>
                  <option value="ORGANIC">Organic</option>
                </select>
              </div>
              <div className="field">
                <label>UTM Campaign Slug *</label>
                <input className="input mono" required value={cmpUtm} onChange={(e) => setCmpUtm(e.target.value)} placeholder="fab-pilot-q2" />
              </div>
              <div className="field">
                <label>Budget (INR)</label>
                <input type="number" min={0} className="input" value={cmpBudget} onChange={(e) => setCmpBudget(Number(e.target.value) || 0)} />
              </div>
              <div className="field field-full">
                <label>Notes</label>
                <input className="input" value={cmpNotes} onChange={(e) => setCmpNotes(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setCmpModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingCmp}>Save Campaign</Button>
            </div>
          </form>
        </Modal>

        {/* LEAD FOLLOW-UP MODAL */}
        <Modal open={Boolean(editLead)} onClose={() => setEditLead(null)} title={`Lead Follow-Up — ${editLead?.org_name || ''}`}>
          <form className="stack-md" onSubmit={handleUpdateLead}>
            <div className="field">
              <label>Pipeline Status</label>
              <select className="select" value={leadStatus} onChange={(e) => setLeadStatus(e.target.value as LeadStatus)}>
                <option value="NEW">NEW</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="QUALIFIED">QUALIFIED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
            <div className="field">
              <label>Next Follow-Up Date</label>
              <input type="date" className="input" value={leadFollowupDate} onChange={(e) => setLeadFollowupDate(e.target.value)} />
            </div>
            <div className="field">
              <label>Follow-Up Notes</label>
              <textarea className="textarea" value={leadFollowupNotes} onChange={(e) => setLeadFollowupNotes(e.target.value)} />
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setEditLead(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingLead}>Save Follow-Up</Button>
            </div>
          </form>
        </Modal>

        {/* PROVISION PILOT MODAL */}
        <Modal open={Boolean(provisionLead)} onClose={() => setProvisionLead(null)} title={`Approve & Provision Pilot — ${provisionLead?.org_name || ''}`}>
          {provisionedResult ? (
            <div className="stack-md">
              <AlertBanner tone="success" title="Tenant Workspace Provisioned">
                Organisation <strong className="mono">{provisionedResult.org_id}</strong> and initial invoice{' '}
                <strong className="mono">{provisionedResult.invoice_id}</strong> created.
              </AlertBanner>
              <div className="text-sm">
                <strong>Admin Invite Token:</strong> <span className="mono">{provisionedResult.invite_token}</span>
              </div>
              <div className="text-xs text-muted">
                Welcome Email Status: {provisionedResult.email_sent ? 'Dispatched via Gmail' : 'Skipped (copy invite token manually)'}
              </div>
              <div className="modal-footer">
                <Button type="button" variant="primary" onClick={() => setProvisionLead(null)}>Done</Button>
              </div>
            </div>
          ) : (
            <form className="stack-md" onSubmit={handleApprovePilot}>
              <div className="field">
                <label>Plan Tier</label>
                <select className="select" value={provPlanCode} onChange={(e) => setProvPlanCode(e.target.value)}>
                  {plans.map((p) => (
                    <option key={p.plan_code} value={p.plan_code}>
                      {p.name} ({formatInr(p.monthly_inr)}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Initial Duration (Days)</label>
                  <input type="number" min={7} max={365} className="input" value={provDuration} onChange={(e) => setProvDuration(Number(e.target.value) || 30)} />
                </div>
                <div className="field">
                  <label>Pilot Discount (INR)</label>
                  <input type="number" min={0} className="input" value={provDiscount} onChange={(e) => setProvDiscount(Number(e.target.value) || 0)} />
                </div>
              </div>
              <div className="modal-footer">
                <Button type="button" variant="secondary" onClick={() => setProvisionLead(null)}>Cancel</Button>
                <Button type="submit" variant="teal" loading={provisioning}>Approve &amp; Provision Workspace</Button>
              </div>
            </form>
          )}
        </Modal>

        {/* EDIT ORG STATUS MODAL */}
        <Modal open={Boolean(editOrg)} onClose={() => setEditOrg(null)} title={`Manage Organisation — ${editOrg?.name || ''}`}>
          <form className="stack-md" onSubmit={handleSaveOrg}>
            <div className="field">
              <label>Workspace Status</label>
              <select className="select" value={orgStatus} onChange={(e) => setOrgStatus(e.target.value as OrgStatus)}>
                <option value="PILOT">PILOT</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="PAST_DUE">PAST_DUE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
            <div className="field">
              <label>Plan End Date</label>
              <input type="date" className="input" value={orgPlanEnd} onChange={(e) => setOrgPlanEnd(e.target.value)} />
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setEditOrg(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingOrg}>Save Changes</Button>
            </div>
          </form>
        </Modal>

        {/* SEND CUSTOMER COMMUNICATION MODAL */}
        <Modal open={Boolean(commOrg)} onClose={() => setCommOrg(null)} title={`Message Org Admin — ${commOrg?.name || ''}`}>
          <form className="stack-md" onSubmit={handleSendComm}>
            <div className="field">
              <label>Subject *</label>
              <input className="input" required value={commSubject} onChange={(e) => setCommSubject(e.target.value)} />
            </div>
            <div className="field">
              <label>Message *</label>
              <textarea className="textarea" required value={commMsg} onChange={(e) => setCommMsg(e.target.value)} />
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setCommOrg(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={sendingComm}>Send Email &amp; Alert</Button>
            </div>
          </form>
        </Modal>

        {/* ISSUE INVOICE MODAL */}
        <Modal open={invModalOpen} onClose={() => setInvModalOpen(false)} title="Issue Deterministic Invoice">
          <form className="stack-md" onSubmit={handleCreateInvoice}>
            <div className="form-grid">
              <div className="field">
                <label>Organisation</label>
                <select className="select" value={newInvOrgId} onChange={(e) => setNewInvOrgId(e.target.value)}>
                  {orgs.map((o) => <option key={o.org_id} value={o.org_id}>{o.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Plan</label>
                <select className="select" value={newInvPlanCode} onChange={(e) => setNewInvPlanCode(e.target.value)}>
                  {plans.map((p) => <option key={p.plan_code} value={p.plan_code}>{p.plan_code}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Period Start *</label>
                <input type="date" className="input" required value={newInvStart} onChange={(e) => setNewInvStart(e.target.value)} />
              </div>
              <div className="field">
                <label>Period End *</label>
                <input type="date" className="input" required value={newInvEnd} onChange={(e) => setNewInvEnd(e.target.value)} />
              </div>
              <div className="field">
                <label>Subtotal INR *</label>
                <input type="number" min={0} className="input" required value={newInvSubtotal} onChange={(e) => setNewInvSubtotal(Number(e.target.value) || 0)} />
              </div>
              <div className="field">
                <label>Discount INR</label>
                <input type="number" min={0} className="input" value={newInvDiscount} onChange={(e) => setNewInvDiscount(Number(e.target.value) || 0)} />
              </div>
            </div>
            <AlertBanner tone="info">
              Preview: Tax ({newInvPreview.tax_pct}%) = <strong className="mono">{formatInr(newInvPreview.tax_inr)}</strong> · Total Due ={' '}
              <strong className="mono">{formatInr(newInvPreview.total_inr)}</strong>
            </AlertBanner>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setInvModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={creatingInv}>Issue Invoice</Button>
            </div>
          </form>
        </Modal>

        {/* VERIFY INVOICE CONFIRMATION */}
        <ConfirmDialog
          open={Boolean(verifyInvTarget)}
          title={`Confirm Invoice ${verifyInvTarget?.status || ''}`}
          message={`Mark invoice ${verifyInvTarget?.invoice.invoice_id || ''} (${formatInr(verifyInvTarget?.invoice.total_inr || 0)}) as ${verifyInvTarget?.status || ''}?`}
          confirmLabel={`Confirm ${verifyInvTarget?.status || ''}`}
          confirmVariant={verifyInvTarget?.status === 'PAID' ? 'teal' : 'danger'}
          loading={verifyingInv}
          onConfirm={handleVerifyInvoice}
          onCancel={() => setVerifyInvTarget(null)}
        />

        {/* RECORD EXPENSE MODAL */}
        <Modal open={expModalOpen} onClose={() => setExpModalOpen(false)} title="Record Operating Expense">
          <form className="stack-md" onSubmit={handleAddExpense}>
            <div className="form-grid">
              <div className="field">
                <label>Category</label>
                <select className="select" value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Date *</label>
                <input type="date" className="input" required value={expDate} onChange={(e) => setExpDate(e.target.value)} />
              </div>
              <div className="field">
                <label>Amount INR *</label>
                <input type="number" min={1} className="input" required value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value) || 0)} />
              </div>
              <div className="field">
                <label>Related Org (Optional)</label>
                <select className="select" value={expOrgId} onChange={(e) => setExpOrgId(e.target.value)}>
                  <option value="">Platform-wide</option>
                  {orgs.map((o) => <option key={o.org_id} value={o.org_id}>{o.name}</option>)}
                </select>
              </div>
              <div className="field field-full">
                <label>Description *</label>
                <input className="input" required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="On-site pilot onboarding workshop travel" />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setExpModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingExp}>Save Expense</Button>
            </div>
          </form>
        </Modal>

        {/* SUPPORT TICKET MODAL */}
        <Modal open={Boolean(editTicket)} onClose={() => setEditTicket(null)} title={`Ticket — ${editTicket?.ticket_id || ''}`}>
          <form className="stack-md" onSubmit={handleUpdateTicket}>
            <div className="field">
              <label>Status</label>
              <select className="select" value={tktStatus} onChange={(e) => setTktStatus(e.target.value as TicketStatus)}>
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
            <div className="field">
              <label>Support Response Notes</label>
              <textarea className="textarea" value={tktNotes} onChange={(e) => setTktNotes(e.target.value)} />
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setEditTicket(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingTicket}>Update Ticket</Button>
            </div>
          </form>
        </Modal>

        {/* PLAN EDITOR MODAL */}
        <Modal open={Boolean(editPlan)} onClose={() => setEditPlan(null)} title={`Configure Plan — ${editPlan?.plan_code || ''}`}>
          <form className="stack-md" onSubmit={handleSavePlan}>
            <div className="form-grid">
              <div className="field field-full">
                <label>Plan Name *</label>
                <input className="input" required value={planName} onChange={(e) => setPlanName(e.target.value)} />
              </div>
              <div className="field">
                <label>Monthly INR *</label>
                <input type="number" min={0} className="input" required value={planMonthly} onChange={(e) => setPlanMonthly(Number(e.target.value) || 0)} />
              </div>
              <div className="field">
                <label>Max Projects</label>
                <input type="number" min={1} className="input" required value={planProjects} onChange={(e) => setPlanProjects(Number(e.target.value) || 1)} />
              </div>
              <div className="field">
                <label>Max Users</label>
                <input type="number" min={1} className="input" required value={planUsers} onChange={(e) => setPlanUsers(Number(e.target.value) || 1)} />
              </div>
              <div className="field">
                <label>Monthly AI Runs</label>
                <input type="number" min={0} className="input" required value={planAiLimit} onChange={(e) => setPlanAiLimit(Number(e.target.value) || 0)} />
              </div>
              <div className="field field-full">
                <label>
                  <input type="checkbox" checked={planActive} onChange={(e) => setPlanActive(e.target.checked)} /> Active in Public Catalog
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setEditPlan(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={savingPlan}>Save Plan</Button>
            </div>
          </form>
        </Modal>
      </div>
    </WorkspaceLayout>
  );
};
