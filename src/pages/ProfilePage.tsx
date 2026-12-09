import React, { useEffect, useState } from 'react';
import {
  Save,
  ShieldCheck,
  Mail,
  Phone,
  Building2,
  Calendar,
  CheckCircle2,
  Lock,
  UserCheck,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  PageHeader,
  Card,
  StatusLabel,
  inputCls,
  labelCls,
  btnPrimaryCls,
} from '../components/UI';
import { formatDate, formatINR } from '../utils/format';
import { INTERNAL_ROLES, ROLE_ALLOWED_MODULES, canPerformAction } from '../utils/rbac';
import { ModuleKey } from '../types/crm';

const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  contacts: 'Contacts',
  companies: 'Companies',
  deals: 'Deals & Sales Pipeline',
  products: 'Products & Services',
  quotations: 'Quotations',
  invoices: 'Invoices & Payments',
  tasks: 'Tasks & Activities',
  calendar: 'Calendar',
  documents: 'Documents',
  marketing: 'Marketing',
  communication: 'Communication',
  support: 'Customer Support',
  automation: 'Automation',
  reports: 'Reports & Analytics',
  employees: 'Employee Management',
  integrations: 'Integrations',
  notifications: 'Notifications',
  settings: 'Settings',
  profile: 'My Profile',
};

