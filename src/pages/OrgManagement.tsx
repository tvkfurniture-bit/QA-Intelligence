import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CreditCard,
  Gift,
  HelpCircle,
  KeyRound,
  Plus,
  UploadCloud,
  UserPlus,
  Users
} from 'lucide-react';
import { ORG_INVITABLE_ROLES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api, fileToBase64 } from '../services/api';
import {
  Invoice,
  NotificationItem,
  Organisation,
  PlanOffering,
  SupportTicket,
  TicketPriority,
  User,
  UserRole
} from '../types';
import { formatDateShort, formatInr, isTruthyCell } from '../utils/calculations';
import { WorkspaceLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingState,
  Modal,
  ShareButtons,
  StatusPill,
  useToast
} from '../components/UI';

type OrgTab = 'notifications' | 'team' | 'billing' | 'support';

export const OrgManagementPage: React.FC<{ initialTab?: OrgTab }> = ({ initialTab = 'notifications' }) => {
  const { user, org, isOrgAdmin } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<OrgTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [markingRead, setMarkingRead] = useState(false);

  // Team
  const [teamUsers, setTeamUsers] = useState<User[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<UserRole>('ENGINEER');
  const [inviting, setInviting] = useState(false);
  const [latestInviteToken, setLatestInviteToken] = useState('');

  // Billing
  const [billingOrg, setBillingOrg] = useState<Organisation | null>(org);
  const [currentPlan, setCurrentPlan] = useState<PlanOffering | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [proofInvoice, setProofInvoice] = useState<Invoice | null>(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  // Support & Password
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [tktSubject, setTktSubject] = useState('');
  const [tktPriority, setTktPriority] = useState<TicketPriority>('MEDIUM');
  const [tktDesc, setTktDesc] = useState('');
  const [creatingTkt, setCreatingTkt] = useState(false);

  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [nRes, tRes, bRes, sRes] = await Promise.all([
        api.listNotifications(),
        api.listTeam(),
        api.getBillingSummary(),
        api.listSupportTickets()
      ]);
      setNotifications(nRes.notifications);
      setTeamUsers(tRes.users);
      setBillingOrg(bRes.org);
      setCurrentPlan(bRes.current_plan);
      setInvoices(bRes.invoices);
      setTickets(sRes.tickets);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load organisation settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const unreadCount = notifications.filter((n) => !isTruthyCell(n.is_read)).length;

  // ---------------- Notification Handlers ----------------
  const handleMarkRead = async (notifId?: string) => {
    setMarkingRead(true);
    try {
      await api.markNotificationRead(notifId);
      await loadAll();
      showToast(notifId ? 'Notification marked read.' : 'All notifications marked read.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update notifications.', 'error');
    } finally {
      setMarkingRead(false);
    }
  };

  // ---------------- Team Handlers ----------------
  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setLatestInviteToken('');
    try {
      const res = await api.inviteTeamMember({
        name: invName.trim(),
        email: invEmail.trim(),
        role: invRole
      });
      setLatestInviteToken(res.invite_token);
      setInvName('');
      setInvEmail('');
      await loadAll();
      showToast(
        res.email_sent
          ? 'Team member invited & email dispatched.'
          : 'Invite created (copy token manually due to Gmail quota).',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invite failed.', 'error');
    } finally {
      setInviting(false);
    }
  };

  const handleToggleUserStatus = async (member: User) => {
    const nextStatus = member.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    try {
      await api.updateTeamMemberStatus(member.user_id, nextStatus);
      await loadAll();
      showToast(`${member.name} marked ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  // ---------------- Billing Proof Handler ----------------
  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofInvoice) return;
    setSubmittingProof(true);
    try {
      let filePayload: { file_name?: string; mime_type?: string; base64_data?: string } = {};
      if (proofFile) {
        filePayload = await fileToBase64(proofFile);
      }
      await api.submitPaymentProof({
        invoice_id: proofInvoice.invoice_id,
        payment_ref: paymentRef.trim(),
        ...filePayload
      });
      setProofInvoice(null);
      setPaymentRef('');
      setProofFile(null);
      await loadAll();
      showToast('Payment reference submitted for Admin verification.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Proof submission failed.', 'error');
    } finally {
      setSubmittingProof(false);
    }
  };

  // ---------------- Support & Password Handlers ----------------
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingTkt(true);
    try {
      await api.createSupportTicket({
        subject: tktSubject.trim(),
        priority: tktPriority,
        description: tktDesc.trim()
      });
      setTktSubject('');
      setTktDesc('');
      await loadAll();
      showToast('Support ticket submitted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create ticket.', 'error');
    } finally {
      setCreatingTkt(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    setChangingPwd(true);
    try {
      await api.changePassword(curPwd, newPwd);
      setCurPwd('');
      setNewPwd('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password change failed.', 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  const referralUrl =
    typeof window !== 'undefined' && billingOrg?.referral_code
      ? `${window.location.origin}${window.location.pathname}#/contact?ref=${encodeURIComponent(billingOrg.referral_code)}`
      : '';

  const tabTitles: Record<OrgTab, string> = {
    notifications: 'Notification Centre',
    team: 'Team & Role Access',
    billing: 'Billing, Invoices & Referrals',
    support: 'Profile & Support'
  };

  return (
    <WorkspaceLayout mode="org" title={tabTitles[activeTab]} unreadCount={unreadCount}>
      <div className="stack-lg">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <Bell size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Notifications ({unreadCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'team' ? 'active' : ''}`}
            onClick={() => setActiveTab('team')}
          >
            <Users size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Team ({teamUsers.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'billing' ? 'active' : ''}`}
            onClick={() => setActiveTab('billing')}
          >
            <CreditCard size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Billing &amp; Referrals
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'support' ? 'active' : ''}`}
            onClick={() => setActiveTab('support')}
          >
            <HelpCircle size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Profile &amp; Support
          </button>
        </div>

        {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

        {loading ? (
          <LoadingState message="Loading organisation records..." />
        ) : activeTab === 'notifications' ? (
          /* ---------------- NOTIFICATIONS TAB ---------------- */
          <Card>
            <div className="card-header">
              <div>
                <h3>In-App Notification Centre</h3>
                <p className="text-xs text-muted">
                  Real-time AI flags, Inspector sign-offs, NCR reminders, and billing alerts.
                </p>
              </div>
              {unreadCount > 0 && (
                <Button type="button" variant="secondary" size="sm" loading={markingRead} onClick={() => handleMarkRead()}>
                  <Check size={14} /> Mark All Read
                </Button>
              )}
            </div>

            {notifications.length === 0 ? (
              <EmptyState
                icon={<Bell size={28} />}
                title="No Notifications"
                description="You are all caught up. Alerts for AI checks, approvals, and NCR deadlines appear here."
              />
            ) : (
              <div className="stack-sm">
                {notifications.map((n) => {
                  const read = isTruthyCell(n.is_read);
                  return (
                    <div
                      key={n.notif_id}
                      className="card card-compact"
                      style={{
                        background: read ? 'var(--bg-surface)' : 'var(--primary-soft)',
                        borderColor: read ? 'var(--border)' : 'var(--primary-border)'
                      }}
                    >
                      <div className="row-between">
                        <div className="stack-sm" style={{ gap: 4 }}>
                          <div className="row-wrap">
                            <StatusPill status={n.category} tone="info" />
                            <strong className="text-sm">{n.title}</strong>
                            {!read && <span className="badge badge-danger">NEW</span>}
                          </div>
                          <p className="text-sm text-muted">{n.message}</p>
                          <span className="text-xs text-muted">{formatDateShort(n.created_at)}</span>
                        </div>
                        {!read && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMarkRead(n.notif_id)}
                          >
                            Mark Read
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        ) : activeTab === 'team' ? (
          /* ---------------- TEAM & ACCESS TAB ---------------- */
          <Card>
            <div className="card-header">
              <div>
                <h3>Organisation Team &amp; QA Roles</h3>
                <p className="text-xs text-muted">
                  Only INSPECTOR and ORG_ADMIN roles can approve inspections and close NCRs.
                </p>
              </div>
              {isOrgAdmin && (
                <Button type="button" variant="primary" size="sm" onClick={() => {
                  setLatestInviteToken('');
                  setInviteOpen(true);
                }}>
                  <UserPlus size={15} /> Invite Member
                </Button>
              )}
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    {isOrgAdmin && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {teamUsers.map((member) => (
                    <tr key={member.user_id}>
                      <td>
                        <strong>{member.name}</strong>
                      </td>
                      <td className="mono">{member.email}</td>
                      <td>
                        <StatusPill status={member.role} tone="info" />
                      </td>
                      <td>
                        <StatusPill status={member.status} />
                      </td>
                      <td className="text-xs">{formatDateShort(member.last_login)}</td>
                      {isOrgAdmin && (
                        <td>
                          {member.user_id !== user?.user_id && member.status !== 'INVITED' && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handleToggleUserStatus(member)}
                            >
                              {member.status === 'ACTIVE' ? 'Disable' : 'Activate'}
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : activeTab === 'billing' ? (
          /* ---------------- BILLING & REFERRALS TAB ---------------- */
          <div className="stack-lg">
            <div className="grid-2">
              <Card>
                <div className="stack-sm">
                  <div className="row-between">
                    <h3>Active Subscription</h3>
                    {billingOrg && <StatusPill status={billingOrg.status} />}
                  </div>
                  <div className="kpi-value" style={{ fontSize: '1.35rem' }}>
                    {currentPlan?.name || billingOrg?.plan_code || '—'}
                  </div>
                  <div className="text-sm text-muted">
                    Period: <span className="mono">{billingOrg?.plan_start || '—'}</span> to{' '}
                    <span className="mono">{billingOrg?.plan_end || '—'}</span>
                  </div>
                  {currentPlan && (
                    <div className="text-xs text-muted">
                      Limits: {currentPlan.max_projects} projects · {currentPlan.max_users} users ·{' '}
                      {currentPlan.ai_checks_limit} AI runs/mo
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <div className="stack-sm">
                  <div className="row-wrap">
                    <Gift size={18} color="var(--primary)" />
                    <h3>Partner &amp; Subcontractor Referral Program</h3>
                  </div>
                  <p className="text-sm text-muted">
                    Invite EPC subcontractors, fabricators, or partner inspection agencies using your organisation&apos;s
                    referral code: <strong className="mono">{billingOrg?.referral_code || '—'}</strong>
                  </p>
                  {referralUrl && (
                    <ShareButtons
                      shareUrl={referralUrl}
                      title="Join QAIC — Quality Assurance Intelligence Cloud"
                    />
                  )}
                </div>
              </Card>
            </div>

            <Card>
              <div className="card-header">
                <h3>Deterministic Invoices &amp; Payment Verification</h3>
              </div>
              {invoices.length === 0 ? (
                <EmptyState
                  icon={<CreditCard size={28} />}
                  title="No Invoices Issued Yet"
                  description="Pilot and subscription invoices appear here with deterministic GST breakdowns."
                />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Invoice ID</th>
                        <th>Plan</th>
                        <th>Period</th>
                        <th>Subtotal</th>
                        <th>GST</th>
                        <th>Total INR</th>
                        <th>Status</th>
                        <th>Reference</th>
                        {isOrgAdmin && <th>Action</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr key={inv.invoice_id}>
                          <td className="mono">{inv.invoice_id}</td>
                          <td className="mono">{inv.plan_code}</td>
                          <td className="text-xs mono">
                            {inv.period_start} → {inv.period_end}
                          </td>
                          <td className="mono">{formatInr(inv.subtotal_inr)}</td>
                          <td className="mono">
                            {formatInr(inv.tax_inr)} ({inv.tax_pct}%)
                          </td>
                          <td className="mono">
                            <strong>{formatInr(inv.total_inr)}</strong>
                          </td>
                          <td>
                            <StatusPill status={inv.status} />
                          </td>
                          <td className="mono text-xs">{inv.payment_ref || '—'}</td>
                          {isOrgAdmin && (
                            <td>
                              {(inv.status === 'UNPAID' || inv.status === 'PROOF_SUBMITTED') && (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  onClick={() => {
                                    setProofInvoice(inv);
                                    setPaymentRef(inv.payment_ref || '');
                                  }}
                                >
                                  <UploadCloud size={14} /> Submit UTR
                                </Button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        ) : (
          /* ---------------- PROFILE & SUPPORT TAB ---------------- */
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <Card>
              <form className="stack-md" onSubmit={handleChangePassword}>
                <div className="row-wrap">
                  <KeyRound size={18} color="var(--primary)" />
                  <h3>Account Security</h3>
                </div>
                <div className="text-sm text-muted">
                  Signed in as <strong>{user?.name}</strong> (<span className="mono">{user?.email}</span>)
                </div>
                <div className="field">
                  <label htmlFor="cur-pwd">Current Password</label>
                  <input
                    id="cur-pwd"
                    type="password"
                    className="input"
                    required
                    value={curPwd}
                    onChange={(e) => setCurPwd(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-pwd">New Password (min 8 chars)</label>
                  <input
                    id="new-pwd"
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="secondary" loading={changingPwd}>
                  Update Password
                </Button>
              </form>
            </Card>

            <div className="stack-md">
              <Card>
                <form className="stack-md" onSubmit={handleCreateTicket}>
                  <h3>Submit Support Request</h3>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="tkt-sub">Subject *</label>
                      <input
                        id="tkt-sub"
                        className="input"
                        required
                        value={tktSubject}
                        onChange={(e) => setTktSubject(e.target.value)}
                        placeholder="Need help importing ITP template"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="tkt-pri">Priority</label>
                      <select
                        id="tkt-pri"
                        className="select"
                        value={tktPriority}
                        onChange={(e) => setTktPriority(e.target.value as TicketPriority)}
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                      </select>
                    </div>
                    <div className="field field-full">
                      <label htmlFor="tkt-desc">Description *</label>
                      <textarea
                        id="tkt-desc"
                        className="textarea"
                        required
                        value={tktDesc}
                        onChange={(e) => setTktDesc(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button type="submit" variant="primary" loading={creatingTkt}>
                    <Plus size={15} /> Create Ticket
                  </Button>
                </form>
              </Card>

              <Card>
                <h3 style={{ marginBottom: 10 }}>My Organisation Tickets</h3>
                {tickets.length === 0 ? (
                  <p className="text-sm text-muted">No support tickets logged.</p>
                ) : (
                  <div className="stack-sm">
                    {tickets.map((t) => (
                      <div key={t.ticket_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <div className="row-between">
                          <strong className="text-sm">{t.subject}</strong>
                          <StatusPill status={t.status} />
                        </div>
                        <div className="text-xs text-muted mono">
                          {t.ticket_id} · Priority: {t.priority} · {formatDateShort(t.created_at)}
                        </div>
                        {t.admin_notes && <div className="text-xs" style={{ marginTop: 4 }}>Support Reply: {t.admin_notes}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}

        {/* INVITE TEAM MODAL */}
        <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Team Member">
          <form className="stack-md" onSubmit={handleInviteMember}>
            {latestInviteToken && (
              <AlertBanner tone="success" title="Invite Token Created">
                Share token <strong className="mono">{latestInviteToken}</strong> with the user to activate at{' '}
                <span className="mono">/#/register</span>.
              </AlertBanner>
            )}
            <div className="field">
              <label htmlFor="inv-name">Full Name *</label>
              <input
                id="inv-name"
                className="input"
                required
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="inv-email">Work Email *</label>
              <input
                id="inv-email"
                type="email"
                className="input"
                required
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="inv-role">QA Workspace Role *</label>
              <select
                id="inv-role"
                className="select"
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as UserRole)}
              >
                {ORG_INVITABLE_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>
                Close
              </Button>
              <Button type="submit" variant="primary" loading={inviting}>
                Send Invitation
              </Button>
            </div>
          </form>
        </Modal>

        {/* SUBMIT PAYMENT PROOF MODAL */}
        <Modal
          open={Boolean(proofInvoice)}
          onClose={() => setProofInvoice(null)}
          title={`Submit Payment Proof — ${proofInvoice?.invoice_id || ''}`}
        >
          {proofInvoice && (
            <form className="stack-md" onSubmit={handleSubmitProof}>
              <AlertBanner tone="info">
                Amount Due: <strong className="mono">{formatInr(proofInvoice.total_inr)}</strong> (incl.{' '}
                {proofInvoice.tax_pct}% GST).
              </AlertBanner>
              <div className="field">
                <label htmlFor="pay-ref">NEFT / RTGS / UPI Reference / UTR *</label>
                <input
                  id="pay-ref"
                  className="input mono"
                  required
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="UTR504918273645"
                />
              </div>
              <div className="field">
                <label htmlFor="pay-file">Payment Receipt PDF/Image (Optional, Max 5 MB)</label>
                <input
                  id="pay-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="modal-footer">
                <Button type="button" variant="secondary" onClick={() => setProofInvoice(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submittingProof}>
                  Submit for Verification
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </WorkspaceLayout>
  );
};
