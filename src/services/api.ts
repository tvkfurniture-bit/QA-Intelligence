import { APP_CONFIG, isBackendConfigured } from '../config/constants';
import {
  AdminOverviewData,
  AiReview,
  ApiResponse,
  AuditLogEntry,
  AuthSession,
  BenchmarksData,
  CampaignChannel,
  CampaignRecord,
  Checklist,
  ChecklistLineItem,
  DocType,
  Expense,
  ExpenseCategory,
  InspectionType,
  Invoice,
  ItpStep,
  LeadRecord,
  LeadStatus,
  NcrPunchItem,
  NcrRecordType,
  NotificationItem,
  OrgStatus,
  Organisation,
  PlanOffering,
  Project,
  QaDocument,
  SeverityLevel,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
  WorkspaceOverviewData
} from '../types';

export class ApiClientError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'ApiClientError';
  }
}

const TOKEN_STORAGE_KEY = 'qaic_session_token';

export function getStoredToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction errors cleanly
  }
}

/**
 * Invokes the Google Apps Script Web App backend using text/plain to prevent CORS OPTIONS preflight.
 */
async function rpc<T>(action: string, payload: Record<string, unknown> = {}, explicitToken?: string): Promise<T> {
  if (!isBackendConfigured()) {
    throw new ApiClientError(
      'BACKEND_NOT_CONFIGURED',
      'Backend GAS Web App URL is not configured. Set VITE_GAS_API_URL in your .env file.'
    );
  }

  const token = explicitToken !== undefined ? explicitToken : getStoredToken();

  let response: Response;
  try {
    response = await fetch(APP_CONFIG.GAS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({ action, token, payload })
    });
  } catch (err) {
    throw new ApiClientError(
      'NETWORK_ERROR',
      err instanceof Error ? `Network error reaching backend: ${err.message}` : 'Network error reaching backend.'
    );
  }

  if (!response.ok) {
    throw new ApiClientError('HTTP_ERROR', `Backend returned HTTP ${response.status}.`);
  }

  let parsed: ApiResponse<T>;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError('PARSE_ERROR', 'Received invalid JSON response from backend.');
  }

  if (!parsed.ok) {
    const code = parsed.error?.code || 'SERVER_ERROR';
    const message = parsed.error?.message || 'Unknown server error.';
    throw new ApiClientError(code, message);
  }

  return parsed.data as T;
}

/**
 * Validates and converts a browser File object into base64 for DriveService.gs upload.
 */
