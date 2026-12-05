import React, { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserRole } from './types';
import { LoadingState, ToastProvider } from './components/UI';
import {
  AboutPage,
  ContactPage,
  FaqsPage,
  HomePage,
  HowItWorksPage,
  PlatformPage,
  PricingPage,
  PrivacyPage,
  TermsPage
} from './pages/PublicPages';
import { OfferingDetailPage } from './pages/OfferingDetailPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { AppDashboard } from './pages/AppDashboard';
import { ProjectsChecklistsPage } from './pages/ProjectsChecklists';
import { DocumentsIntelligencePage } from './pages/DocumentsIntelligence';
import { NcrPunchPage } from './pages/NcrPunchPage';
import { OrgManagementPage } from './pages/OrgManagement';
import { AdminPortalPage } from './pages/AdminPortal';

const ORG_ROLES: UserRole[] = ['VIEWER', 'ENGINEER', 'INSPECTOR', 'ORG_ADMIN'];

/**
 * Persists incoming ?ref=, ?utm_source=, and ?utm_campaign= attribution parameters
 * across public route transitions until lead submission.
 */
const AttributionTracker: React.FC = () => {
  const { search } = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(search);
    const ref = params.get('ref');
    const utmSource = params.get('utm_source');
    const utmCampaign = params.get('utm_campaign');

    try {
      if (ref) sessionStorage.setItem('qaic_ref_code', ref.toUpperCase());
      if (utmSource) sessionStorage.setItem('qaic_utm_source', utmSource);
      if (utmCampaign) sessionStorage.setItem('qaic_utm_campaign', utmCampaign);
    } catch {
      // Ignore storage restriction errors cleanly
    }
  }, [search]);

  return null;
};

const RoleGuard: React.FC<{ allowed: UserRole[]; children: React.ReactNode }> = ({ allowed, children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingState message="Verifying workspace session..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowed.includes(user.role)) {
    return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/app/dashboard'} replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <AttributionTracker />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/platform" element={<PlatformPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/offerings/:planCode" element={<OfferingDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />

            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer Workspace Routes */}
            <Route
              path="/app/dashboard"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <AppDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/app/projects"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <ProjectsChecklistsPage initialTab="projects" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/checklists"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <ProjectsChecklistsPage initialTab="checklists" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/documents"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <DocumentsIntelligencePage initialTab="documents" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/intelligence"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <DocumentsIntelligencePage initialTab="intelligence" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/ncr-punch"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <NcrPunchPage />
                </RoleGuard>
              }
            />
            <Route
              path="/app/notifications"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <OrgManagementPage initialTab="notifications" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/team"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <OrgManagementPage initialTab="team" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/billing"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <OrgManagementPage initialTab="billing" />
                </RoleGuard>
              }
            />
            <Route
              path="/app/support"
              element={
                <RoleGuard allowed={ORG_ROLES}>
                  <OrgManagementPage initialTab="support" />
                </RoleGuard>
              }
            />

            {/* Super Admin Command Centre Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="overview" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/leads"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="leads" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="customers" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/billing"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="billing" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/operations"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="operations" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/automation"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="automation" />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RoleGuard allowed={['SUPER_ADMIN']}>
                  <AdminPortalPage initialTab="settings" />
                </RoleGuard>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
