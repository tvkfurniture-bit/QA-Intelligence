import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Info,
  Mail,
  MessageCircle,
  Share2,
  ShieldCheck,
  X
} from 'lucide-react';

// ============================================================================
// BUTTON
// ============================================================================

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'teal' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...rest
}) => {
  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  return (
    <button
      className={`btn btn-${variant} ${sizeClass} ${className}`.trim()}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} />}
      {children}
    </button>
  );
};

// ============================================================================
// CARD & PROGRESS
// ============================================================================

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
}> = ({ children, className = '', compact = false }) => (
  <div className={`card ${compact ? 'card-compact' : ''} ${className}`.trim()}>{children}</div>
);

export const ProgressBar: React.FC<{ value: number; label?: string }> = ({ value, label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div className="stack-sm" style={{ gap: 5 }}>
      {label !== undefined && (
        <div className="row-between text-xs">
          <span className="text-muted">{label}</span>
          <strong className="mono">{clamped}%</strong>
        </div>
      )}
      <div className="progress-track" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="progress-fill"
          style={{
            width: `${clamped}%`,
            background: clamped >= 80 ? 'var(--teal)' : clamped >= 40 ? 'var(--primary)' : 'var(--amber)'
          }}
        />
      </div>
    </div>
  );
};

// ============================================================================
// STATUS BADGES
// ============================================================================

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export function getStatusTone(status: string): BadgeTone {
  const s = String(status || '').toUpperCase();
  if (
    ['APPROVED', 'VERIFIED_CLOSED', 'PAID', 'ACTIVE', 'RESOLVED', 'AI_CLEARED_FOR_INSPECTOR', 'CONFIRMED', 'COMPLETED', 'PASS'].includes(
      s
    )
  ) {
    return 'success';
  }
  if (['AI_FLAGGED', 'PROOF_SUBMITTED', 'ACTION_SUBMITTED', 'PILOT', 'IN_PROGRESS', 'MAJOR', 'WITNESS', 'PAST_DUE', 'MEDIUM'].includes(s)) {
    return 'warning';
  }
  if (['REJECTED', 'CRITICAL', 'OPEN', 'SUSPENDED', 'VOID', 'FAILED', 'HIGH', 'FAIL', 'HOLD'].includes(s)) {
    return 'danger';
  }
  if (['SUBMITTED', 'PENDING', 'QUALIFIED', 'PILOT_APPROVED', 'NEW', 'REVIEW', 'INFO'].includes(s)) {
    return 'info';
  }
  return 'neutral';
}

export const StatusPill: React.FC<{ status: string; tone?: BadgeTone }> = ({ status, tone }) => {
  const resolved = tone || getStatusTone(status);
  return <span className={`badge badge-${resolved}`}>{String(status || '—').replace(/_/g, ' ')}</span>;
};

// ============================================================================
// ALERTS, LOADING & EMPTY STATES
// ============================================================================

export const AlertBanner: React.FC<{
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  children: React.ReactNode;
}> = ({ tone = 'info', title, children }) => {
  const Icon = tone === 'danger' || tone === 'warning' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: 700, marginBottom: 2 }}>{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading workspace data...' }) => (
  <div className="loading-box" role="status" aria-live="polite">
    <div className="spinner" />
    <span>{message}</span>
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="empty-state">
    <div style={{ color: 'var(--ink-soft)' }}>{icon || <ShieldCheck size={32} />}</div>
    <h4>{title}</h4>
    <p className="text-muted text-sm" style={{ maxWidth: 440 }}>
      {description}
    </p>
    {action && <div style={{ marginTop: 6 }}>{action}</div>}
  </div>
);

// ============================================================================
// MODAL & CONFIRM DIALOG
// ============================================================================

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'teal' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onCancel
}) => (
  <Modal open={open} onClose={onCancel} title={title}>
    <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
      {message}
    </p>
    <div className="modal-footer">
      <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
        Cancel
      </Button>
      <Button type="button" variant={confirmVariant} loading={loading} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

// ============================================================================
// TOAST NOTIFICATION STACK
// ============================================================================

interface ToastMessage {
  id: string;
  message: string;
  tone: 'default' | 'success' | 'error';
}

interface ToastContextValue {
  showToast: (message: string, tone?: 'default' | 'success' | 'error') => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'success' | 'error' = 'default') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone === 'error' ? 'toast-error' : t.tone === 'success' ? 'toast-success' : ''}`}>
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 2 }}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider.');
  return ctx;
}

// ============================================================================
// SOCIAL & WHATSAPP SHARE BUTTONS
// ============================================================================

export const ShareButtons: React.FC<{ shareUrl: string; title: string }> = ({ shareUrl, title }) => {
  const { showToast } = useToast();
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${title} — ${shareUrl}`);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Share link copied to clipboard.', 'success');
    } catch {
      showToast('Copy failed. Please copy the URL from your browser bar.', 'error');
    }
  };

  return (
    <div className="row-wrap">
      <a
        className="btn btn-secondary btn-sm"
        href={`https://wa.me/?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle size={15} /> WhatsApp
      </a>
      <a
        className="btn btn-secondary btn-sm"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Share2 size={15} /> LinkedIn
      </a>
      <a
        className="btn btn-secondary btn-sm"
        href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodedText}`}
      >
        <Mail size={15} /> Email
      </a>
      <Button type="button" variant="ghost" size="sm" onClick={copyLink}>
        <Copy size={14} /> Copy Link
      </Button>
    </div>
  );
};

