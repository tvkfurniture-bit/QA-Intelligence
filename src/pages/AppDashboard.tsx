import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  ClipboardCheck,
  FileText,
  FolderKanban,
  RefreshCw,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { WorkspaceOverviewData } from '../types';
import { formatDateShort } from '../utils/calculations';
import { WorkspaceLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingState,
  ProgressBar,
  StatusPill
} from '../components/UI';

export const AppDashboard: React.FC = () => {
  const { user, isApprover, isViewer } = useAuth();
  const [data, setData] = useState<WorkspaceOverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getWorkspaceOverview();
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load workspace overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <WorkspaceLayout
      mode="org"
      title="Workspace Overview"
      unreadCount={data?.kpis.unread_notifications}
    >
      <div className="stack-lg">
        {/* Governance & Role Context Banner */}
        <AlertBanner tone="info" title={`Signed in as ${user?.name || ''} (${user?.role || ''})`}>
          AI completeness screening is strictly advisory.{' '}
          {isApprover
            ? 'You hold Inspector/Admin sign-off authority to approve checklists, certify documents, and close NCRs.'
            : isViewer
              ? 'You have read-only reviewer access to quality records and readiness metrics.'
              : 'You can create projects, execute checklists, upload MTCs/reports, and submit CAPA for Inspector approval.'}
        </AlertBanner>

        {errorMsg && (
          <AlertBanner tone="danger" title="Unable to fetch workspace metrics">
            <div className="row-between">
              <span>{errorMsg}</span>
              <Button type="button" variant="secondary" size="sm" onClick={loadOverview}>
                <RefreshCw size={14} /> Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {loading && !data ? (
          <LoadingState message="Loading organisation QA metrics..." />
        ) : data ? (
          <>
            {/* KPI Summary Grid */}
            <div className="grid-4">
              <div className="kpi-card">
                <span className="kpi-label">Active Packages</span>
                <span className="kpi-value">{data.kpis.projects_count}</span>
                <span className="kpi-sub">Avg Readiness: {data.kpis.avg_readiness_pct}%</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Pending Sign-Offs</span>
                <span className="kpi-value">{data.kpis.pending_approvals}</span>
                <span className="kpi-sub">Checklists &amp; documents awaiting Inspector</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Open NCR / Punch</span>
                <span className="kpi-value" style={{ color: data.kpis.open_ncr_punch > 0 ? 'var(--red)' : 'var(--teal)' }}>
                  {data.kpis.open_ncr_punch}
                </span>
                <span className="kpi-sub">Active non-conformances &amp; punch items</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">AI Flags Pending</span>
                <span className="kpi-value" style={{ color: data.kpis.ai_flagged_pending > 0 ? 'var(--amber)' : 'var(--ink)' }}>
                  {data.kpis.ai_flagged_pending}
                </span>
                <span className="kpi-sub">Unread alerts: {data.kpis.unread_notifications}</span>
              </div>
            </div>

            {/* Quick Action Bar */}
            <Card compact>
              <div className="row-between">
                <span className="text-sm" style={{ fontWeight: 600 }}>
                  Quick Quality Workflows
                </span>
                <div className="row-wrap">
                  <Link to="/app/projects" className="btn btn-secondary btn-sm">
                    <FolderKanban size={15} /> Projects &amp; ITPs
                  </Link>
                  <Link to="/app/checklists" className="btn btn-secondary btn-sm">
                    <ClipboardCheck size={15} /> Checklists
                  </Link>
                  <Link to="/app/documents" className="btn btn-secondary btn-sm">
                    <FileText size={15} /> Docs &amp; MTCs
                  </Link>
                  <Link to="/app/ncr-punch" className="btn btn-secondary btn-sm">
                    <ShieldAlert size={15} /> NCR &amp; Punch
                  </Link>
                  <Link to="/app/notifications" className="btn btn-secondary btn-sm">
                    <Bell size={15} /> Notifications ({data.kpis.unread_notifications})
                  </Link>
                </div>
              </div>
            </Card>

            {/* Active Projects Readiness */}
            <Card>
              <div className="card-header">
                <div>
                  <h3>Project &amp; Fabrication Package Readiness</h3>
                  <p className="text-xs text-muted">
                    Calculated deterministically from approved checklists, certified documents, and closed NCRs.
                  </p>
                </div>
                <Link to="/app/projects" className="btn btn-secondary btn-sm">
                  Manage Projects <ArrowRight size={14} />
                </Link>
              </div>

              {data.projects.length === 0 ? (
                <EmptyState
                  icon={<FolderKanban size={30} />}
                  title="No Projects or Packages Yet"
                  description="Create your first project or fabrication package and add Inspection & Test Plan (ITP) stages."
                  action={
                    !isViewer ? (
                      <Link to="/app/projects" className="btn btn-primary btn-sm">
                        Create First Project
                      </Link>
                    ) : undefined
                  }
                />
              ) : (
                <div className="grid-2">
                  {data.projects.map((p) => (
                    <div
                      key={p.project_id}
                      className="card card-compact"
                      style={{ background: 'var(--bg-canvas)' }}
                    >
                      <div className="stack-sm">
                        <div className="row-between">
                          <span className="mono text-xs text-muted">{p.code}</span>
                          <StatusPill status={p.status} />
                        </div>
                        <h4>{p.name}</h4>
                        <span className="text-xs text-muted">
                          {p.discipline} {p.client_name ? `· Client: ${p.client_name}` : ''}
                        </span>
                        <ProgressBar value={Number(p.readiness_pct || 0)} label="Dossier Readiness" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Pending Approvals & Recent NCRs */}
            <div className="grid-2">
              <Card>
                <div className="card-header">
                  <h3>Awaiting Inspector Sign-Off</h3>
                  <Link to="/app/checklists" className="text-xs">
                    View Checklists →
                  </Link>
                </div>

                {data.pending_checklists.length === 0 && data.pending_documents.length === 0 ? (
                  <EmptyState
                    icon={<Sparkles size={26} />}
                    title="Queue Clear"
                    description="No submitted checklists or pending documents are waiting for inspector verification."
                  />
                ) : (
                  <div className="stack-sm">
                    {data.pending_checklists.map((c) => (
                      <div key={c.checklist_id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <div>
                          <div className="text-sm" style={{ fontWeight: 600 }}>
                            {c.title}
                          </div>
                          <div className="text-xs text-muted mono">
                            Checklist {c.checklist_id} · AI: {c.ai_status}
                          </div>
                        </div>
                        <Link to="/app/checklists" className="btn btn-secondary btn-sm">
                          Review
                        </Link>
                      </div>
                    ))}
                    {data.pending_documents.map((d) => (
                      <div key={d.doc_id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <div>
                          <div className="text-sm" style={{ fontWeight: 600 }}>
                            {d.title}
                          </div>
                          <div className="text-xs text-muted mono">
                            {d.doc_type} · AI: {d.ai_status}
                          </div>
                        </div>
                        <Link to="/app/documents" className="btn btn-secondary btn-sm">
                          Inspect
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <div className="card-header">
                  <h3>Recent NCRs &amp; Punch Items</h3>
                  <Link to="/app/ncr-punch" className="text-xs">
                    Open Tracker →
                  </Link>
                </div>

                {data.recent_ncrs.length === 0 ? (
                  <EmptyState
                    icon={<ShieldAlert size={26} />}
                    title="No NCRs or Punch Items"
                    description="No non-conformances or punch items have been raised yet."
                  />
                ) : (
                  <div className="stack-sm">
                    {data.recent_ncrs.map((n) => (
                      <div key={n.item_id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="row-wrap" style={{ gap: 6 }}>
                            <span className="mono text-xs">{n.item_id}</span>
                            <StatusPill status={n.severity} />
                            <StatusPill status={n.status} />
                          </div>
                          <div className="text-sm" style={{ marginTop: 4 }}>
                            {n.description}
                          </div>
                          <div className="text-xs text-muted">Due: {formatDateShort(n.due_date)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </WorkspaceLayout>
  );
};