export const ProfilePage: React.FC = () => {
  const {
    company,
    currentEmployee,
    activeRole,
    switchEmployee,
    updateSettings,
    addToast,
  } = useCRM();

  const [form, setForm] = useState({
    personalName: company.settings.personalName,
    personalEmail: company.settings.personalEmail,
    personalPhone: company.settings.personalPhone,
    personalDesignation: company.settings.personalDesignation || currentEmployee.designation || currentEmployee.role,
    personalDepartment: company.settings.personalDepartment || currentEmployee.department,
    emailNotifications: company.settings.emailNotifications,
    inAppAlerts: company.settings.inAppAlerts,
    weeklyDigest: company.settings.weeklyDigest,
  });

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  useEffect(() => {
    setForm({
      personalName: company.settings.personalName,
      personalEmail: company.settings.personalEmail,
      personalPhone: company.settings.personalPhone,
      personalDesignation: company.settings.personalDesignation || currentEmployee.designation || currentEmployee.role,
      personalDepartment: company.settings.personalDepartment || currentEmployee.department,
      emailNotifications: company.settings.emailNotifications,
      inAppAlerts: company.settings.inAppAlerts,
      weeklyDigest: company.settings.weeklyDigest,
    });
  }, [company.settings, currentEmployee]);

  const initials = (form.personalName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const allowedModules = ROLE_ALLOWED_MODULES[activeRole] || [];
  const openTasksCount = company.tasks.filter(
    (t) => t.assignee === currentEmployee.name && t.status !== 'Completed'
  ).length;
  const assignedDealsCount = company.deals.filter(
    (d) => d.owner === currentEmployee.name && d.stage !== 'Won' && d.stage !== 'Lost'
  ).length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      personalName: form.personalName,
      personalEmail: form.personalEmail,
      personalPhone: form.personalPhone,
      personalDesignation: form.personalDesignation,
      personalDepartment: form.personalDepartment,
      emailNotifications: form.emailNotifications,
      inAppAlerts: form.inAppAlerts,
      weeklyDigest: form.weeklyDigest,
    });
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.next || passwordForm.next.length < 6) {
      addToast({ type: 'error', title: 'Password Too Short', description: 'Enter at least 6 characters.' });
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      addToast({ type: 'error', title: 'Passwords Do Not Match' });
      return;
    }
    setPasswordForm({ current: '', next: '', confirm: '' });
    addToast({ type: 'success', title: 'Password Updated', description: 'Account credentials refreshed for your session.' });
  };

  const pct =
    currentEmployee.monthlyTarget > 0
      ? Math.min(100, Math.round((currentEmployee.achievedRevenue / currentEmployee.monthlyTarget) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle={`Internal employee account in ${company.settings.companyName}`}
        actions={
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Employee:</label>
            <select
              value={currentEmployee.id}
              onChange={(e) => switchEmployee(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#182230] dark:text-white"
            >
              {company.team.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.role})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Profile Summary Header */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-xl font-bold text-white shrink-0"
              style={{ backgroundColor: company.settings.brandColor || '#5146E5' }}
            >
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-xl font-bold text-[#182230] dark:text-white">
                  {form.personalName}
                </h2>
                <StatusLabel label={activeRole} tone="indigo" />
                <StatusLabel label={currentEmployee.status} tone={currentEmployee.status === 'Active' ? 'green' : 'neutral'} />
              </div>
              <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {form.personalDesignation} · {form.personalDepartment} Department
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {form.personalEmail}</span>
                <span className="flex items-center gap-1.5 font-mono-num"><Phone className="w-3.5 h-3.5" /> {form.personalPhone}</span>
                <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {company.settings.companyName}</span>
                <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Joined {formatDate(currentEmployee.joinedDate)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-4 md:pt-0 md:pl-6 shrink-0">
            <div>
              <div className="text-[11px] text-slate-500">Achieved Revenue</div>
              <div className="font-mono-num text-base font-bold text-[#182230] dark:text-white mt-0.5">
                {formatINR(currentEmployee.achievedRevenue)}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">{pct}% of target</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Active Deals</div>
              <div className="font-mono-num text-base font-bold text-[#182230] dark:text-white mt-0.5">
                {assignedDealsCount}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">{currentEmployee.dealsClosed} won</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Open Tasks</div>
              <div className="font-mono-num text-base font-bold text-[#182230] dark:text-white mt-0.5">
                {openTasksCount}
              </div>
              <div className="text-[11px] text-slate-400">Assigned to you</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editable Personal Info & Preferences */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6">
            <h3 className="font-display text-base font-semibold mb-4 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#5146E5]" /> Personal Details & Alerts
            </h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input
                    className={inputCls}
                    value={form.personalName}
                    onChange={(e) => setForm({ ...form, personalName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>Designation</label>
                  <input
                    className={inputCls}
                    value={form.personalDesignation}
                    onChange={(e) => setForm({ ...form, personalDesignation: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Work Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={form.personalEmail}
                    onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>Mobile Number</label>
                  <input
                    className={inputCls}
                    value={form.personalPhone}
                    onChange={(e) => setForm({ ...form, personalPhone: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    value={form.personalDepartment}
                    onChange={(e) => setForm({ ...form, personalDepartment: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Assigned Role</label>
                  <input className={inputCls} value={activeRole} disabled />
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Notification Preferences</div>
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs cursor-pointer">
                  <span>In-app deal, lead, and task alerts</span>
                  <input
                    type="checkbox"
                    checked={form.inAppAlerts}
                    onChange={(e) => setForm({ ...form, inAppAlerts: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs cursor-pointer">
                  <span>Email activity alerts</span>
                  <input
                    type="checkbox"
                    checked={form.emailNotifications}
                    onChange={(e) => setForm({ ...form, emailNotifications: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs cursor-pointer">
                  <span>Weekly executive pipeline digest</span>
                  <input
                    type="checkbox"
                    checked={form.weeklyDigest}
                    onChange={(e) => setForm({ ...form, weeklyDigest: e.target.checked })}
                  />
                </label>
              </div>

              <div className="pt-2">
                <button type="submit" className={btnPrimaryCls}>
                  <Save className="w-4 h-4" /> Save Profile Changes
                </button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-base font-semibold mb-4 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#5146E5]" /> Security & Password
            </h3>
            <form onSubmit={handlePasswordUpdate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Current Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className={labelCls}>New Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                  placeholder="Min 6 chars"
                />
              </div>
              <div>
                <label className={labelCls}>Confirm Password</label>
                <input
                  type="password"
                  className={inputCls}
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  placeholder="Repeat password"
                />
              </div>
              <div className="sm:col-span-3 flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  2FA Policy: {company.settings.twoFactorRequired ? 'Required for Owner & Administrator' : 'Optional'}
                </span>
                <button type="submit" className={btnPrimaryCls}>Update Password</button>
              </div>
            </form>
          </Card>
        </div>

        {/* Role & Permissions Summary */}
        <Card className="lg:col-span-5 p-6 h-fit space-y-5">
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#5146E5]" />
              <h3 className="font-display text-base font-semibold">Role & Module Permissions</h3>
            </div>
            <StatusLabel label={activeRole} tone="indigo" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                { label: 'Create & Edit Records', ok: canPerformAction(activeRole, 'create') },
                { label: 'Delete Records', ok: canPerformAction(activeRole, 'delete') },
                { label: 'Invoices & Payments', ok: canPerformAction(activeRole, 'billing') },
                { label: 'Export Data CSV', ok: canPerformAction(activeRole, 'export') },
                { label: 'Manage Employees', ok: canPerformAction(activeRole, 'employees') },
                { label: 'Company Settings', ok: canPerformAction(activeRole, 'settings') },
              ] as const
            ).map((cap) => (
              <div
                key={cap.label}
                className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                  cap.ok
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/40'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${cap.ok ? 'text-emerald-600' : 'text-slate-300'}`} />
                <span className="font-medium truncate">{cap.label}</span>
              </div>
            ))}
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
              Accessible Modules ({allowedModules.length} of {Object.keys(MODULE_LABELS).length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allowedModules.map((mod) => (
                <span
                  key={mod}
                  className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                >
                  {MODULE_LABELS[mod]}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            Internal CRM roles: {INTERNAL_ROLES.join(' · ')}
          </div>
        </Card>
      </div>
    </div>
  );
};
