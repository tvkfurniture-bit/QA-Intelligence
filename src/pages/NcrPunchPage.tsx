import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, ShieldAlert, Sparkles, Wrench } from 'lucide-react';
import { NCR_CATEGORIES, SEVERITY_LEVELS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  AiFlag,
  AiReview,
  NcrPunchItem,
  NcrRecordType,
  Project,
  QaDocument,
  SeverityLevel
} from '../types';
import { formatDateShort, safeJsonParse } from '../utils/calculations';
import { WorkspaceLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Modal,
  StatusPill,
  useToast
} from '../components/UI';

function getLocalTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const NcrPunchPage: React.FC = () => {
  const { isApprover, isViewer } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<QaDocument[]>([]);
  const [items, setItems] = useState<NcrPunchItem[]>([]);
  const [aiResults, setAiResults] = useState<Record<string, AiReview>>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [filterProject, setFilterProject] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [recordType, setRecordType] = useState<NcrRecordType>('NCR');
  const [category, setCategory] = useState<string>(NCR_CATEGORIES[0]);
  const [severity, setSeverity] = useState<SeverityLevel>('MAJOR');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [creating, setCreating] = useState(false);

  // CAPA modal
  const [capaItem, setCapaItem] = useState<NcrPunchItem | null>(null);
  const [rootCause, setRootCause] = useState('');
  const [capaPlan, setCapaPlan] = useState('');
  const [evidenceDocId, setEvidenceDocId] = useState('');
  const [savingCapa, setSavingCapa] = useState(false);

  // AI & Closure states
  const [aiLoadingId, setAiLoadingId] = useState('');
  const [closeTarget, setCloseTarget] = useState<NcrPunchItem | null>(null);
  const [closing, setClosing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [pRes, nRes, dRes] = await Promise.all([
        api.listProjects(),
        api.listNcrPunch(),
        api.listDocuments()
      ]);
      setProjects(pRes.projects);
      setItems(nRes.items);
      setDocuments(dRes.documents);
      if (pRes.projects.length > 0) {
        setProjectId((prev) => prev || pRes.projects[0].project_id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load NCR & Punch items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const todayYmd = getLocalTodayYmd();

  const filteredItems = useMemo(
    () =>
      items.filter((it) => {
        if (filterProject && it.project_id !== filterProject) return false;
        if (filterType && it.record_type !== filterType) return false;
        if (filterStatus && it.status !== filterStatus) return false;
        return true;
      }),
    [items, filterProject, filterType, filterStatus]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) {
      showToast('Select a project first.', 'error');
      return;
    }
    setCreating(true);
    try {
      await api.createNcrPunch({
        project_id: projectId,
        record_type: recordType,
        category,
        severity,
        description: description.trim(),
        assigned_to: assignedTo.trim() || undefined,
        due_date: dueDate
      });
      setCreateOpen(false);
      setDescription('');
      setAssignedTo('');
      setDueDate('');
      await loadData();
      showToast(`${recordType} logged and notification dispatched.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to raise item.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const openCapaModal = (item: NcrPunchItem) => {
    setCapaItem(item);
    setRootCause(item.root_cause || '');
    setCapaPlan(item.capa_plan || '');
    setEvidenceDocId(item.evidence_doc_id || '');
  };

  const handleSubmitCapa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capaItem) return;
    setSavingCapa(true);
    try {
      await api.submitNcrCapa({
        item_id: capaItem.item_id,
        root_cause: rootCause.trim(),
        capa_plan: capaPlan.trim(),
        evidence_doc_id: evidenceDocId || undefined
      });
      setCapaItem(null);
      await loadData();
      showToast('CAPA submitted for Inspector verification.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit CAPA.', 'error');
    } finally {
      setSavingCapa(false);
    }
  };

  const handleRunAi = async (itemId: string) => {
    setAiLoadingId(itemId);
    try {
      const res = await api.runNcrAi(itemId);
      setAiResults((prev) => ({ ...prev, [itemId]: res.ai_review }));
      showToast('AI CAPA advisory suggestions generated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI assistant failed.', 'error');
    } finally {
      setAiLoadingId('');
    }
  };

  const handleCloseItem = async () => {
    if (!closeTarget) return;
    setClosing(true);
    try {
      await api.closeNcrPunch(closeTarget.item_id);
      setCloseTarget(null);
      await loadData();
      showToast('Item verified & closed. Project readiness updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Closure failed.', 'error');
    } finally {
      setClosing(false);
    }
  };

  return (
    <WorkspaceLayout mode="org" title="NCRs & Punch List CAPA Tracker">
      <div className="stack-lg">
        {/* Filter & Action Toolbar */}
        <Card compact>
          <div className="row-between">
            <div className="row-wrap">
              <select
                aria-label="Filter by project"
                className="select"
                style={{ width: 'auto', minWidth: 180 }}
                value={filterProject}
                onChange={(e) => setFilterProject(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.code}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by type"
                className="select"
                style={{ width: 'auto' }}
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="NCR">NCR Only</option>
                <option value="PUNCH">Punch List Only</option>
              </select>

              <select
                aria-label="Filter by status"
                className="select"
                style={{ width: 'auto' }}
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="OPEN">OPEN</option>
                <option value="ACTION_SUBMITTED">ACTION SUBMITTED</option>
                <option value="VERIFIED_CLOSED">VERIFIED CLOSED</option>
              </select>
            </div>

            {!isViewer && projects.length > 0 && (
              <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> Raise NCR / Punch Item
              </Button>
            )}
          </div>
        </Card>

        {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

        {loading ? (
          <LoadingState message="Loading NCRs and punch items..." />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert size={32} />}
            title="No NCRs or Punch Items Found"
            description="Raise non-conformance reports or handover punch list items linked to your active projects."
            action={
              !isViewer && projects.length > 0 ? (
                <Button type="button" onClick={() => setCreateOpen(true)}>
                  Raise First Item
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="stack-md">
            {filteredItems.map((it) => {
              const isOverdue = it.status !== 'VERIFIED_CLOSED' && it.due_date && it.due_date < todayYmd;
              const aiRev = aiResults[it.item_id];
              const flags = aiRev ? safeJsonParse<AiFlag[]>(aiRev.flags_json, []) : [];
              const proj = projects.find((p) => p.project_id === it.project_id);

              return (
                <Card key={it.item_id}>
                  <div className="stack-md">
                    <div className="row-between">
                      <div className="row-wrap">
                        <span className="mono text-xs text-muted">{it.item_id}</span>
                        <StatusPill status={it.record_type} tone="info" />
                        <StatusPill status={it.severity} />
                        <StatusPill status={it.status} />
                        <span className="badge badge-neutral">{it.category}</span>
                        {proj && <span className="mono text-xs text-muted">{proj.code}</span>}
                        {isOverdue && <StatusPill status="OVERDUE" tone="danger" />}
                      </div>

                      <div className="row-wrap">
                        {!isViewer && it.status !== 'VERIFIED_CLOSED' && (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => openCapaModal(it)}
                            >
                              <Wrench size={14} /> {it.capa_plan ? 'Update CAPA' : 'Submit CAPA'}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              loading={aiLoadingId === it.item_id}
                              onClick={() => handleRunAi(it.item_id)}
                            >
                              <Sparkles size={14} /> AI CAPA Assist
                            </Button>
                          </>
                        )}
                        {isApprover && it.status !== 'VERIFIED_CLOSED' && (
                          <Button
                            type="button"
                            variant="teal"
                            size="sm"
                            onClick={() => setCloseTarget(it)}
                          >
                            <CheckCircle2 size={14} /> Verify &amp; Close
                          </Button>
                        )}
                      </div>
                    </div>

                    <p style={{ fontWeight: 500 }}>{it.description}</p>

                    <div className="row-wrap text-xs text-muted">
                      <span>Due Date: <strong className="mono">{formatDateShort(it.due_date)}</strong></span>
                      {it.assigned_to && <span>· Assigned To: {it.assigned_to}</span>}
                      {it.closed_at && <span>· Closed: {formatDateShort(it.closed_at)}</span>}
                    </div>

                    {(it.root_cause || it.capa_plan) && (
                      <div
                        className="grid-2"
                        style={{ background: 'var(--bg-canvas)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}
                      >
                        <div>
                          <div className="text-xs text-muted" style={{ fontWeight: 700 }}>
                            ROOT CAUSE
                          </div>
                          <div className="text-sm">{it.root_cause || '—'}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted" style={{ fontWeight: 700 }}>
                            CORRECTIVE / PREVENTIVE PLAN
                          </div>
                          <div className="text-sm">{it.capa_plan || '—'}</div>
                        </div>
                      </div>
                    )}

                    {aiRev && (
                      <div className="alert alert-warning">
                        <div className="stack-sm">
                          <strong>AI Advisory CAPA Notes (Score: {aiRev.completeness_score}/100)</strong>
                          <p className="text-sm">{aiRev.summary}</p>
                          {flags.length > 0 && (
                            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem' }}>
                              {flags.map((f, idx) => (
                                <li key={idx}>
                                  <strong>[{f.severity}] {f.field}:</strong> {f.issue} — <em>{f.recommendation}</em>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* CREATE NCR / PUNCH MODAL */}
        <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Raise NCR or Punch List Item">
          <form className="stack-md" onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="ncr-proj">Project *</label>
                <select
                  id="ncr-proj"
                  className="select"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.project_id} value={p.project_id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ncr-type">Record Type *</label>
                <select
                  id="ncr-type"
                  className="select"
                  value={recordType}
                  onChange={(e) => setRecordType(e.target.value as NcrRecordType)}
                >
                  <option value="NCR">Non-Conformance Report (NCR)</option>
                  <option value="PUNCH">Handover Punch Item</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ncr-cat">Defect Category *</label>
                <select
                  id="ncr-cat"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {NCR_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ncr-sev">Severity *</label>
                <select
                  id="ncr-sev"
                  className="select"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                >
                  {SEVERITY_LEVELS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ncr-due">Target Due Date *</label>
                <input
                  id="ncr-due"
                  type="date"
                  className="input"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="ncr-ass">Assigned Owner / Sub-Team</label>
                <input
                  id="ncr-ass"
                  className="input"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  placeholder="Welding Supervisor / Bay 2"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="ncr-desc">Non-Conformance / Punch Description *</label>
                <textarea
                  id="ncr-desc"
                  className="textarea"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify joint/spool ID, observed non-conformance, and applicable standard deviation..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={creating}>
                Log {recordType}
              </Button>
            </div>
          </form>
        </Modal>

        {/* SUBMIT CAPA MODAL */}
        <Modal
          open={Boolean(capaItem)}
          onClose={() => setCapaItem(null)}
          title={`Submit CAPA — ${capaItem?.item_id || ''}`}
        >
          <form className="stack-md" onSubmit={handleSubmitCapa}>
            <div className="field">
              <label htmlFor="capa-rc">Root Cause Analysis *</label>
              <textarea
                id="capa-rc"
                className="textarea"
                required
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="Insufficient purge gas flow during root pass..."
              />
            </div>
            <div className="field">
              <label htmlFor="capa-plan">Corrective &amp; Preventive Action Plan *</label>
              <textarea
                id="capa-plan"
                className="textarea"
                required
                value={capaPlan}
                onChange={(e) => setCapaPlan(e.target.value)}
                placeholder="Cut out joint W-14, re-weld per WPS-02, perform 100% RT & retrain welder."
              />
            </div>
            <div className="field">
              <label htmlFor="capa-doc">Link Supporting Evidence Document (Optional)</label>
              <select
                id="capa-doc"
                className="select"
                value={evidenceDocId}
                onChange={(e) => setEvidenceDocId(e.target.value)}
              >
                <option value="">None</option>
                {documents
                  .filter((d) => !capaItem || d.project_id === capaItem.project_id)
                  .map((d) => (
                    <option key={d.doc_id} value={d.doc_id}>
                      {d.doc_id} — {d.title}
                    </option>
                  ))}
              </select>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setCapaItem(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingCapa}>
                Submit for Verification
              </Button>
            </div>
          </form>
        </Modal>

        {/* INSPECTOR CLOSURE CONFIRMATION */}
        <ConfirmDialog
          open={Boolean(closeTarget)}
          title="Verify & Close Quality Item"
          message={`Confirm that corrective action for ${closeTarget?.item_id || ''} has been physically/documentarily verified by an Inspector? This action updates project readiness and is audit logged.`}
          confirmLabel="Verify & Close"
          confirmVariant="teal"
          loading={closing}
          onConfirm={handleCloseItem}
          onCancel={() => setCloseTarget(null)}
        />
      </div>
    </WorkspaceLayout>
  );
};
