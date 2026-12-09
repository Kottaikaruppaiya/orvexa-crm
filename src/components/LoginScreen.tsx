import React, { useState } from 'react';
import { Building2, ArrowRight, ShieldCheck, BarChart3, Lock, Users } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { UserRole } from '../types/crm';
import { INTERNAL_ROLES } from '../utils/rbac';

export const LoginScreen: React.FC = () => {
  const { company, loginDemo } = useCRM();
  const activeEmployees = company.team.filter((m) => m.status === 'Active');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(activeEmployees[0]?.id || 'TM-1');
  const selectedEmployee = activeEmployees.find((e) => e.id === selectedEmployeeId) || activeEmployees[0];
  const [roleOverride, setRoleOverride] = useState<UserRole>(selectedEmployee?.role || 'Company Owner');

  const brandColor = company.settings.brandColor || '#5146E5';
  const initials = company.settings.companyName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleEmployeeChange = (empId: string) => {
    setSelectedEmployeeId(empId);
    const emp = activeEmployees.find((e) => e.id === empId);
    if (emp) setRoleOverride(emp.role);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Company Identity Panel */}
      <div className="lg:w-[46%] bg-[#0F172A] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            {company.settings.logoDataUrl ? (
              <img
                src={company.settings.logoDataUrl}
                alt={company.settings.companyName}
                className="w-10 h-10 rounded-xl object-cover border border-slate-700 bg-white"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
                style={{ backgroundColor: brandColor }}
              >
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-display text-lg font-bold tracking-tight truncate">
                {company.settings.companyName}
              </div>
              <div className="text-xs text-slate-400 truncate">Internal Business & Customer Portal</div>
            </div>
          </div>

          <div className="mt-14 max-w-md">
            <p className="text-xs font-medium tracking-wide text-indigo-300 mb-3">
              Centralized Company CRM
            </p>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-balance">
              {company.settings.tagline || 'Manage Customers. Accelerate Growth.'}
            </h1>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Unified internal operations workspace for {company.settings.companyName} — covering leads, client accounts, deal pipelines, GST quotations, tax invoicing, support tickets, and team performance.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
            <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
              <Building2 className="w-4 h-4 text-indigo-400 mb-2" />
              <div className="text-sm font-semibold">Single Company Ledger</div>
              <div className="text-xs text-slate-400 mt-1">
                All employees collaborate on one shared customer, quotation, and invoice database.
              </div>
            </div>
            <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4">
              <ShieldCheck className="w-4 h-4 text-violet-400 mb-2" />
              <div className="text-sm font-semibold">Role-Based Access</div>
              <div className="text-xs text-slate-400 mt-1">
                Granular permissions across Owner, Admin, Sales, Marketing, Support, Finance, and Viewer.
              </div>
            </div>
            <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4 sm:col-span-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-2 font-medium">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  GSTIN: <span className="font-mono-num">{company.settings.gstin}</span>
                </span>
                <span className="text-slate-400">{company.settings.city}, {company.settings.state}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>Internal employee access only</span>
          <span>{company.team.length} active staff accounts</span>
        </div>
      </div>

      {/* Right Employee Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm">
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5146E5] mb-2">
              <Lock className="w-3.5 h-3.5" /> Internal Employee Sign-In
            </div>
            <h2 className="font-display text-2xl font-bold text-[#182230] dark:text-white">
              Sign in to {company.settings.companyName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Select your employee profile to access modules permitted for your role.
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Employee Account
              </label>
              <div className="relative">
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => handleEmployeeChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#182230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]"
                >
                  {activeEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} — {emp.role} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedEmployee && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Work Email
                  </span>
                  <span className="font-medium text-[#182230] dark:text-white">{selectedEmployee.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Department</span>
                  <span className="font-medium text-[#182230] dark:text-white">{selectedEmployee.department}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Assigned Role</span>
                  <span className="font-semibold text-[#5146E5] dark:text-indigo-300">{selectedEmployee.role}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Effective Access Role (RBAC Preview)
              </label>
              <select
                value={roleOverride}
                onChange={(e) => setRoleOverride(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#182230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]"
              >
                {INTERNAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => loginDemo(selectedEmployeeId, roleOverride)}
              className="w-full py-3 px-4 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition-opacity hover:opacity-95 cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              <span>Sign In to Company CRM</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-center text-slate-400 leading-relaxed">
              Authenticated internal session stored locally. Permissions are enforced by role across all modules and routes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