// ============================================================================
// VECTOR QA WORKFLOW ILLUSTRATION (ZERO EXTERNAL IMAGE DEPENDENCIES)
// ============================================================================

export const HeroQaDiagramSvg: React.FC = () => (
  <svg
    viewBox="0 0 540 340"
    width="100%"
    role="img"
    aria-label="Connected QAIC workflow showing ITP, Checklists, MTCs, AI Pre-Screen, and Inspector Sign-Off"
    style={{ maxWidth: 540, height: 'auto', display: 'block' }}
  >
    <rect x="8" y="8" width="524" height="324" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
    <rect x="24" y="24" width="492" height="44" rx="10" fill="#0F172A" />
    <circle cx="46" cy="46" r="6" fill="#38BDF8" />
    <text x="62" y="51" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">
      QAIC CONNECTED QUALITY GRAPH — INSPECTOR GOVERNED
    </text>

    {/* Left Column: Inputs */}
    <rect x="28" y="88" width="146" height="58" rx="10" fill="#EFF6FF" stroke="#BFDBFE" />
    <text x="42" y="112" fill="#1E3A8A" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
      1. ITP &amp; Checklists
    </text>
    <text x="42" y="131" fill="#475569" fontSize="11" fontFamily="Inter, sans-serif">
      Hold / Witness Points
    </text>

    <rect x="28" y="164" width="146" height="58" rx="10" fill="#EFF6FF" stroke="#BFDBFE" />
    <text x="42" y="188" fill="#1E3A8A" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
      2. MTCs &amp; Reports
    </text>
    <text x="42" y="207" fill="#475569" fontSize="11" fontFamily="Inter, sans-serif">
      Heat / Batch Traceability
    </text>

    <rect x="28" y="240" width="146" height="58" rx="10" fill="#FEF2F2" stroke="#FECACA" />
    <text x="42" y="264" fill="#991B1B" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">
      3. NCR &amp; Punch List
    </text>
    <text x="42" y="283" fill="#7F1D1D" fontSize="11" fontFamily="Inter, sans-serif">
      CAPA Evidence Tracking
    </text>

    {/* Arrows to Center AI */}
    <path d="M174 117 L212 175" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />
    <path d="M174 193 L212 193" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />
    <path d="M174 269 L212 211" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />

    {/* Center: AI Advisory Pre-Screen */}
    <rect x="212" y="128" width="132" height="130" rx="12" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
    <text x="278" y="156" textAnchor="middle" fill="#92400E" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
      AI PRE-SCREEN
    </text>
    <text x="278" y="176" textAnchor="middle" fill="#78350F" fontSize="11" fontFamily="Inter, sans-serif">
      Completeness Check
    </text>
    <text x="278" y="194" textAnchor="middle" fill="#78350F" fontSize="11" fontFamily="Inter, sans-serif">
      Flags Inconsistencies
    </text>
    <rect x="228" y="212" width="100" height="28" rx="6" fill="#FEF3C7" stroke="#F59E0B" />
    <text x="278" y="230" textAnchor="middle" fill="#92400E" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
      ADVISORY ONLY
    </text>

    {/* Arrow to Inspector Authority */}
    <path d="M344 193 L378 193" stroke="#0F766E" strokeWidth="2.5" />
    <polygon points="376,188 386,193 376,198" fill="#0F766E" />

    {/* Right: Inspector Sign-Off & Benchmarks */}
    <rect x="386" y="106" width="130" height="102" rx="12" fill="#F0FDFA" stroke="#5EEAD4" strokeWidth="2" />
    <text x="451" y="135" textAnchor="middle" fill="#115E59" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
      INSPECTOR
    </text>
    <text x="451" y="153" textAnchor="middle" fill="#115E59" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
      APPROVAL GATE
    </text>
    <text x="451" y="175" textAnchor="middle" fill="#0F766E" fontSize="11" fontFamily="Inter, sans-serif">
      Final Sign-Off
    </text>
    <text x="451" y="193" textAnchor="middle" fill="#0F766E" fontSize="11" fontFamily="Inter, sans-serif">
      Audit Logged
    </text>

    <rect x="386" y="226" width="130" height="72" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
    <text x="451" y="252" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
      Quality Moat
    </text>
    <text x="451" y="270" textAnchor="middle" fill="#475569" fontSize="10.5" fontFamily="Inter, sans-serif">
      Readiness &amp; Defect
    </text>
    <text x="451" y="285" textAnchor="middle" fill="#475569" fontSize="10.5" fontFamily="Inter, sans-serif">
      Benchmarking
    </text>
  </svg>
);
