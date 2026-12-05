/**
 * QAIC — Quality Assurance Intelligence Cloud
 * Authoritative Frontend TypeScript Domain & API Contracts
 */

export type UserRole =
  | 'PUBLIC'
  | 'VIEWER'
  | 'ENGINEER'
  | 'INSPECTOR'
  | 'ORG_ADMIN'
  | 'SUPER_ADMIN';

export type OrgStatus = 'PILOT' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED';
export type UserStatus = 'ACTIVE' | 'INVITED' | 'DISABLED';
export type InspectionType = 'HOLD' | 'WITNESS' | 'REVIEW' | 'SURVEILLANCE';
export type AiStatus = 'NOT_RUN' | 'AI_CLEARED_FOR_INSPECTOR' | 'AI_FLAGGED' | 'AI_SKIPPED_MANUAL';
export type ApprovalStatus = 'DRAFT' | 'SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type DocType = 'MTC' | 'TEST_REPORT' | 'WELD_MAP' | 'DRAWING' | 'PHOTO';
export type NcrRecordType = 'NCR' | 'PUNCH';
export type SeverityLevel = 'CRITICAL' | 'MAJOR' | 'MINOR';
export type NcrStatus = 'OPEN' | 'ACTION_SUBMITTED' | 'VERIFIED_CLOSED';
export type InvoiceStatus = 'UNPAID' | 'PROOF_SUBMITTED' | 'PAID' | 'VOID';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PILOT_APPROVED' | 'REJECTED';
export type CampaignChannel = 'LINKEDIN' | 'WHATSAPP' | 'EMAIL' | 'REFERRAL' | 'ORGANIC';
export type ExpenseCategory = 'ONBOARDING' | 'SUPPORT' | 'MARKETING' | 'INFRA' | 'OTHER';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface User {
  user_id: string;
  org_id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  last_login: string;
  created_at: string;
}

export interface Organisation {
  org_id: string;
  name: string;
  segment: string;
  plan_code: string;
  status: OrgStatus;
  plan_start: string;
  plan_end: string;
  drive_folder_id: string;
  referral_code: string;
  referred_by: string;
  created_at: string;
  project_count?: number;
  user_count?: number;
}

export interface PlanOffering {
  plan_code: string;
  name: string;
  tagline: string;
  monthly_inr: number;
  max_projects: number;
  max_users: number;
  ai_checks_limit: number;
  eligibility: string;
  scope_json: string;
  features_json: string;
  active: boolean | string;
}

export interface Project {
  project_id: string;
  org_id: string;
  code: string;
  name: string;
  client_name: string;
  discipline: string;
  location: string;
  status: 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  readiness_pct: number;
  drive_folder_id: string;
  created_at: string;
}

export interface ItpStep {
  itp_step_id: string;
  org_id: string;
  project_id: string;
  step_no: string;
  activity: string;
  standard_ref: string;
  inspection_type: InspectionType;
  acceptance_criteria: string;
  created_at: string;
}

export interface ChecklistLineItem {
  item: string;
  specification: string;
  observed_value: string;
  result: 'PASS' | 'FAIL' | 'NA';
  remarks?: string;
}

export interface AiFlag {
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  field: string;
  issue: string;
  recommendation: string;
}

export interface AiReview {
  review_id: string;
  org_id: string;
  target_type: 'CHECKLIST' | 'DOCUMENT' | 'NCR';
  target_id: string;
  completeness_score: number;
  flags_json: string;
  summary: string;
  inspector_decision: 'PENDING' | 'CONFIRMED' | 'OVERRIDDEN';
  override_reason: string;
  created_at: string;
}

export interface Checklist {
  checklist_id: string;
  org_id: string;
  project_id: string;
  itp_step_id: string;
  title: string;
  items_json: string;
  submitted_by: string;
  inspector_id: string;
  ai_status: AiStatus;
  approval_status: ApprovalStatus;
  inspector_remarks: string;
  scheduled_date: string;
  calendar_event_id: string;
  approved_at: string;
  updated_at: string;
  latest_ai_review?: AiReview | null;
}

export interface QaDocument {
  doc_id: string;
  org_id: string;
  project_id: string;
  itp_step_id: string;
  doc_type: DocType;
  title: string;
  ref_number: string;
  heat_batch_no: string;
  standard_code: string;
  extracted_notes: string;
  drive_file_id: string;
  drive_url: string;
  ai_status: AiStatus;
  approval_status: ApprovalStatus;
  uploaded_by: string;
  approved_by: string;
  created_at: string;
  latest_ai_review?: AiReview | null;
}

