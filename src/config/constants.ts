import { DocType, ExpenseCategory, PlanOffering, SeverityLevel, UserRole } from '../types';

export const APP_CONFIG = {
  GAS_API_URL: (import.meta.env.VITE_GAS_API_URL as string) || '',
  APP_NAME: (import.meta.env.VITE_APP_NAME as string) || 'Quality Assurance Intelligence Cloud',
  APP_SHORT_NAME: (import.meta.env.VITE_APP_SHORT_NAME as string) || 'QAIC',
  SUPPORT_EMAIL: (import.meta.env.VITE_SUPPORT_EMAIL as string) || 'support@example-qaic.com',
  SOCIAL_LINKS: {
    linkedin: (import.meta.env.VITE_SOCIAL_LINKEDIN as string) || 'https://www.linkedin.com/',
    x: (import.meta.env.VITE_SOCIAL_X as string) || 'https://x.com/',
    youtube: (import.meta.env.VITE_SOCIAL_YOUTUBE as string) || 'https://www.youtube.com/'
  },
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024, // 5 MB strict match with DriveService.gs
  ALLOWED_MIME_TYPES: ['application/pdf', 'image/png', 'image/jpeg'],
  DEFAULT_TAX_PCT: 18
};

export function isBackendConfigured(): boolean {
  return (
    Boolean(APP_CONFIG.GAS_API_URL) &&
    APP_CONFIG.GAS_API_URL.indexOf('REPLACE_WITH_YOUR_DEPLOYMENT_ID') === -1
  );
}

export const CUSTOMER_SEGMENTS = [
  'EPC Subcontractor',
  'Fabrication Shop',
  'Construction Firm',
  'Inspection Agency (TPI)'
] as const;

export const QA_DISCIPLINES = [
  'Piping & Mechanical',
  'Structural Steel Fabrication',
  'Pressure Vessels & Skids',
  'Civil & Concrete Works',
  'Electrical & Instrumentation',
  'Coating & NDT'
] as const;

export const DOC_TYPES: Array<{ value: DocType; label: string }> = [
  { value: 'MTC', label: 'Material Test Certificate (MTC)' },
  { value: 'TEST_REPORT', label: 'NDT / Lab Test Report' },
  { value: 'WELD_MAP', label: 'Weld Map / Joint Log' },
  { value: 'DRAWING', label: 'As-Built / Isometric Drawing' },
  { value: 'PHOTO', label: 'Inspection Photo Evidence' }
];

export const NCR_CATEGORIES = [
  'Welding & NDT',
  'Material Certification (MTC)',
  'Dimensional Tolerance',
  'Surface Prep & Coating',
  'Civil / Concrete Pour',
  'Electrical Continuity / Testing',
  'Documentation Gap'
] as const;

export const SEVERITY_LEVELS: SeverityLevel[] = ['CRITICAL', 'MAJOR', 'MINOR'];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'ONBOARDING',
  'SUPPORT',
  'MARKETING',
  'INFRA',
  'OTHER'
];

export const ORG_INVITABLE_ROLES: Array<{ value: UserRole; label: string }> = [
  { value: 'ENGINEER', label: 'Site / QA Engineer (Create & Submit)' },
  { value: 'INSPECTOR', label: 'QA/QC Inspector (Approve & Close NCR)' },
  { value: 'VIEWER', label: 'Client / Reviewer (Read-Only)' },
  { value: 'ORG_ADMIN', label: 'Organisation Admin' }
];

/**
 * Reference catalog matching backend DEFAULT_PLANS_SEED.
 * Displayed only when backend GAS_API_URL has not yet been connected.
 */
export const REFERENCE_PLANS_CATALOG: PlanOffering[] = [
  {
    plan_code: 'PILOT_SINGLE',
    name: 'Paid Pilot — Single Package',
    tagline: 'Replace spreadsheets on 1 active project or fabrication package in 30 days.',
    monthly_inr: 25000,
    max_projects: 1,
    max_users: 8,
    ai_checks_limit: 120,
    eligibility: 'EPC subcontractors & fabrication shops validating digital QA on one live package.',
    scope_json: JSON.stringify([
      '1 Active Project / Fabrication Package',
      'Full ITP & Digital Checklist Workflow',
      'MTC & Test Report Drive Vault (up to 5 MB/file)',
      'AI Completeness Pre-Screen (Inspector Retains Approval)',
      'NCR & Punch List CAPA Tracker'
    ]),
    features_json: JSON.stringify([
      'Up to 8 Team Users (Engineers, Inspectors, Viewer)',
      '120 AI Pre-Check Runs / month',
      'Google Calendar Hold/Witness Scheduling',
      'Guided Pilot Onboarding & Weekly Readiness Digest'
    ]),
    active: true
  },
  {
    plan_code: 'STANDARD_PROJECT',
    name: 'Standard Project & Shop Cloud',
    tagline: 'Connected QA governance across multiple packages, teams, and client dossiers.',
    monthly_inr: 65000,
    max_projects: 5,
    max_users: 25,
    ai_checks_limit: 450,
    eligibility: 'Growing EPC contractors, mid-size fabrication yards & multi-package construction sites.',
    scope_json: JSON.stringify([
      'Up to 5 Concurrent Projects / Packages',
      'Cross-Package Defect Intelligence & Benchmarking',
      'ITP Hold/Witness Point Calendar Integration',
      'MTC Heat/Batch Traceability & AI Consistency Scans',
      'Client Read-Only Dossier Reviewer Access'
    ]),
    features_json: JSON.stringify([
      'Up to 25 Team Users',
      '450 AI Pre-Check Runs / month',
      'Automated Daily NCR Overdue Digests',
      'Priority Support Ticket SLA'
    ]),
    active: true
  },
  {
    plan_code: 'ENTERPRISE_AGENCY',
    name: 'Enterprise & TPI Agency Suite',
    tagline: 'Organisation-wide quality intelligence, defect benchmarking & multi-client governance.',
    monthly_inr: 135000,
    max_projects: 25,
    max_users: 100,
    ai_checks_limit: 1200,
    eligibility: 'Large EPC firms, multi-plant fabricators & Third-Party Inspection (TPI) agencies.',
    scope_json: JSON.stringify([
      'Up to 25 Concurrent Projects / Vendor Packages',
      'Project-to-Project Defect Benchmarking Engine',
      'Multi-Inspector Sign-Off & Override Audit Trails',
      'Partner Referral Attribution & Custom Onboarding',
      'Dedicated Weekly Automated Database Backups'
    ]),
    features_json: JSON.stringify([
      'Up to 100 Users across Engineers, Inspectors & Clients',
      '1,200 AI Pre-Check Runs / month',
      'Full Audit & Compliance Export Readiness',
      'Dedicated Onboarding & Account Governance'
    ]),
    active: true
  }
];
