import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileText,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Linkedin,
  LogOut,
  LucideIcon,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
  Youtube
} from 'lucide-react';
import { APP_CONFIG } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { Button, StatusPill } from './UI';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isSuperAdmin } = useAuth();

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/platform', label: 'Platform' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/about', label: 'About' },
    { to: '/faqs', label: 'FAQs' },
    { to: '/contact', label: 'Contact' }
  ];

  const workspaceHome = isSuperAdmin ? '/admin/dashboard' : '/app/dashboard';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="pub-header">
        <div className="container pub-header-inner">
          <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark">
              <ShieldCheck size={20} />
            </span>
            <span>{APP_CONFIG.APP_SHORT_NAME}</span>
          </Link>

          <nav className="pub-nav" aria-label="Main Navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `pub-nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pub-actions">
            {isAuthenticated ? (
              <Link to={workspaceHome} className="btn btn-primary btn-sm">
                Open Workspace
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm btn-hide-mobile">
                  Sign In
                </Link>
                <Link to="/contact" className="btn btn-primary btn-sm">
                  Request Pilot
                </Link>
              </>
            )}
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `pub-nav-link ${isActive ? 'active' : ''}`}
              style={{ padding: '6px 0' }}
            >
              {item.label}
            </NavLink>
          ))}
          <div className="row-wrap" style={{ marginTop: 8 }}>
            {isAuthenticated ? (
              <Link to={workspaceHome} className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                Open Workspace
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
                  Activate Invite
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer className="pub-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="stack-sm">
              <div className="brand-logo" style={{ color: '#fff' }}>
                <span className="brand-mark">
                  <ShieldCheck size={20} />
                </span>
                <span>{APP_CONFIG.APP_NAME}</span>
              </div>
              <p className="text-sm" style={{ color: '#94a3b8', maxWidth: 340 }}>
                Connected QA/QC intelligence for EPC subcontractors, fabrication shops, construction firms, and inspection agencies.
                AI checks completeness; inspectors retain final approval authority.
              </p>
              <div className="social-row" style={{ marginTop: 6 }}>
                <a
                  href={APP_CONFIG.SOCIAL_LINKS.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-btn"
                  aria-label="LinkedIn"
                >
                  <Linkedin size={16} />
                </a>
                <a
                  href={APP_CONFIG.SOCIAL_LINKS.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-btn"
                  aria-label="X"
                >
                  <span style={{ fontWeight: 800, fontSize: 13 }}>X</span>
                </a>
                <a
                  href={APP_CONFIG.SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon-btn"
                  aria-label="YouTube"
                >
                  <Youtube size={16} />
                </a>
              </div>
            </div>

            <div>
              <h4>Platform</h4>
              <div className="footer-links">
                <Link to="/platform">Connected Modules</Link>
                <Link to="/how-it-works">How It Works</Link>
                <Link to="/pricing">Pricing &amp; Pilots</Link>
                <Link to="/offerings/PILOT_SINGLE">Single-Package Pilot</Link>
              </div>
            </div>

            <div>
              <h4>Account &amp; Support</h4>
              <div className="footer-links">
                <Link to="/login">Workspace Sign In</Link>
                <Link to="/register">Activate Invite Token</Link>
                <Link to="/contact">Request Paid Pilot</Link>
                <Link to="/faqs">FAQs</Link>
              </div>
            </div>

            <div>
              <h4>Governance &amp; Legal</h4>
              <div className="footer-links">
                <Link to="/about">About QAIC</Link>
                <Link to="/terms">Terms &amp; Conditions</Link>
                <Link to="/privacy">Privacy Policy</Link>
                <a href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`}>{APP_CONFIG.SUPPORT_EMAIL}</a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              &copy; {new Date().getFullYear()} {APP_CONFIG.APP_NAME}. All rights reserved.
            </span>
            <span>Built on Google-native architecture &middot; Human Inspector Sign-Off Enforced</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

interface NavLinkItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface WorkspaceShellProps {
  mode: 'org' | 'admin';
  title: string;
  unreadCount?: number;
  children: React.ReactNode;
}

export const WorkspaceLayout: React.FC<WorkspaceShellProps> = ({ mode, title, unreadCount, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, org, logout } = useAuth();
  const navigate = useNavigate();

  const orgLinks: NavLinkItem[] = [
    { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard }, // <--- Overview must be first
    { to: '/app/projects', label: 'Projects & ITPs', icon: FolderKanban },
    { to: '/app/checklists', label: 'Checklists', icon: ClipboardCheck },
    { to: '/app/documents', label: 'Docs & MTCs', icon: FileText },
    { to: '/app/ncr-punch', label: 'NCRs & Punch Lists', icon: ShieldAlert },
    { to: '/app/intelligence', label: 'AI & Benchmarks', icon: BarChart3 },
    { to: '/app/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/app/team', label: 'Team & Access', icon: Users },
    { to: '/app/billing', label: 'Billing & Referrals', icon: CreditCard },
    { to: '/app/support', label: 'Profile & Support', icon: HelpCircle }
  ];

  const adminLinks: NavLinkItem[] = [
    { to: '/admin/dashboard', label: 'Admin Overview', icon: LayoutDashboard },
    { to: '/admin/leads', label: 'Leads & Campaigns', icon: Activity },
    { to: '/admin/customers', label: 'Organisations', icon: Building2 },
    { to: '/admin/billing', label: 'Billing & Expenses', icon: CreditCard },
    { to: '/admin/operations', label: 'Ops & Support', icon: HelpCircle },
    { to: '/admin/automation', label: 'Automation & Alerts', icon: Bell },
    { to: '/admin/settings', label: 'Audit & Settings', icon: Settings }
  ];

  const links: NavLinkItem[] = mode === 'admin' ? adminLinks : orgLinks;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Workspace Navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand-logo" style={{ color: '#fff' }}>
            <span className="brand-mark">
              <ShieldCheck size={18} />
            </span>
            <div>
              <div style={{ fontSize: '0.96rem', lineHeight: 1.1 }}>{APP_CONFIG.APP_SHORT_NAME}</div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 500 }}>
                {mode === 'admin' ? 'Platform Admin' : org?.name || 'QA Workspace'}
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ color: '#fff', borderColor: '#334155' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span className="sidebar-link-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="badge badge-danger" style={{ padding: '1px 7px' }}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer stack-sm">
          <div style={{ color: '#fff', fontWeight: 600 }}>{user?.name}</div>
          <div style={{ color: '#94a3b8', fontSize: '0.76rem' }}>{user?.email}</div>
          <div className="row-between" style={{ marginTop: 4 }}>
            <StatusPill status={user?.role || ''} tone="info" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              style={{ color: '#e2e8f0', padding: '4px 8px' }}
            >
              <LogOut size={15} /> Sign Out
            </Button>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="row-wrap">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
            >
              <Menu size={20} />
            </button>
            <h1 style={{ fontSize: '1.15rem' }}>{title}</h1>
          </div>

          <div className="row-wrap">
            {org && (
              <span className="text-xs text-muted mono">
                {org.org_id} &middot; <StatusPill status={org.status} />
              </span>
            )}
            <Link
              to={mode === 'admin' ? '/admin/automation' : '/app/notifications'}
              className="btn btn-secondary btn-sm"
              aria-label="Open Notification Centre"
            >
              <Bell size={15} />
              <span className="btn-hide-mobile">Alerts</span>
            </Link>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
};
