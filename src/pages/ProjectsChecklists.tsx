import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react';
import { QA_DISCIPLINES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  AiFlag,
  Checklist,
  ChecklistLineItem,
  InspectionType,
  ItpStep,
  Project
} from '../types';
import { formatDateShort, safeJsonParse } from '../utils/calculations';
import { WorkspaceLayout } from '../components/Layout';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingState,
  Modal,
  ProgressBar,
  StatusPill,
  useToast
} from '../components/UI';

export const ProjectsChecklistsPage: React.FC<{ initialTab?: 'projects' | 'checklists' }> = ({
  initialTab = 'projects'
}) => {
  const { isApprover, isViewer } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'projects' | 'checklists'>(initialTab);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [itpSteps, setItpSteps] = useState<ItpStep[]>([]);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Project modal state
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [projCode, setProjCode] = useState('');
  const [projName, setProjName] = useState('');
  const [projClient, setProjClient] = useState('');
  const [projDiscipline, setProjDiscipline] = useState<string>(QA_DISCIPLINES[0]);
  const [projLocation, setProjLocation] = useState('');
  const [savingProj, setSavingProj] = useState(false);

  // ITP Step modal state
  const [itpModalOpen, setItpModalOpen] = useState(false);
  const [stepNo, setStepNo] = useState('');
  const [activity, setActivity] = useState('');
  const [standardRef, setStandardRef] = useState('');
  const [inspectionType, setInspectionType] = useState<InspectionType>('HOLD');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [savingItp, setSavingItp] = useState(false);

  // Checklist modal state
  const [chkModalOpen, setChkModalOpen] = useState(false);
  const [editingChecklistId, setEditingChecklistId] = useState<string>('');
  const [chkTitle, setChkTitle] = useState('');
  const [chkItpId, setChkItpId] = useState('');
  const [chkScheduledDate, setChkScheduledDate] = useState('');
  const [chkItems, setChkItems] = useState<ChecklistLineItem[]>([
    { item: '', specification: '', observed_value: '', result: 'PASS', remarks: '' }
  ]);
  const [savingChk, setSavingChk] = useState(false);

  // Schedule Calendar modal state
  const [schedModalChk, setSchedModalChk] = useState<Checklist | null>(null);
  const [schedDate, setSchedDate] = useState('');
  const [schedInspectorEmail, setSchedInspectorEmail] = useState('');
  const [scheduling, setScheduling] = useState(false);

  // Inspector Approval modal state
  const [approveModalChk, setApproveModalChk] = useState<Checklist | null>(null);
  const [approveDecision, setApproveDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [approveRemarks, setApproveRemarks] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [approving, setApproving] = useState(false);

  // AI loading state per checklist ID
  const [aiRunningId, setAiRunningId] = useState<string>('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadBaseData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [pRes, cRes] = await Promise.all([api.listProjects(), api.listChecklists()]);
      setProjects(pRes.projects);
      setChecklists(cRes.checklists);
      if (pRes.projects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(pRes.projects[0].project_id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load projects and checklists.');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (!selectedProjectId) {
      setItpSteps([]);
      return;
    }
    api
      .listItpSteps(selectedProjectId)
      .then((res) => setItpSteps(res.steps))
      .catch(() => setItpSteps([]));
  }, [selectedProjectId]);

  const selectedProject = projects.find((p) => p.project_id === selectedProjectId) || null;
  const filteredChecklists = selectedProjectId
    ? checklists.filter((c) => c.project_id === selectedProjectId)
    : checklists;

  // ---------------- Project Handlers ----------------
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProj(true);
    try {
      const res = await api.createProject({
        code: projCode.trim(),
        name: projName.trim(),
        client_name: projClient.trim(),
        discipline: projDiscipline,
        location: projLocation.trim()
      });
      setProjects((prev) => [...prev, res.project]);
      setSelectedProjectId(res.project.project_id);
      setProjModalOpen(false);
      setProjCode('');
      setProjName('');
      setProjClient('');
      setProjLocation('');
      showToast(`Project ${res.project.code} & Drive folder created.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create project.', 'error');
    } finally {
      setSavingProj(false);
    }
  };

  // ---------------- ITP Handlers ----------------
  const handleCreateItp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setSavingItp(true);
    try {
      const res = await api.createItpStep({
        project_id: selectedProjectId,
        step_no: stepNo.trim(),
        activity: activity.trim(),
        standard_ref: standardRef.trim(),
        inspection_type: inspectionType,
        acceptance_criteria: acceptanceCriteria.trim()
      });
      setItpSteps((prev) => [...prev, res.step]);
      setItpModalOpen(false);
      setStepNo('');
      setActivity('');
      setStandardRef('');
      setAcceptanceCriteria('');
      showToast('ITP stage added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add ITP stage.', 'error');
    } finally {
      setSavingItp(false);
    }
  };

  // ---------------- Checklist Handlers ----------------
  const openNewChecklist = () => {
    setEditingChecklistId('');
    setChkTitle('');
    setChkItpId(itpSteps[0]?.itp_step_id || '');
    setChkScheduledDate('');
    setChkItems([{ item: '', specification: '', observed_value: '', result: 'PASS', remarks: '' }]);
    setChkModalOpen(true);
  };

  const openEditChecklist = (c: Checklist) => {
    setEditingChecklistId(c.checklist_id);
    setChkTitle(c.title);
    setChkItpId(c.itp_step_id || '');
    setChkScheduledDate(c.scheduled_date || '');
    const parsed = safeJsonParse<ChecklistLineItem[]>(c.items_json, []);
    setChkItems(
      parsed.length > 0
        ? parsed
        : [{ item: '', specification: '', observed_value: '', result: 'PASS', remarks: '' }]
    );
    setChkModalOpen(true);
  };

  const handleSaveChecklist = async (submitForApproval: boolean) => {
    if (!selectedProjectId) {
      showToast('Select a project first.', 'error');
      return;
    }
    const cleanItems = chkItems.filter((it) => it.item.trim() !== '');
    if (!chkTitle.trim() || cleanItems.length === 0) {
      showToast('Provide a checklist title and at least one inspection item.', 'error');
      return;
    }

    setSavingChk(true);
    try {
      await api.saveChecklist({
        checklist_id: editingChecklistId || undefined,
        project_id: selectedProjectId,
        itp_step_id: chkItpId || undefined,
        title: chkTitle.trim(),
        items: cleanItems,
        scheduled_date: chkScheduledDate || undefined,
        submit_for_approval: submitForApproval
      });
      setChkModalOpen(false);
      await loadBaseData();
      showToast(submitForApproval ? 'Checklist submitted for Inspector Sign-Off.' : 'Draft saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save checklist.', 'error');
    } finally {
      setSavingChk(false);
    }
  };

  const handleScheduleInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedModalChk) return;
    setScheduling(true);
    try {
      const res = await api.scheduleChecklist({
        checklist_id: schedModalChk.checklist_id,
        scheduled_date: schedDate,
        inspector_email: schedInspectorEmail.trim() || undefined
      });
      setSchedModalChk(null);
      await loadBaseData();
      showToast(
        res.calendar.created
          ? 'Inspection scheduled & Google Calendar invite created.'
          : 'Inspection date saved (Calendar invite skipped).',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Scheduling failed.', 'error');
    } finally {
      setScheduling(false);
    }
  };

  const handleRunAi = async (checklistId: string) => {
    setAiRunningId(checklistId);
    try {
      const res = await api.runChecklistAi(checklistId);
      setChecklists((prev) =>
        prev.map((c) =>
          c.checklist_id === checklistId ? { ...res.checklist, latest_ai_review: res.ai_review } : c
        )
      );
      showToast(`AI pre-check completed: ${res.checklist.ai_status}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI pre-check failed.', 'error');
    } finally {
      setAiRunningId('');
    }
  };

  const handleInspectorSignOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveModalChk) return;
    setApproving(true);
    try {
      await api.approveChecklist({
        checklist_id: approveModalChk.checklist_id,
        decision: approveDecision,
        inspector_remarks: approveRemarks.trim(),
        override_reason: overrideReason.trim() || undefined
      });
      setApproveModalChk(null);
      setApproveRemarks('');
      setOverrideReason('');
      await loadBaseData();
      showToast(`Checklist marked as ${approveDecision}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    } finally {
      setApproving(false);
    }
  };

  return (
    <WorkspaceLayout
      mode="org"
      title={activeTab === 'projects' ? 'Projects & Inspection Plans (ITP)' : 'Digital Checklists & Sign-Offs'}
    >
      <div className="stack-lg">
        <div className="row-between">
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
              onClick={() => setActiveTab('projects')}
            >
              Projects &amp; ITPs ({projects.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'checklists' ? 'active' : ''}`}
              onClick={() => setActiveTab('checklists')}
            >
              Digital Checklists ({filteredChecklists.length})
            </button>
          </div>

          <div className="row-wrap">
            {projects.length > 0 && (
              <select
                aria-label="Filter by Project"
                className="select"
                style={{ width: 'auto', minWidth: 220 }}
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            )}
            {!isViewer && (
              <Button type="button" variant="primary" size="sm" onClick={() => setProjModalOpen(true)}>
                <Plus size={15} /> New Project
              </Button>
            )}
          </div>
        </div>

        {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

        {loading ? (
          <LoadingState message="Loading projects, ITP stages, and checklists..." />
        ) : activeTab === 'projects' ? (
          projects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban size={32} />}
              title="No Projects Created"
              description="Create your first project or fabrication package to build an Inspection & Test Plan."
              action={
                !isViewer ? (
                  <Button type="button" onClick={() => setProjModalOpen(true)}>
                    <Plus size={16} /> Create First Project
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="stack-lg">
              {selectedProject && (
                <Card>
                  <div className="row-between">
                    <div className="stack-sm">
                      <div className="row-wrap">
                        <span className="mono badge badge-info">{selectedProject.code}</span>
                        <StatusPill status={selectedProject.status} />
                      </div>
                      <h2>{selectedProject.name}</h2>
                      <p className="text-sm text-muted">
                        Discipline: {selectedProject.discipline}
                        {selectedProject.client_name ? ` · Client: ${selectedProject.client_name}` : ''}
                        {selectedProject.location ? ` · Location: ${selectedProject.location}` : ''}
                      </p>
                    </div>
                    <div style={{ minWidth: 220 }}>
                      <ProgressBar value={Number(selectedProject.readiness_pct || 0)} label="Package Readiness" />
                    </div>
                  </div>
                </Card>
              )}

              <Card>
                <div className="card-header">
                  <div>
                    <h3>Inspection &amp; Test Plan (ITP) Milestones</h3>
                    <p className="text-xs text-muted">
                      Hold, Witness, Review, and Surveillance points mapped to applicable engineering codes.
                    </p>
                  </div>
                  {!isViewer && selectedProject && (
                    <Button type="button" variant="secondary" size="sm" onClick={() => setItpModalOpen(true)}>
                      <Plus size={15} /> Add ITP Stage
                    </Button>
                  )}
                </div>

                {itpSteps.length === 0 ? (
                  <EmptyState
                    title="No ITP Stages Defined"
                    description="Add Hold, Witness, or Review inspection stages for this package."
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Step</th>
                          <th>Activity</th>
                          <th>Type</th>
                          <th>Standard Ref</th>
                          <th>Acceptance Criteria</th>
                        </tr>
                      </thead>
                      <tbody>
                        {itpSteps.map((s) => (
                          <tr key={s.itp_step_id}>
                            <td className="mono">{s.step_no}</td>
                            <td>
                              <strong>{s.activity}</strong>
                            </td>
                            <td>
                              <StatusPill status={s.inspection_type} />
                            </td>
                            <td className="mono">{s.standard_ref || '—'}</td>
                            <td>{s.acceptance_criteria}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          )
        ) : (
          /* CHECKLISTS TAB */
          <div className="stack-md">
            <div className="row-between">
              <p className="text-sm text-muted">
                AI screens checklist completeness. Only certified Inspectors or Org Admins can approve.
              </p>
              {!isViewer && selectedProject && (
                <Button type="button" variant="primary" size="sm" onClick={openNewChecklist}>
                  <Plus size={15} /> New Inspection Checklist
                </Button>
              )}
            </div>

            {filteredChecklists.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck size={32} />}
                title="No Checklists Yet"
                description="Create a digital inspection checklist linked to your project ITP."
                action={
                  !isViewer && selectedProject ? (
                    <Button type="button" onClick={openNewChecklist}>
                      Create First Checklist
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="stack-md">
                {filteredChecklists.map((chk) => {
                  const items = safeJsonParse<ChecklistLineItem[]>(chk.items_json, []);
                  const flags = chk.latest_ai_review
                    ? safeJsonParse<AiFlag[]>(chk.latest_ai_review.flags_json, [])
                    : [];

                  return (
                    <Card key={chk.checklist_id}>
                      <div className="stack-md">
                        <div className="row-between">
                          <div className="stack-sm">
                            <div className="row-wrap">
                              <span className="mono text-xs text-muted">{chk.checklist_id}</span>
                              <StatusPill status={chk.approval_status} />
                              <StatusPill status={chk.ai_status} />
                              {chk.scheduled_date && (
                                <span className="badge badge-neutral">
                                  <Calendar size={12} /> {formatDateShort(chk.scheduled_date)}
                                </span>
                              )}
                            </div>
                            <h3>{chk.title}</h3>
                          </div>

                          <div className="row-wrap">
                            {!isViewer && chk.approval_status !== 'APPROVED' && (
                              <>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => openEditChecklist(chk)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setSchedModalChk(chk);
                                    setSchedDate(chk.scheduled_date || '');
                                  }}
                                >
                                  <Calendar size={14} /> Schedule
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  loading={aiRunningId === chk.checklist_id}
                                  onClick={() => handleRunAi(chk.checklist_id)}
                                >
                                  <Sparkles size={14} /> Run AI Check
                                </Button>
                              </>
                            )}
                            {isApprover && chk.approval_status !== 'APPROVED' && (
                              <Button
                                type="button"
                                variant="teal"
                                size="sm"
                                onClick={() => {
                                  setApproveModalChk(chk);
                                  setApproveDecision('APPROVED');
                                  setApproveRemarks('');
                                  setOverrideReason('');
                                }}
                              >
                                <CheckCircle2 size={14} /> Inspector Sign-Off
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="table-wrap">
                          <table className="table">
                            <thead>
                              <tr>
                                <th>Check Item</th>
                                <th>Specification</th>
                                <th>Observed</th>
                                <th>Result</th>
                                <th>Remarks</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((it, idx) => (
                                <tr key={idx}>
                                  <td>{it.item}</td>
                                  <td>{it.specification}</td>
                                  <td className="mono">{it.observed_value || '—'}</td>
                                  <td>
                                    <StatusPill status={it.result} />
                                  </td>
                                  <td>{it.remarks || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {chk.latest_ai_review && (
                          <div className="alert alert-warning">
                            <div className="stack-sm" style={{ width: '100%' }}>
                              <div className="row-between">
                                <strong>
                                  AI Advisory Review (Completeness Score: {chk.latest_ai_review.completeness_score}/100)
                                </strong>
                                <StatusPill status={chk.latest_ai_review.inspector_decision} />
                              </div>
                              <p className="text-sm">{chk.latest_ai_review.summary}</p>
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

                        {chk.inspector_remarks && (
                          <div className="text-xs text-muted">
                            <strong>Inspector Sign-Off Remarks:</strong> {chk.inspector_remarks}{' '}
                            {chk.approved_at ? `(${formatDateShort(chk.approved_at)})` : ''}
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CREATE PROJECT MODAL */}
        <Modal open={projModalOpen} onClose={() => setProjModalOpen(false)} title="Create Project / Fabrication Package">
          <form className="stack-md" onSubmit={handleCreateProject}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-code">Package Code *</label>
                <input
                  id="p-code"
                  className="input mono"
                  required
                  value={projCode}
                  onChange={(e) => setProjCode(e.target.value.toUpperCase())}
                  placeholder="PKG-PIP-01"
                />
              </div>
              <div className="field">
                <label htmlFor="p-disc">Discipline *</label>
                <select
                  id="p-disc"
                  className="select"
                  value={projDiscipline}
                  onChange={(e) => setProjDiscipline(e.target.value)}
                >
                  {QA_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field field-full">
                <label htmlFor="p-name">Project / Package Name *</label>
                <input
                  id="p-name"
                  className="input"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Process Header Piping Spools — Unit 4"
                />
              </div>
              <div className="field">
                <label htmlFor="p-client">Client Name</label>
                <input
                  id="p-client"
                  className="input"
                  value={projClient}
                  onChange={(e) => setProjClient(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="p-loc">Site / Shop Location</label>
                <input
                  id="p-loc"
                  className="input"
                  value={projLocation}
                  onChange={(e) => setProjLocation(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setProjModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingProj}>
                Create Project &amp; Drive Vault
              </Button>
            </div>
          </form>
        </Modal>

        {/* CREATE ITP MODAL */}
        <Modal open={itpModalOpen} onClose={() => setItpModalOpen(false)} title="Add ITP Inspection Stage">
          <form className="stack-md" onSubmit={handleCreateItp}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="itp-no">Step No *</label>
                <input
                  id="itp-no"
                  className="input mono"
                  required
                  value={stepNo}
                  onChange={(e) => setStepNo(e.target.value)}
                  placeholder="3.2"
                />
              </div>
              <div className="field">
                <label htmlFor="itp-type">Inspection Type *</label>
                <select
                  id="itp-type"
                  className="select"
                  value={inspectionType}
                  onChange={(e) => setInspectionType(e.target.value as InspectionType)}
                >
                  <option value="HOLD">HOLD (Mandatory Stop)</option>
                  <option value="WITNESS">WITNESS</option>
                  <option value="REVIEW">REVIEW</option>
                  <option value="SURVEILLANCE">SURVEILLANCE</option>
                </select>
              </div>
              <div className="field field-full">
                <label htmlFor="itp-act">Inspection Activity *</label>
                <input
                  id="itp-act"
                  className="input"
                  required
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="Radiographic Testing (RT) of Butt Welds"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="itp-std">Standard / Code Reference</label>
                <input
                  id="itp-std"
                  className="input"
                  value={standardRef}
                  onChange={(e) => setStandardRef(e.target.value)}
                  placeholder="ASME B31.3 Cl. 341.4"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="itp-acc">Acceptance Criteria *</label>
                <textarea
                  id="itp-acc"
                  className="textarea"
                  required
                  value={acceptanceCriteria}
                  onChange={(e) => setAcceptanceCriteria(e.target.value)}
                  placeholder="100% RT on Class 1500 joints; zero linear indications or cracks."
                />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setItpModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingItp}>
                Save ITP Stage
              </Button>
            </div>
          </form>
        </Modal>

        {/* CREATE/EDIT CHECKLIST MODAL */}
        <Modal
          open={chkModalOpen}
          onClose={() => setChkModalOpen(false)}
          title={editingChecklistId ? 'Edit Inspection Checklist' : 'New Inspection Checklist'}
        >
          <div className="stack-md">
            <div className="form-grid">
              <div className="field field-full">
                <label htmlFor="chk-title">Checklist Title *</label>
                <input
                  id="chk-title"
                  className="input"
                  value={chkTitle}
                  onChange={(e) => setChkTitle(e.target.value)}
                  placeholder="Fit-Up & Root Pass Inspection — Line 101"
                />
              </div>
              <div className="field">
                <label htmlFor="chk-itp">Linked ITP Stage</label>
                <select
                  id="chk-itp"
                  className="select"
                  value={chkItpId}
                  onChange={(e) => setChkItpId(e.target.value)}
                >
                  <option value="">None / General</option>
                  {itpSteps.map((s) => (
                    <option key={s.itp_step_id} value={s.itp_step_id}>
                      {s.step_no} — {s.activity} ({s.inspection_type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="chk-date">Inspection Date (Optional)</label>
                <input
                  id="chk-date"
                  type="date"
                  className="input"
                  value={chkScheduledDate}
                  onChange={(e) => setChkScheduledDate(e.target.value)}
                />
              </div>
            </div>

            <div className="stack-sm">
              <div className="row-between">
                <strong className="text-sm">Checklist Line Items</strong>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setChkItems((prev) => [
                      ...prev,
                      { item: '', specification: '', observed_value: '', result: 'PASS', remarks: '' }
                    ])
                  }
                >
                  <Plus size={14} /> Add Row
                </Button>
              </div>

              {chkItems.map((row, idx) => (
                <div
                  key={idx}
                  className="card card-compact"
                  style={{ background: 'var(--bg-canvas)' }}
                >
                  <div className="form-grid">
                    <div className="field">
                      <label>Check Point *</label>
                      <input
                        className="input"
                        value={row.item}
                        onChange={(e) => {
                          const next = [...chkItems];
                          next[idx].item = e.target.value;
                          setChkItems(next);
                        }}
                        placeholder="Root gap alignment"
                      />
                    </div>
                    <div className="field">
                      <label>Specification / Tolerance</label>
                      <input
                        className="input"
                        value={row.specification}
                        onChange={(e) => {
                          const next = [...chkItems];
                          next[idx].specification = e.target.value;
                          setChkItems(next);
                        }}
                        placeholder="2.0 mm ± 0.5 mm"
                      />
                    </div>
                    <div className="field">
                      <label>Observed Value</label>
                      <input
                        className="input mono"
                        value={row.observed_value}
                        onChange={(e) => {
                          const next = [...chkItems];
                          next[idx].observed_value = e.target.value;
                          setChkItems(next);
                        }}
                        placeholder="2.1 mm"
                      />
                    </div>
                    <div className="field">
                      <label>Result</label>
                      <div className="row-wrap">
                        <select
                          className="select"
                          style={{ flex: 1 }}
                          value={row.result}
                          onChange={(e) => {
                            const next = [...chkItems];
                            next[idx].result = e.target.value as ChecklistLineItem['result'];
                            setChkItems(next);
                          }}
                        >
                          <option value="PASS">PASS</option>
                          <option value="FAIL">FAIL</option>
                          <option value="NA">N/A</option>
                        </select>
                        {chkItems.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setChkItems((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove row"
                          >
                            <Trash2 size={15} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <Button type="button" variant="secondary" disabled={savingChk} onClick={() => handleSaveChecklist(false)}>
                Save Draft
              </Button>
              <Button type="button" variant="primary" loading={savingChk} onClick={() => handleSaveChecklist(true)}>
                Submit for Inspector Sign-Off
              </Button>
            </div>
          </div>
        </Modal>

        {/* CALENDAR SCHEDULE MODAL */}
        <Modal
          open={Boolean(schedModalChk)}
          onClose={() => setSchedModalChk(null)}
          title="Schedule Inspection (Google Calendar)"
        >
          <form className="stack-md" onSubmit={handleScheduleInspection}>
            <div className="field">
              <label htmlFor="sched-date">Target Inspection Date *</label>
              <input
                id="sched-date"
                type="date"
                className="input"
                required
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="sched-email">Inspector Email for Calendar Invite (Optional)</label>
              <input
                id="sched-email"
                type="email"
                className="input"
                value={schedInspectorEmail}
                onChange={(e) => setSchedInspectorEmail(e.target.value)}
                placeholder="tpi.inspector@agency.com"
              />
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setSchedModalChk(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={scheduling}>
                Schedule &amp; Send Invite
              </Button>
            </div>
          </form>
        </Modal>

        {/* INSPECTOR SIGN-OFF GATE MODAL */}
        <Modal
          open={Boolean(approveModalChk)}
          onClose={() => setApproveModalChk(null)}
          title="Inspector Approval Gate"
        >
          {approveModalChk && (
            <form className="stack-md" onSubmit={handleInspectorSignOff}>
              <AlertBanner tone="info">
                Certified human sign-off for <strong>{approveModalChk.title}</strong>. This decision is permanently
                audit logged.
              </AlertBanner>

              <div className="field">
                <label htmlFor="app-decision">Final Inspector Decision *</label>
                <select
                  id="app-decision"
                  className="select"
                  value={approveDecision}
                  onChange={(e) => setApproveDecision(e.target.value as 'APPROVED' | 'REJECTED')}
                >
                  <option value="APPROVED">APPROVE — Release Stage</option>
                  <option value="REJECTED">REJECT — Return for Correction</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="app-remarks">Inspector Engineering Remarks *</label>
                <textarea
                  id="app-remarks"
                  className="textarea"
                  required
                  value={approveRemarks}
                  onChange={(e) => setApproveRemarks(e.target.value)}
                  placeholder="Verified dimensional fit-up and root gap per WPS-04."
                />
              </div>

              {approveModalChk.ai_status === 'AI_FLAGGED' && approveDecision === 'APPROVED' && (
                <div className="field">
                  <label htmlFor="app-override">Mandatory AI Flag Override Justification *</label>
                  <textarea
                    id="app-override"
                    className="textarea"
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Explain why AI-flagged item is acceptable under project code..."
                  />
                </div>
              )}

              <div className="modal-footer">
                <Button type="button" variant="secondary" onClick={() => setApproveModalChk(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={approveDecision === 'APPROVED' ? 'teal' : 'danger'}
                  loading={approving}
                >
                  Confirm {approveDecision}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </WorkspaceLayout>
  );
};
