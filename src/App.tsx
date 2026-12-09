import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { CRMProvider, useCRM } from './context/CRMContext';
import { LoginScreen } from './components/LoginScreen';
import { Layout } from './components/Layout';
import { ToastContainer, Card, btnPrimaryCls } from './components/UI';
import { QuickCreateModal } from './components/QuickCreateModal';
import { ModuleKey } from './types/crm';

import { DashboardPage } from './pages/DashboardPage';
import { LeadsPage } from './pages/LeadsPage';
import { ContactsPage } from './pages/ContactsPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { DealsPage } from './pages/DealsPage';
import { TasksPage } from './pages/TasksPage';
import { CalendarPage } from './pages/CalendarPage';
import { ProductsPage } from './pages/ProductsPage';
import { QuotationsPage } from './pages/QuotationsPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { MarketingPage } from './pages/MarketingPage';
import { CommunicationPage } from './pages/CommunicationPage';
import { SupportPage } from './pages/SupportPage';
import { AutomationPage } from './pages/AutomationPage';
import { ReportsPage } from './pages/ReportsPage';
import { TeamPage } from './pages/TeamPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';

const ProtectedRoute: React.FC<{ module: ModuleKey; children: React.ReactNode }> = ({
  module,
  children,
}) => {
  const { canAccess, activeRole } = useCRM();
  const navigate = useNavigate();

  if (!canAccess(module)) {
    return (
      <Card className="p-8 max-w-lg mx-auto mt-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#182230] dark:text-white">
            Module Access Restricted
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your current role (<strong>{activeRole}</strong>) does not have permission to open this module. Contact your Administrator or Company Owner to adjust access.
          </p>
        </div>
        <div className="pt-2 flex justify-center">
          <button type="button" onClick={() => navigate('/')} className={btnPrimaryCls}>
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </div>
      </Card>
    );
  }

  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  const { isAuthenticated } = useCRM();

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<ProtectedRoute module="dashboard"><DashboardPage /></ProtectedRoute>} />
        <Route path="/leads" element={<ProtectedRoute module="leads"><LeadsPage /></ProtectedRoute>} />
        <Route path="/contacts" element={<ProtectedRoute module="contacts"><ContactsPage /></ProtectedRoute>} />
        <Route path="/companies" element={<ProtectedRoute module="companies"><CompaniesPage /></ProtectedRoute>} />
        <Route path="/deals" element={<ProtectedRoute module="deals"><DealsPage /></ProtectedRoute>} />
        <Route path="/tasks" element={<ProtectedRoute module="tasks"><TasksPage /></ProtectedRoute>} />
        <Route path="/calendar" element={<ProtectedRoute module="calendar"><CalendarPage /></ProtectedRoute>} />
        <Route path="/products" element={<ProtectedRoute module="products"><ProductsPage /></ProtectedRoute>} />
        <Route path="/quotations" element={<ProtectedRoute module="quotations"><QuotationsPage /></ProtectedRoute>} />
        <Route path="/invoices" element={<ProtectedRoute module="invoices"><InvoicesPage /></ProtectedRoute>} />
        <Route path="/documents" element={<ProtectedRoute module="documents"><DocumentsPage /></ProtectedRoute>} />
        <Route path="/marketing" element={<ProtectedRoute module="marketing"><MarketingPage /></ProtectedRoute>} />
        <Route path="/communication" element={<ProtectedRoute module="communication"><CommunicationPage /></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute module="support"><SupportPage /></ProtectedRoute>} />
        <Route path="/automation" element={<ProtectedRoute module="automation"><AutomationPage /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute module="reports"><ReportsPage /></ProtectedRoute>} />
        <Route path="/employees" element={<ProtectedRoute module="employees"><TeamPage /></ProtectedRoute>} />
        <Route path="/team" element={<Navigate to="/employees" replace />} />
        <Route path="/integrations" element={<ProtectedRoute module="integrations"><IntegrationsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute module="notifications"><NotificationsPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute module="settings"><SettingsPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute module="profile"><ProfilePage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <QuickCreateModal />
      <ToastContainer />
    </Layout>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <CRMProvider>
        <AppRouter />
      </CRMProvider>
    </BrowserRouter>
  );
}
