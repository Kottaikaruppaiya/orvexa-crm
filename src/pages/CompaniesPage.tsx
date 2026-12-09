import React, { useMemo, useState } from 'react';
import { Plus, Search, Building2, Globe, Edit3, Trash2, Send } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Company } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  getToneForStatus,
  Modal,
  Drawer,
  ConfirmDialog,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { formatINR, formatIndianNumber, formatDate } from '../utils/format';

export const CompaniesPage: React.FC = () => {
  const { workspace, addCompany, updateCompany, deleteCompany, addCompanyNote, canPerform, addToast } = useCRM();

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [noteText, setNoteText] = useState('');

  const owners = workspace.team.map((m) => m.name);
  const industries = useMemo(() => Array.from(new Set(workspace.companies.map((c) => c.industry))), [workspace.companies]);

  const [form, setForm] = useState({
    name: '',
    industry: 'Commercial Real Estate',
    website: '',
    phone: '',
    address: '',
    city: 'Bengaluru, Karnataka',
    gstin: '',
    annualRevenue: 150000000,
    employees: 150,
    owner: owners[0] || 'Priya Nair',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.companies.filter((c) => {
      if (q && !`${c.name} ${c.industry} ${c.city} ${c.gstin}`.toLowerCase().includes(q)) return false;
      if (industryFilter !== 'All' && c.industry !== industryFilter) return false;
      return true;
    });
  }, [workspace.companies, search, industryFilter]);

  const detailCompany = workspace.companies.find((c) => c.id === detailId) || null;

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      industry: 'Commercial Real Estate',
      website: 'https://',
      phone: '+91 ',
      address: '',
      city: 'Bengaluru, Karnataka',
      gstin: '',
      annualRevenue: 150000000,
      employees: 150,
      owner: owners[0] || 'Priya Nair',
    });
    setFormOpen(true);
  };

  const openEdit = (c: Company) => {
    setEditing(c);
    setForm({
      name: c.name,
      industry: c.industry,
      website: c.website,
      phone: c.phone,
      address: c.address,
      city: c.city,
      gstin: c.gstin,
      annualRevenue: c.annualRevenue,
      employees: c.employees,
      owner: c.owner,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) updateCompany(editing.id, form);
    else addCompany(form);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Companies"
        subtitle={`${filtered.length} B2B accounts · ${workspace.name}`}
        actions={
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Add Company
          </button>
        }
      />

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, GSTIN, city..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
        >
          <option value="All">All Industries</option>
          {industries.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-3">Industry</th>
                <th className="py-3 px-3">Location & GSTIN</th>
                <th className="py-3 px-3 text-right">Annual Revenue</th>
                <th className="py-3 px-3 text-right">Employees</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setDetailId(c.id)}
                      className="font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer"
                    >
                      {c.name}
                    </button>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Globe className="w-3 h-3" /> {c.website || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{c.industry}</td>
                  <td className="py-3 px-3 text-xs">
                    <div className="text-slate-700 dark:text-slate-200">{c.city}</div>
                    <div className="font-mono-num text-slate-500">{c.gstin || 'Unregistered'}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold">{formatINR(c.annualRevenue)}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300">{formatIndianNumber(c.employees)}</td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{c.owner}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!canPerform('delete')) {
                          addToast({ type: 'error', title: 'Restricted', description: 'Role lacks delete permission.' });
                          return;
                        }
                        setDeleteTarget(c);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Company' : 'Add Company'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Company Name *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Industry</label>
              <input className={inputCls} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>GSTIN</label>
              <input className={`${inputCls} font-mono`} value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="29AABCB1234F1Z5" />
            </div>
            <div>
              <label className={labelCls}>Website</label>
              <input className={inputCls} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Address</label>
              <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>City & State</label>
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Annual Revenue (INR)</label>
              <input type="number" className={inputCls} value={form.annualRevenue} onChange={(e) => setForm({ ...form, annualRevenue: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Employees</label>
              <input type="number" className={inputCls} value={form.employees} onChange={(e) => setForm({ ...form, employees: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Account Owner</label>
              <select className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Company</button>
          </div>
        </form>
      </Modal>

      {/* Company Profile Drawer */}
      <Drawer
        open={!!detailCompany}
        onClose={() => setDetailId(null)}
        title={detailCompany?.name || ''}
        subtitle={detailCompany ? `${detailCompany.industry} · ${detailCompany.city}` : ''}
      >
        {detailCompany && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm pb-4 border-b border-slate-200 dark:border-slate-800">
              <div><div className="text-xs text-slate-500">GSTIN</div><div className="font-mono-num font-medium">{detailCompany.gstin || '—'}</div></div>
              <div><div className="text-xs text-slate-500">Annual Revenue</div><div className="font-mono-num font-semibold">{formatINR(detailCompany.annualRevenue)}</div></div>
              <div><div className="text-xs text-slate-500">Phone</div><div className="font-mono-num">{detailCompany.phone}</div></div>
              <div><div className="text-xs text-slate-500">Employees</div><div className="font-mono-num">{detailCompany.employees}</div></div>
              <div className="col-span-2"><div className="text-xs text-slate-500">Address</div><div>{detailCompany.address}, {detailCompany.city}</div></div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Associated Contacts</h4>
              <div className="space-y-2">
                {workspace.contacts.filter((c) => c.companyId === detailCompany.id).map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-slate-500">{c.designation} · {c.email}</div>
                    </div>
                    <StatusLabel label={c.category} tone={getToneForStatus(c.category)} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Associated Deals</h4>
              <div className="space-y-2">
                {workspace.deals.filter((d) => d.companyId === detailCompany.id).map((d) => (
                  <div key={d.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{d.title}</div>
                      <div className="text-slate-500">Owner: {d.owner}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num font-semibold">{formatINR(d.amount)}</div>
                      <StatusLabel label={d.stage} tone={getToneForStatus(d.stage)} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Documents</h4>
              <div className="space-y-1.5">
                {workspace.documents.filter((doc) => doc.relatedId === detailCompany.id).map((doc) => (
                  <div key={doc.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs flex items-center justify-between">
                    <span className="font-medium flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#5146E5]" /> {doc.name}</span>
                    <span className="text-slate-400">{doc.size}</span>
                  </div>
                ))}
                {workspace.documents.filter((doc) => doc.relatedId === detailCompany.id).length === 0 && (
                  <div className="text-xs text-slate-400">No linked documents yet.</div>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Account Notes</h4>
              <div className="flex gap-2 mb-2.5">
                <input className={inputCls} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add account note..." />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteText.trim()) return;
                    addCompanyNote(detailCompany.id, noteText.trim());
                    setNoteText('');
                  }}
                  className={btnPrimaryCls}
                >
                  <Send className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {detailCompany.notes.map((n) => (
                <div key={n.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs mb-2">
                  <div>{n.text}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{n.author} · {formatDate(n.createdAt)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Company"
        description={`Delete ${deleteTarget?.name}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCompany(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