export function fileToBase64(file: File): Promise<{ file_name: string; mime_type: string; base64_data: string }> {
  return new Promise((resolve, reject) => {
    if (!APP_CONFIG.ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
      reject(new ApiClientError('VALIDATION_ERROR', 'Unsupported file format. Upload PDF, PNG, or JPEG only.'));
      return;
    }
    if (file.size === 0) {
      reject(new ApiClientError('VALIDATION_ERROR', 'Selected file is empty.'));
      return;
    }
    if (file.size > APP_CONFIG.MAX_UPLOAD_BYTES) {
      reject(new ApiClientError('VALIDATION_ERROR', 'File exceeds 5 MB maximum upload limit.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve({
        file_name: file.name,
        mime_type: file.type.toLowerCase(),
        base64_data: result
      });
    };
    reader.onerror = () => {
      reject(new ApiClientError('FILE_READ_ERROR', 'Failed to read selected file from disk.'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Triggers a client-side download or preview blob from base64 data served by the RBAC backend.
 */
export function openBase64Download(fileName: string, mimeType: string, base64Data: string, openInTab = false): void {
  const binary = atob(base64Data);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);

  if (openInTab) {
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || 'qaic-document';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const api = {
  // ---------------- PUBLIC ----------------
  getPublicPlans: () => rpc<{ plans: PlanOffering[]; tax_pct: number }>('public.plans', {}, ''),

  submitLead: (payload: {
    org_name: string;
    contact_name: string;
    email: string;
    phone?: string;
    segment: string;
    package_count: number;
    message?: string;
    referral_code?: string;
    utm_source?: string;
    utm_campaign?: string;
  }) => rpc<{ lead_id: string; status: LeadStatus }>('leads.submit', payload, ''),

  // ---------------- AUTH ----------------
  login: (email: string, password: string) =>
    rpc<AuthSession>('auth.login', { email, password }, ''),

  registerWithInvite: (payload: {
    invite_token: string;
    email: string;
    name: string;
    password: string;
  }) => rpc<AuthSession>('auth.registerInvite', payload, ''),

  me: () => rpc<{ user: User; org: Organisation | null }>('auth.me'),

  logout: () => rpc<{ logged_out: boolean }>('auth.logout'),

  changePassword: (current_password: string, new_password: string) =>
    rpc<{ updated: boolean }>('auth.changePassword', { current_password, new_password }),

  // ---------------- NOTIFICATIONS ----------------
  listNotifications: () => rpc<{ notifications: NotificationItem[] }>('notifications.list'),

  markNotificationRead: (notif_id?: string) =>
    rpc<{ marked_count: number }>('notifications.markRead', { notif_id: notif_id || '' }),

  // ---------------- WORKSPACE & BENCHMARKS ----------------
  getWorkspaceOverview: () => rpc<WorkspaceOverviewData>('workspace.overview'),

  getWorkspaceBenchmarks: () => rpc<BenchmarksData>('workspace.benchmarks'),

  // ---------------- PROJECTS & ITP ----------------
  listProjects: () => rpc<{ projects: Project[] }>('projects.list'),

  createProject: (payload: {
    code: string;
    name: string;
    client_name?: string;
    discipline: string;
    location?: string;
  }) => rpc<{ project: Project }>('projects.create', payload),

  listItpSteps: (project_id: string) => rpc<{ steps: ItpStep[] }>('itp.list', { project_id }),

  createItpStep: (payload: {
    project_id: string;
    step_no: string;
    activity: string;
    standard_ref?: string;
    inspection_type: InspectionType;
    acceptance_criteria: string;
  }) => rpc<{ step: ItpStep }>('itp.create', payload),

  // ---------------- CHECKLISTS ----------------
  listChecklists: (project_id?: string) =>
    rpc<{ checklists: Checklist[] }>('checklists.list', { project_id: project_id || '' }),

  saveChecklist: (payload: {
    checklist_id?: string;
    project_id: string;
    itp_step_id?: string;
    title: string;
    items: ChecklistLineItem[];
    scheduled_date?: string;
    submit_for_approval: boolean;
  }) => rpc<{ checklist: Checklist }>('checklists.save', payload),

  scheduleChecklist: (payload: {
    checklist_id: string;
    scheduled_date: string;
    inspector_email?: string;
  }) =>
    rpc<{ checklist: Checklist; calendar: { created: boolean; calendar_event_id?: string; reason?: string } }>(
      'checklists.schedule',
      payload
    ),

  runChecklistAi: (checklist_id: string) =>
    rpc<{ checklist: Checklist; ai_review: AiReview }>('checklists.runAi', { checklist_id }),

  approveChecklist: (payload: {
    checklist_id: string;
    decision: 'APPROVED' | 'REJECTED';
    inspector_remarks: string;
    override_reason?: string;
  }) => rpc<{ checklist: Checklist }>('checklists.approve', payload),

  // ---------------- DOCUMENTS ----------------
  listDocuments: (project_id?: string) =>
    rpc<{ documents: QaDocument[] }>('documents.list', { project_id: project_id || '' }),

  uploadDocument: (payload: {
    project_id: string;
    itp_step_id?: string;
    doc_type: DocType;
    title: string;
    ref_number?: string;
    heat_batch_no?: string;
    standard_code?: string;
    extracted_notes?: string;
    file_name: string;
    mime_type: string;
    base64_data: string;
  }) => rpc<{ document: QaDocument }>('documents.upload', payload),

  runDocumentAi: (doc_id: string) =>
    rpc<{ document: QaDocument; ai_review: AiReview }>('documents.runAi', { doc_id }),

  approveDocument: (payload: {
    doc_id: string;
    decision: 'APPROVED' | 'REJECTED';
    override_reason?: string;
  }) => rpc<{ document: QaDocument }>('documents.approve', payload),

  downloadDocument: (doc_id: string) =>
    rpc<{ file_name: string; mime_type: string; size_bytes: number; base64: string }>('documents.download', { doc_id }),

  // ---------------- NCR & PUNCH LISTS ----------------
  listNcrPunch: (project_id?: string) =>
    rpc<{ items: NcrPunchItem[] }>('ncr.list', { project_id: project_id || '' }),

  createNcrPunch: (payload: {
    project_id: string;
    record_type: NcrRecordType;
    category: string;
    severity: SeverityLevel;
    description: string;
    assigned_to?: string;
    due_date: string;
  }) => rpc<{ item: NcrPunchItem }>('ncr.create', payload),

  submitNcrCapa: (payload: {
    item_id: string;
    root_cause: string;
    capa_plan: string;
    evidence_doc_id?: string;
  }) => rpc<{ item: NcrPunchItem }>('ncr.submitCapa', payload),

  runNcrAi: (item_id: string) =>
    rpc<{ ai_review: AiReview }>('ncr.runAi', { item_id }),

  closeNcrPunch: (item_id: string) =>
    rpc<{ item: NcrPunchItem }>('ncr.close', { item_id }),

  // ---------------- TEAM, BILLING & SUPPORT ----------------
  listTeam: () => rpc<{ users: User[] }>('team.list'),

  inviteTeamMember: (payload: { email: string; name: string; role: UserRole }) =>
    rpc<{ user: User; invite_token: string; email_sent: boolean }>('team.invite', payload),

  updateTeamMemberStatus: (user_id: string, status: 'ACTIVE' | 'DISABLED') =>
    rpc<{ user: User }>('team.updateStatus', { user_id, status }),

  getBillingSummary: () =>
    rpc<{ org: Organisation | null; current_plan: PlanOffering | null; invoices: Invoice[]; available_plans: PlanOffering[] }>(
      'billing.summary'
    ),

  submitPaymentProof: (payload: {
    invoice_id: string;
    payment_ref: string;
    file_name?: string;
    mime_type?: string;
    base64_data?: string;
  }) => rpc<{ invoice: Invoice }>('billing.submitProof', payload),

  listSupportTickets: () => rpc<{ tickets: SupportTicket[] }>('support.list'),

  createSupportTicket: (payload: { subject: string; priority: TicketPriority; description: string }) =>
    rpc<{ ticket: SupportTicket }>('support.create', payload),

  // ---------------- SUPER ADMIN ----------------
  adminOverview: () => rpc<AdminOverviewData>('admin.overview'),

  adminLeadsAndCampaigns: () =>
    rpc<{ leads: LeadRecord[]; campaigns: CampaignRecord[] }>('admin.leadsAndCampaigns'),

  adminSaveCampaign: (payload: {
    campaign_id?: string;
    name: string;
    channel: CampaignChannel;
    utm_campaign: string;
    target_segment?: string;
    budget_inr: number;
    status: 'PLANNED' | 'ACTIVE' | 'COMPLETED';
    notes?: string;
  }) => rpc<{ campaign: CampaignRecord }>('admin.saveCampaign', payload),

  adminUpdateLead: (payload: {
    lead_id: string;
    status: LeadStatus;
    next_followup_at?: string;
    followup_notes?: string;
  }) => rpc<{ lead: LeadRecord }>('admin.updateLead', payload),

  adminApprovePilot: (payload: {
    lead_id: string;
    plan_code: string;
    duration_days: number;
    discount_inr: number;
  }) =>
    rpc<{
      organisation: Organisation;
      admin_user: User;
      invite_token: string;
      invoice: Invoice;
      email_sent: boolean;
    }>('admin.approvePilot', payload),

  adminListOrgs: () => rpc<{ organisations: Organisation[] }>('admin.listOrgs'),

  adminUpdateOrgStatus: (payload: {
    org_id: string;
    status: OrgStatus;
    plan_code?: string;
    plan_end?: string;
  }) => rpc<{ organisation: Organisation }>('admin.updateOrgStatus', payload),

  adminSendOrgEmail: (payload: { org_id: string; subject: string; message: string }) =>
    rpc<{ sent: boolean; reason?: string }>('admin.sendOrgEmail', payload),

  adminBillingAndExpenses: () =>
    rpc<{
      invoices: Invoice[];
      expenses: Expense[];
      organisations: Organisation[];
      plans: PlanOffering[];
      tax_pct: number;
    }>('admin.billingAndExpenses'),

  adminCreateInvoice: (payload: {
    org_id: string;
    plan_code: string;
    period_start: string;
    period_end: string;
    subtotal_inr: number;
    discount_inr: number;
  }) => rpc<{ invoice: Invoice }>('admin.createInvoice', payload),

  adminVerifyInvoice: (invoice_id: string, status: 'PAID' | 'VOID') =>
    rpc<{ invoice: Invoice }>('admin.verifyInvoice', { invoice_id, status }),

  adminAddExpense: (payload: {
    category: ExpenseCategory;
    description: string;
    amount_inr: number;
    expense_date: string;
    related_org_id?: string;
  }) => rpc<{ expense: Expense }>('admin.addExpense', payload),

  adminSupportAndLogs: () =>
    rpc<{ tickets: SupportTicket[]; logs: AuditLogEntry[]; plans: PlanOffering[] }>('admin.supportAndLogs'),

  adminUpdateTicket: (payload: { ticket_id: string; status: TicketStatus; admin_notes?: string }) =>
    rpc<{ ticket: SupportTicket }>('admin.updateTicket', payload),

  adminSavePlan: (payload: {
    plan_code: string;
    name: string;
    tagline?: string;
    monthly_inr: number;
    max_projects: number;
    max_users: number;
    ai_checks_limit: number;
    active: boolean;
  }) => rpc<{ plan: PlanOffering }>('admin.savePlan', payload),

  adminRunMaintenance: (job: 'DAILY_DIGEST' | 'RENEWAL_CHECK' | 'WEEKLY_DIGEST' | 'BACKUP') =>
    rpc<{ job: string; result: Record<string, unknown> }>('admin.runMaintenance', { job })
};
