import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Plus,
  Sparkles,
  UploadCloud
} from 'lucide-react';
import { DOC_TYPES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api, fileToBase64, openBase64Download } from '../services/api';
import {
  AiFlag,
  BenchmarksData,
  DocType,
  ItpStep,
  Project,
  QaDocument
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

export const DocumentsIntelligencePage: React.FC<{ initialTab?: 'documents' | 'intelligence' }> = ({
  initialTab = 'documents'
}) => {
  const { isApprover, isViewer } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'documents' | 'intelligence'>(initialTab);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [itpSteps, setItpSteps] = useState<ItpStep[]>([]);
  const [documents, setDocuments] = useState<QaDocument[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarksData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [docType, setDocType] = useState<DocType>('MTC');
  const [title, setTitle] = useState('');
  const [itpStepId, setItpStepId] = useState('');
  const [refNumber, setRefNumber] = useState('');
  const [heatBatchNo, setHeatBatchNo] = useState('');
  const [standardCode, setStandardCode] = useState('');
  const [extractedNotes, setExtractedNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Action states
  const [aiRunningDocId, setAiRunningDocId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [approveDoc, setApproveDoc] = useState<QaDocument | null>(null);
  const [approveDecision, setApproveDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [overrideReason, setOverrideReason] = useState('');
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [pRes, dRes, bRes] = await Promise.all([
        api.listProjects(),
        api.listDocuments(),
        api.getWorkspaceBenchmarks()
      ]);
      setProjects(pRes.projects);
      setDocuments(dRes.documents);
      setBenchmarks(bRes);
      if (pRes.projects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(pRes.projects[0].project_id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load documents & benchmarks.');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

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

  const filteredDocs = selectedProjectId
    ? documents.filter((d) => d.project_id === selectedProjectId)
    : documents;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      showToast('Create or select a project first.', 'error');
      return;
    }
    if (!selectedFile) {
      showToast('Select a PDF, PNG, or JPEG file (max 5 MB).', 'error');
      return;
    }

    setUploading(true);
    try {
      const encoded = await fileToBase64(selectedFile);
      await api.uploadDocument({
        project_id: selectedProjectId,
        itp_step_id: itpStepId || undefined,
        doc_type: docType,
        title: title.trim(),
        ref_number: refNumber.trim() || undefined,
        heat_batch_no: heatBatchNo.trim() || undefined,
        standard_code: standardCode.trim() || undefined,
        extracted_notes: extractedNotes.trim() || undefined,
        file_name: encoded.file_name,
        mime_type: encoded.mime_type,
        base64_data: encoded.base64_data
      });
      setUploadOpen(false);
      setTitle('');
      setRefNumber('');
      setHeatBatchNo('');
      setStandardCode('');
      setExtractedNotes('');
      setSelectedFile(null);
      await loadAll();
      showToast('Document securely stored in isolated Drive vault.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRunAi = async (docId: string) => {
    setAiRunningDocId(docId);
    try {
      const res = await api.runDocumentAi(docId);
      setDocuments((prev) =>
        prev.map((d) => (d.doc_id === docId ? { ...res.document, latest_ai_review: res.ai_review } : d))
      );
      showToast(`AI consistency scan finished: ${res.document.ai_status}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI scan failed.', 'error');
    } finally {
      setAiRunningDocId('');
    }
  };

  const handleDownload = async (docId: string, openInTab: boolean) => {
    setDownloadingId(docId);
    try {
      const res = await api.downloadDocument(docId);
      openBase64Download(res.file_name, res.mime_type, res.base64, openInTab);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to retrieve file.', 'error');
    } finally {
      setDownloadingId('');
    }
  };

  const handleApproveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveDoc) return;
    setApproving(true);
    try {
      await api.approveDocument({
        doc_id: approveDoc.doc_id,
        decision: approveDecision,
        override_reason: overrideReason.trim() || undefined
      });
      setApproveDoc(null);
      setOverrideReason('');
      await loadAll();
      showToast(`Document marked as ${approveDecision}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    } finally {
      setApproving(false);
    }
  };

  const maxCatCount = benchmarks?.defect_categories.reduce((m, c) => Math.max(m, c.count), 1) || 1;

  return (
    <WorkspaceLayout
      mode="org"
      title={activeTab === 'documents' ? 'Test Reports, MTCs & Evidence Vault' : 'AI QA Intelligence & Benchmarking'}
    >
      <div className="stack-lg">
        <div className="row-between">
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
              onClick={() => setActiveTab('documents')}
            >
              Documents &amp; MTCs ({filteredDocs.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'intelligence' ? 'active' : ''}`}
              onClick={() => setActiveTab('intelligence')}
            >
              AI Copilot &amp; Benchmarks
            </button>
          </div>

          <div className="row-wrap">
            {activeTab === 'documents' && projects.length > 0 && (
              <select
                aria-label="Filter documents by project"
                className="select"
                style={{ width: 'auto', minWidth: 210 }}
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            )}
            {activeTab === 'documents' && !isViewer && projects.length > 0 && (
              <Button type="button" variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
                <Plus size={15} /> Upload Report / MTC
              </Button>
            )}
          </div>
        </div>

        {errorMsg && <AlertBanner tone="danger">{errorMsg}</AlertBanner>}

        {loading ? (
          <LoadingState message="Loading documents and quality benchmarks..." />
        ) : activeTab === 'documents' ? (
          filteredDocs.length === 0 ? (
            <EmptyState
              icon={<FileText size={32} />}
              title="No Documents Uploaded Yet"
              description="Upload Material Test Certificates (MTCs), NDT reports, weld maps, or inspection photos (PDF/PNG/JPEG, max 5 MB)."
              action={
                !isViewer && projects.length > 0 ? (
                  <Button type="button" onClick={() => setUploadOpen(true)}>
                    <UploadCloud size={16} /> Upload First Document
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="stack-md">
              {filteredDocs.map((doc) => {
                const flags = doc.latest_ai_review
                  ? safeJsonParse<AiFlag[]>(doc.latest_ai_review.flags_json, [])
                  : [];

                return (
                  <Card key={doc.doc_id}>
                    <div className="stack-md">
                      <div className="row-between">
                        <div className="stack-sm">
                          <div className="row-wrap">
                            <span className="mono text-xs text-muted">{doc.doc_id}</span>
                            <StatusPill status={doc.doc_type} tone="info" />
                            <StatusPill status={doc.approval_status} />
                            <StatusPill status={doc.ai_status} />
                          </div>
                          <h3>{doc.title}</h3>
                          <div className="text-xs text-muted mono">
                            Ref: {doc.ref_number || '—'} · Heat/Batch: {doc.heat_batch_no || '—'} · Std:{' '}
                            {doc.standard_code || '—'} · Added: {formatDateShort(doc.created_at)}
                          </div>
                        </div>

                        <div className="row-wrap">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            loading={downloadingId === doc.doc_id}
                            onClick={() => handleDownload(doc.doc_id, true)}
                          >
                            <Eye size={14} /> Preview
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            loading={downloadingId === doc.doc_id}
                            onClick={() => handleDownload(doc.doc_id, false)}
                          >
                            <Download size={14} /> Download
                          </Button>
                          {!isViewer && doc.approval_status !== 'APPROVED' && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              loading={aiRunningDocId === doc.doc_id}
                              onClick={() => handleRunAi(doc.doc_id)}
                            >
                              <Sparkles size={14} /> AI Scan
                            </Button>
                          )}
                          {isApprover && doc.approval_status !== 'APPROVED' && (
                            <Button
                              type="button"
                              variant="teal"
                              size="sm"
                              onClick={() => {
                                setApproveDoc(doc);
                                setApproveDecision('APPROVED');
                                setOverrideReason('');
                              }}
                            >
                              <CheckCircle2 size={14} /> Sign-Off
                            </Button>
                          )}
                        </div>
                      </div>

                      {doc.extracted_notes && (
                        <p className="text-sm text-muted" style={{ background: 'var(--bg-canvas)', padding: 10, borderRadius: 6 }}>
                          {doc.extracted_notes}
                        </p>
                      )}

                      {doc.latest_ai_review && (
                        <div className="alert alert-warning">
                          <div className="stack-sm" style={{ width: '100%' }}>
                            <div className="row-between">
                              <strong>
                                AI Consistency Report (Score: {doc.latest_ai_review.completeness_score}/100)
                              </strong>
                              <StatusPill status={doc.latest_ai_review.inspector_decision} />
                            </div>
                            <p className="text-sm">{doc.latest_ai_review.summary}</p>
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
          )
        ) : (
          /* INTELLIGENCE & BENCHMARKING TAB */
          benchmarks && (
            <div className="stack-lg">
              <div className="grid-3">
                <div className="kpi-card">
                  <span className="kpi-label">Platform Baseline Readiness</span>
                  <span className="kpi-value">{benchmarks.anonymised_baseline.platform_avg_readiness_pct}%</span>
                  <span className="kpi-sub">
                    Anonymised across {benchmarks.anonymised_baseline.sample_projects_count} tracked projects
                  </span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Platform NCR Closure Rate</span>
                  <span className="kpi-value">{benchmarks.anonymised_baseline.platform_ncr_closure_rate_pct}%</span>
                  <span className="kpi-sub">Verified closed vs. total logged items</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Org AI Pre-Checks Logged</span>
                  <span className="kpi-value">{benchmarks.ai_reviews.length}</span>
                  <span className="kpi-sub">Recent advisory checks &amp; inspector overrides</span>
                </div>
              </div>

              <div className="grid-2">
                <Card>
                  <div className="card-header">
                    <h3>Project-to-Project Quality Benchmarking</h3>
                    <BarChart3 size={18} color="var(--primary)" />
                  </div>
                  {benchmarks.project_benchmarks.length === 0 ? (
                    <EmptyState
                      title="No Project Benchmarks Yet"
                      description="Add projects and execute checklists/NCRs to benchmark performance across packages."
                    />
                  ) : (
                    <div className="table-wrap">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Package</th>
                            <th>Readiness</th>
                            <th>NCR Closure</th>
                          </tr>
                        </thead>
                        <tbody>
                          {benchmarks.project_benchmarks.map((pb) => (
                            <tr key={pb.project_id}>
                              <td className="mono">{pb.code}</td>
                              <td>{pb.name}</td>
                              <td style={{ minWidth: 130 }}>
                                <ProgressBar value={pb.readiness_pct} />
                              </td>
                              <td className="mono">
                                {pb.closed_ncr_punch}/{pb.total_ncr_punch} ({pb.closure_rate_pct}%)
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>

                <Card>
                  <div className="card-header">
                    <h3>Recurring Defect Categories</h3>
                  </div>
                  {benchmarks.defect_categories.length === 0 ? (
                    <EmptyState
                      title="No Defect Trends Recorded"
                      description="Defect category intelligence builds automatically as NCRs and punch items are logged."
                    />
                  ) : (
                    <div className="stack-sm">
                      {benchmarks.defect_categories.map((cat) => (
                        <div key={cat.category} className="stack-sm" style={{ gap: 4 }}>
                          <div className="row-between text-sm">
                            <span>{cat.category}</span>
                            <strong className="mono">{cat.count}</strong>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${Math.round((cat.count / maxCatCount) * 100)}%`,
                                background: 'var(--primary)'
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              <Card>
                <div className="card-header">
                  <h3>AI Pre-Screen &amp; Inspector Override Log</h3>
                </div>
                {benchmarks.ai_reviews.length === 0 ? (
                  <EmptyState
                    title="No AI Reviews Executed"
                    description="Run AI checks on checklists, MTCs, or NCRs to view completeness scoring and inspector decisions."
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Target ID</th>
                          <th>Score</th>
                          <th>Inspector Decision</th>
                          <th>Override Reason</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {benchmarks.ai_reviews.map((rev) => (
                          <tr key={rev.review_id}>
                            <td>
                              <StatusPill status={rev.target_type} tone="info" />
                            </td>
                            <td className="mono">{rev.target_id}</td>
                            <td className="mono">{rev.completeness_score}/100</td>
                            <td>
                              <StatusPill status={rev.inspector_decision} />
                            </td>
                            <td>{rev.override_reason || '—'}</td>
                            <td className="text-xs">{formatDateShort(rev.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          )
        )}

        {/* UPLOAD MODAL */}
        <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Test Report / Material Certificate">
          <form className="stack-md" onSubmit={handleUpload}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="doc-type">Document Type *</label>
                <select
                  id="doc-type"
                  className="select"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocType)}
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt.value} value={dt.value}>
                      {dt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="doc-itp">Linked ITP Stage</label>
                <select
                  id="doc-itp"
                  className="select"
                  value={itpStepId}
                  onChange={(e) => setItpStepId(e.target.value)}
                >
                  <option value="">General Package Evidence</option>
                  {itpSteps.map((s) => (
                    <option key={s.itp_step_id} value={s.itp_step_id}>
                      {s.step_no} — {s.activity}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field field-full">
                <label htmlFor="doc-title">Document Title *</label>
                <input
                  id="doc-title"
                  className="input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="SA-106 Gr.B Seamless Pipe MTC — Batch 44B"
                />
              </div>
              <div className="field">
                <label htmlFor="doc-ref">Certificate / Report No</label>
                <input
                  id="doc-ref"
                  className="input mono"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="MTC-2025-881"
                />
              </div>
              <div className="field">
                <label htmlFor="doc-heat">Heat / Batch / Weld ID</label>
                <input
                  id="doc-heat"
                  className="input mono"
                  value={heatBatchNo}
                  onChange={(e) => setHeatBatchNo(e.target.value)}
                  placeholder="HT-90421"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="doc-std">Applicable Standard / Code</label>
                <input
                  id="doc-std"
                  className="input"
                  value={standardCode}
                  onChange={(e) => setStandardCode(e.target.value)}
                  placeholder="ASTM A106 / EN 10204 3.1"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="doc-notes">Key Values / Engineer Notes (Helps AI Pre-Check)</label>
                <textarea
                  id="doc-notes"
                  className="textarea"
                  value={extractedNotes}
                  onChange={(e) => setExtractedNotes(e.target.value)}
                  placeholder="Paste chemical/mechanical values, calibration expiry dates, or NDE lab notes..."
                />
              </div>
              <div className="field field-full">
                <label htmlFor="doc-file">File (PDF, PNG, JPEG — Max 5 MB) *</label>
                <input
                  id="doc-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <Button type="button" variant="secondary" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={uploading}>
                <UploadCloud size={16} /> Upload to Vault
              </Button>
            </div>
          </form>
        </Modal>

        {/* DOCUMENT INSPECTOR SIGN-OFF MODAL */}
        <Modal
          open={Boolean(approveDoc)}
          onClose={() => setApproveDoc(null)}
          title="Inspector Document Certification"
        >
          {approveDoc && (
            <form className="stack-md" onSubmit={handleApproveDoc}>
              <AlertBanner tone="info">
                Reviewing <strong>{approveDoc.title}</strong> ({approveDoc.doc_type}). Inspectors retain full final
                approval authority.
              </AlertBanner>
              <div className="field">
                <label htmlFor="doc-dec">Decision *</label>
                <select
                  id="doc-dec"
                  className="select"
                  value={approveDecision}
                  onChange={(e) => setApproveDecision(e.target.value as 'APPROVED' | 'REJECTED')}
                >
                  <option value="APPROVED">APPROVE — Accept into Quality Dossier</option>
                  <option value="REJECTED">REJECT — Return for Resubmission</option>
                </select>
              </div>
              {approveDoc.ai_status === 'AI_FLAGGED' && approveDecision === 'APPROVED' && (
                <div className="field">
                  <label htmlFor="doc-ovr">Mandatory AI Flag Override Reason *</label>
                  <textarea
                    id="doc-ovr"
                    className="textarea"
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Document verified manually against original EN 10204 3.1 mill certificate."
                  />
                </div>
              )}
              <div className="modal-footer">
                <Button type="button" variant="secondary" onClick={() => setApproveDoc(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant={approveDecision === 'APPROVED' ? 'teal' : 'danger'} loading={approving}>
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
