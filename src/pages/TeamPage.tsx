import React, { useState } from 'react';
import { UserPlus, Shield, BarChart2, Mail, Phone } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useCRM } from '../context/CRMContext';
import { TeamMember, UserRole } from '../types/crm';
import { PageHeader, Card, StatusLabel, Modal, inputCls, labelCls, btnPrimaryCls, btnSecondaryCls } from '../components/UI';
import { formatINR, formatDate } from '../utils/format';
import { INTERNAL_ROLES } from '../utils/rbac';

const PERMISSIONS_MATRIX = [
  { capability: 'View Executive Dashboard & Reports', owner: true, admin: true, salesMgr: true, salesExec: false, mktg: true, support: false, acct: true, viewer: true },
  { capability: 'Manage Leads, Contacts & Deals', owner: true, admin: true, salesMgr: true, salesExec: true, mktg: false, support: false, acct: false, viewer: false },
  { capability: 'Delete CRM Records', owner: true, admin: true, salesMgr: true, salesExec: false, mktg: false, support: false, acct: false, viewer: false },
  { capability: 'Quotations, Invoices & Payments', owner: true, admin: true, salesMgr: true, salesExec: false, mktg: false, support: false, acct: true, viewer: false },
  { capability: 'Marketing Campaigns & Broadcasts', owner: true, admin: true, salesMgr: true, salesExec: false, mktg: true, support: false, acct: false, viewer: false },
  { capability: 'Customer Support Tickets', owner: true, admin: true, salesMgr: false, salesExec: false, mktg: false, support: true, acct: false, viewer: false },
  { capability: 'Company Settings & Employee Access', owner: true, admin: true, salesMgr: false, salesExec: false, mktg: false, support: false, acct: false, viewer: false },
];

export const TeamPage: React.FC = () => {
  const { company, inviteTeamMember, updateTeamMember, canPerform, addToast } = useCRM();

  const [tab, setTab] = useState<'directory' | 'permissions' | 'targets'>('directory');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [profileMember, setProfileMember] = useState<TeamMember | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '+91 98450 ',
    department: 'Sales' as TeamMember['department'],
    role: 'Sales Executive' as UserRole,
    designation: 'Account Executive',
    monthlyTarget: 750000,
    status: 'Active' as 'Active' | 'Inactive',
  });

  const canManageEmployees = canPerform('employees');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    inviteTeamMember(form);
    setForm({ ...form, name: '', email: '' });
    setInviteOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employee Management"
        subtitle={`${company.team.length} employees in ${company.settings.companyName} · Internal roles, permissions, and revenue targets`}
        actions={
          <button
            type="button"
            onClick={() => {
              if (!canManageEmployees) {
                addToast({ type: 'error', title: 'Restricted', description: 'Only Company Owner or Administrator can add employees.' });
                return;
              }
              setInviteOpen(true);
            }}
            className={btnPrimaryCls}
          >
            <UserPlus className="w-4 h-4" /> Add Employee
          </button>
        }
      />

      <div className="flex gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        {(
          [
            { id: 'directory', label: 'Employee Directory' },
            { id: 'permissions', label: 'Roles & Permissions' },
            { id: 'targets', label: 'Targets & Performance' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              tab === t.id ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'directory' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Assigned Role</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3 text-right">Monthly Target</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {company.team.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => setProfileMember(m)} className="font-semibold hover:text-[#5146E5] cursor-pointer text-left">
                        {m.name}
                      </button>
                      <div className="text-xs text-slate-500">
                        {m.designation || m.role} · Joined {formatDate(m.joinedDate)}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs">{m.department}</td>
                    <td className="py-3 px-3">
                      {canManageEmployees ? (
                        <select
                          value={m.role}
                          onChange={(e) => updateTeamMember(m.id, { role: e.target.value as UserRole })}
                          className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#182230] dark:text-white"
                        >
                          {INTERNAL_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      ) : (
                        <StatusLabel label={m.role} tone="indigo" />
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      <div>{m.email}</div>
                      <div className="font-mono-num text-slate-500">{m.phone}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">{formatINR(m.monthlyTarget)}</td>
                    <td className="py-3 px-3"><StatusLabel label={m.status} tone={m.status === 'Active' ? 'green' : 'neutral'} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => updateTeamMember(m.id, { status: m.status === 'Active' ? 'Inactive' : 'Active' })}
                        className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {m.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'permissions' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#5146E5]" />
            <h3 className="font-display text-sm font-semibold">Internal Role Permission Matrix (8 Roles)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500">
                  <th className="py-3 px-4">Capability</th>
                  <th className="py-3 px-2 text-center">Company Owner</th>
                  <th className="py-3 px-2 text-center">Administrator</th>
                  <th className="py-3 px-2 text-center">Sales Mgr</th>
                  <th className="py-3 px-2 text-center">Sales Exec</th>
                  <th className="py-3 px-2 text-center">Marketing</th>
                  <th className="py-3 px-2 text-center">Support</th>
                  <th className="py-3 px-2 text-center">Accountant</th>
                  <th className="py-3 px-2 text-center">Viewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PERMISSIONS_MATRIX.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-3 px-4 font-medium">{row.capability}</td>
                    {[row.owner, row.admin, row.salesMgr, row.salesExec, row.mktg, row.support, row.acct, row.viewer].map((allowed, idx) => (
                      <td key={idx} className="py-3 px-2 text-center">
                        <span className={allowed ? 'text-emerald-600 font-bold' : 'text-slate-300'}>{allowed ? 'Yes' : '—'}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'targets' && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="w-4 h-4 text-[#5146E5]" />
            <h3 className="font-display text-base font-semibold">Target vs Achieved Revenue (INR)</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={company.team.filter((m) => m.monthlyTarget > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(n: string) => n.split(' ')[0]} />
                <YAxis tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(v: unknown) => formatINR(Number(v))} />
                <Bar dataKey="monthlyTarget" name="Monthly Target" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="achievedRevenue" name="Achieved" fill="#5146E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Add Internal Employee">
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Work Email *</label>
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Designation</label>
              <input className={inputCls} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Department</label>
              <select className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value as TeamMember['department'] })}>
                {['Sales', 'Operations', 'Marketing', 'Support', 'Finance', 'Engineering', 'Executive'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Role</label>
              <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
                {INTERNAL_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Monthly Target (INR)</label>
              <input type="number" className={inputCls} value={form.monthlyTarget} onChange={(e) => setForm({ ...form, monthlyTarget: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInviteOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Add Employee</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!profileMember} onClose={() => setProfileMember(null)} title={profileMember?.name || ''} subtitle={profileMember ? `${profileMember.department} · ${profileMember.role}` : ''}>
        {profileMember && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {profileMember.email}</span>
              <span className="flex items-center gap-1 font-mono-num"><Phone className="w-3.5 h-3.5" /> {profileMember.phone}</span>
            </div>
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div><div className="text-xs text-slate-500">Target</div><div className="font-mono-num font-bold">{formatINR(profileMember.monthlyTarget)}</div></div>
              <div><div className="text-xs text-slate-500">Achieved</div><div className="font-mono-num font-bold text-[#5146E5]">{formatINR(profileMember.achievedRevenue)}</div></div>
              <div><div className="text-xs text-slate-500">Deals Closed</div><div className="font-mono-num font-bold">{profileMember.dealsClosed}</div></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