export interface NcrPunchItem {
  item_id: string;
  org_id: string;
  project_id: string;
  record_type: NcrRecordType;
  category: string;
  severity: SeverityLevel;
  description: string;
  root_cause: string;
  capa_plan: string;
  evidence_doc_id: string;
  raised_by: string;
  assigned_to: string;
  due_date: string;
  status: NcrStatus;
  closed_by: string;
  last_reminded_at: string;
  created_at: string;
  closed_at: string;
}

export interface Invoice {
  invoice_id: string;
  org_id: string;
  plan_code: string;
  period_start: string;
  period_end: string;
  subtotal_inr: number;
  discount_inr: number;
  tax_pct: number;
  tax_inr: number;
  total_inr: number;
  status: InvoiceStatus;
  payment_ref: string;
  proof_drive_id: string;
  verified_by: string;
  created_at: string;
  paid_at: string;
}

export interface Expense {
  expense_id: string;
  category: ExpenseCategory;
  description: string;
  amount_inr: number;
  expense_date: string;
  related_org_id: string;
  recorded_by: string;
  created_at: string;
}

export interface NotificationItem {
  notif_id: string;
  org_id: string;
  user_id: string;
  category: string;
  title: string;
  message: string;
  link_route: string;
  is_read: boolean | string;
  created_at: string;
}

export interface SupportTicket {
  ticket_id: string;
  org_id: string;
  user_id: string;
  subject: string;
  priority: TicketPriority;
  description: string;
  status: TicketStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface LeadRecord {
  lead_id: string;
  org_name: string;
  contact_name: string;
  email: string;
  phone: string;
  segment: string;
  package_count: number;
  message: string;
  referral_code: string;
  utm_source: string;
  utm_campaign: string;
  status: LeadStatus;
  next_followup_at: string;
  followup_notes: string;
  created_at: string;
}

export interface CampaignRecord {
  campaign_id: string;
  name: string;
  channel: CampaignChannel;
  utm_campaign: string;
  target_segment: string;
  budget_inr: number;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED';
  notes: string;
  created_at: string;
}

export interface AuditLogEntry {
  log_id: string;
  log_type: 'AUDIT' | 'AUTOMATION' | 'ERROR';
  org_id: string;
  actor_user_id: string;
  action: string;
  details_json: string;
  status: 'SUCCESS' | 'FAILED';
  created_at: string;
}

export interface AuthSession {
  token: string;
  expires_at: string;
  user: User;
  org: Organisation | null;
}

export interface WorkspaceOverviewData {
  kpis: {
    projects_count: number;
    avg_readiness_pct: number;
    pending_approvals: number;
    open_ncr_punch: number;
    ai_flagged_pending: number;
    unread_notifications: number;
  };
  projects: Project[];
  recent_ncrs: NcrPunchItem[];
  pending_checklists: Checklist[];
  pending_documents: QaDocument[];
}

export interface BenchmarksData {
  project_benchmarks: Array<{
    project_id: string;
    code: string;
    name: string;
    discipline: string;
    readiness_pct: number;
    total_ncr_punch: number;
    closed_ncr_punch: number;
    closure_rate_pct: number;
  }>;
  defect_categories: Array<{ category: string; count: number }>;
  ai_reviews: AiReview[];
  anonymised_baseline: {
    platform_avg_readiness_pct: number;
    platform_ncr_closure_rate_pct: number;
    sample_projects_count: number;
  };
}

export interface AdminOverviewData {
  summary: {
    total_orgs: number;
    active_pilots: number;
    active_paid_orgs: number;
    new_leads: number;
    open_tickets: number;
    total_projects: number;
    total_ncr_punch: number;
    paid_revenue_inr: number;
    pending_revenue_inr: number;
    total_expenses_inr: number;
    net_margin_inr: number;
  };
  quotas: {
    drive: { used_mb: number; limit_mb: number; used_pct: number };
    mail: { remaining_daily_emails: number; error?: string };
  };
}

export interface BillingEstimate {
  plan_code: string;
  months: number;
  packages: number;
  monthly_inr: number;
  subtotal_inr: number;
  discount_inr: number;
  tax_pct: number;
  tax_inr: number;
  total_inr: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  data: T | null;
  error: ApiErrorPayload | null;
}
