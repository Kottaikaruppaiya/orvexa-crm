import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Upload,
  Table2,
  Kanban,
  ArrowUpDown,
  Trash2,
  Edit3,
  ArrowRightCircle,
  Eye,
  Send,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Lead, LeadSource, LeadStage } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  getToneForStatus,
  Modal,
  Drawer,
  ConfirmDialog,
  Pagination,
  EmptyState,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { formatINR, formatDate, exportToCSV } from '../utils/format';

const LEAD_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Interested',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
];

const LEAD_SOURCES: LeadSource[] = ['Website', 'Referral', 'Social Media', 'Google Ads', 'Direct', 'WhatsApp'];

export const LeadsPage: React.FC = () => {
  const { workspace, addLead, updateLead, deleteLead, addLeadNote, convertLead, canPerform, addToast } = useCRM();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [ownerFilter, setOwnerFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'createdAt' | 'score' | 'name'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [detailLeadId, setDetailLeadId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState(
    'Name,Company,Email,Phone,Source,City,EstimatedValue\nVikramaditya Joshi,Deccan Bridges Ltd,vikram@deccanbridges.in,+91 98450 51515,Website,Pune,1450000'
  );
  const [noteInput, setNoteInput] = useState('');

  // Form state
  const owners = workspace.team.map((m) => m.name);
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    source: 'Website' as LeadSource,
    status: 'New' as LeadStage,
    score: 75,
    estimatedValue: 850000,
    owner: owners[0] || 'Priya Nair',
    city: 'Bengaluru',
  });
  const [formError, setFormError] = useState('');

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.leads
      .filter((l) => {
        if (q && !`${l.name} ${l.company} ${l.email} ${l.city}`.toLowerCase().includes(q)) return false;
        if (statusFilter !== 'All' && l.status !== statusFilter) return false;
        if (sourceFilter !== 'All' && l.source !== sourceFilter) return false;
        if (ownerFilter !== 'All' && l.owner !== ownerFilter) return false;
        if (dateFilter === 'Dec 2026' && !l.createdAt.startsWith('2026-12')) return false;
        if (dateFilter === 'Nov 2026' && !l.createdAt.startsWith('2026-11')) return false;
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'score') return (a.score - b.score) * dir;
        if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
        return a.createdAt.localeCompare(b.createdAt) * dir;
      });
  }, [workspace.leads, search, statusFilter, sourceFilter, ownerFilter, dateFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const paginatedLeads = filteredLeads.slice((page - 1) * pageSize, page * pageSize);
  const detailLead = workspace.leads.find((l) => l.id === detailLeadId) || null;

  const openAddModal = () => {
    setEditingLead(null);
    setForm({
      name: '',
      company: '',
      email: '',
      phone: '',
      source: 'Website',
      status: 'New',
      score: 75,
      estimatedValue: 850000,
      owner: owners[0] || 'Priya Nair',
      city: 'Bengaluru',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name,
      company: lead.company,
      email: lead.email,
      phone: lead.phone,
      source: lead.source,
      status: lead.status,
      score: lead.score,
      estimatedValue: lead.estimatedValue,
      owner: lead.owner,
      city: lead.city,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim() || !form.email.includes('@')) {
      setFormError('Please provide a valid lead name, company, and email address.');
      return;
    }
    if (editingLead) {
      updateLead(editingLead.id, form);
    } else {
      addLead(form);
    }
    setFormOpen(false);
  };

  const handleBulkDelete = () => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Permission restricted', description: 'Your current role cannot bulk delete leads.' });
      return;
    }
    selectedIds.forEach((id) => deleteLead(id));
    setSelectedIds([]);
  };

  const handleImportCSV = () => {
    const lines = importCsvText.trim().split('\n').slice(1);
    let count = 0;
    lines.forEach((line) => {
      const cols = line.split(',').map((c) => c.trim());
      if (cols[0] && cols[1]) {
        addLead({
          name: cols[0],
          company: cols[1],
          email: cols[2] || 'lead@company.in',
          phone: cols[3] || '+91 98450 00000',
          source: (LEAD_SOURCES.includes(cols[4] as LeadSource) ? cols[4] : 'Website') as LeadSource,
          status: 'New',
          score: 70,
          city: cols[5] || 'Bengaluru',
          estimatedValue: Number(cols[6]) || 500000,
          owner: owners[0] || 'Priya Nair',
        });
        count++;
      }
    });
    setImportOpen(false);
    addToast({ type: 'success', title: 'CSV Import Simulated', description: `Imported ${count} lead(s) locally.` });
  };

  const handleExportCSV = () => {
    exportToCSV(
      `${workspace.id}_leads.csv`,
      ['Name', 'Company', 'Email', 'Phone', 'Source', 'Status', 'Score', 'Estimated Value', 'Owner', 'Created Date'],
      filteredLeads.map((l) => [l.name, l.company, l.email, l.phone, l.source, l.status, l.score, l.estimatedValue, l.owner, l.createdAt])
    );
    addToast({ type: 'success', title: 'Leads Exported', description: `${filteredLeads.length} rows exported to CSV.` });
  };

  const toggleSort = (col: 'createdAt' | 'score' | 'name') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads"
        subtitle={`${filteredLeads.length} prospects across acquisition channels · ${workspace.name}`}
        actions={
          <>
            <button type="button" onClick={() => setImportOpen(true)} className={btnSecondaryCls}>
              <Upload className="w-4 h-4" /> Import CSV
            </button>
            <button type="button" onClick={handleExportCSV} className={btnSecondaryCls}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button type="button" onClick={openAddModal} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Add Lead
            </button>
          </>
        }
      />

      {/* Filter & View Switch Bar */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search lead, company, city..."
                className={`${inputCls} pl-9`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Statuses</option>
              {LEAD_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Sources</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={ownerFilter}
              onChange={(e) => {
                setOwnerFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Owners</option>
              {owners.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Dates</option>
              <option value="Dec 2026">December 2026</option>
              <option value="Nov 2026">November 2026</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="px-3 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
              >
                Delete Selected ({selectedIds.length})
              </button>
            )}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'bg-white dark:bg-slate-900 text-[#182230] dark:text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-white dark:bg-slate-900 text-[#182230] dark:text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" /> Kanban
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Table View */}
      {viewMode === 'table' ? (
        <Card className="overflow-hidden">
          {paginatedLeads.length === 0 ? (
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title="No matching leads"
              description="Adjust your filters or add a new lead to begin qualification."
              action={
                <button type="button" onClick={openAddModal} className={btnPrimaryCls}>
                  <Plus className="w-4 h-4" /> Add Lead
                </button>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 w-10">
                        <input
                          type="checkbox"
                          checked={paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedIds.includes(l.id))}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds(paginatedLeads.map((l) => l.id));
                            else setSelectedIds([]);
                          }}
                        />
                      </th>
                      <th className="py-3 px-3">
                        <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 cursor-pointer">
                          Name <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-3">Company</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Source</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">
                        <button type="button" onClick={() => toggleSort('score')} className="inline-flex items-center gap-1 cursor-pointer">
                          Score <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-3">Owner</th>
                      <th className="py-3 px-3">
                        <button type="button" onClick={() => toggleSort('createdAt')} className="inline-flex items-center gap-1 cursor-pointer">
                          Created <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {paginatedLeads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(lead.id)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedIds((p) => [...p, lead.id]);
                              else setSelectedIds((p) => p.filter((id) => id !== lead.id));
                            }}
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setDetailLeadId(lead.id)}
                            className="font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer"
                          >
                            {lead.name}
                          </button>
                          <div className="text-xs text-slate-500 font-mono-num">{formatINR(lead.estimatedValue)}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="text-[#182230] dark:text-slate-200">{lead.company}</div>
                          <div className="text-xs text-slate-500">{lead.city}</div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                          <div>{lead.email}</div>
                          <div className="text-slate-500 font-mono-num">{lead.phone}</div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{lead.source}</td>
                        <td className="py-2.5 px-3">
                          <StatusLabel label={lead.status} tone={getToneForStatus(lead.status)} />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${lead.score >= 80 ? 'bg-emerald-500' : lead.score >= 60 ? 'bg-[#5146E5]' : 'bg-amber-500'}`}
                                style={{ width: `${lead.score}%` }}
                              />
                            </div>
                            <span className="font-mono-num text-xs font-semibold">{lead.score}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{lead.owner}</td>
                        <td className="py-2.5 px-3 text-xs text-slate-500 font-mono-num whitespace-nowrap">
                          {formatDate(lead.createdAt)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailLeadId(lead.id)}
                              title="View Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              title="Edit Lead"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!canPerform('delete')) {
                                  addToast({ type: 'error', title: 'Restricted', description: 'Role lacks delete permission.' });
                                  return;
                                }
                                setDeleteTarget(lead);
                              }}
                              title="Delete Lead"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} totalPages={totalPages} totalItems={filteredLeads.length} onPageChange={setPage} />
            </>
          )}
        </Card>
      ) : (
        /* Kanban View */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const leadId = e.dataTransfer.getData('text/plain');
                  if (leadId) updateLead(leadId, { status: stage });
                }}
                className="w-[280px] shrink-0 bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col max-h-[70vh]"
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-semibold text-[#182230] dark:text-white">{stage}</span>
                  <span className="text-xs font-mono-num text-slate-500">{stageLeads.length}</span>
                </div>
                <div className="space-y-2.5 overflow-y-auto flex-1">
                  {stageLeads.map((l) => (
                    <div
                      key={l.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}
                      onClick={() => setDetailLeadId(l.id)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 shadow-2xs hover:border-[#5146E5] cursor-pointer transition-colors"
                    >
                      <div className="font-semibold text-sm text-[#182230] dark:text-white">{l.name}</div>
                      <div className="text-xs text-slate-500 truncate">{l.company}</div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono-num font-semibold text-[#182230] dark:text-slate-200">
                          {formatINR(l.estimatedValue)}
                        </span>
                        <span>Score {l.score}</span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-400">
                        {l.source} · {l.owner}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Lead Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingLead ? 'Edit Lead' : 'Add New Lead'}
        subtitle="Capture prospect details and assign qualification owner"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{formError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rohan Kulkarni" />
            </div>
            <div>
              <label className={labelCls}>Company *</label>
              <input className={inputCls} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. Western Ghats Infra LLP" />
            </div>
            <div>
              <label className={labelCls}>Email *</label>
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="rohan@company.in" />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98221 10101" />
            </div>
            <div>
              <label className={labelCls}>Source</label>
              <select className={inputCls} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}>
                {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Stage</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStage })}>
                {LEAD_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Estimated Value (INR)</label>
              <input type="number" className={inputCls} value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Lead Score (0–100)</label>
              <input type="number" min={0} max={100} className={inputCls} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Owner</label>
              <select className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editingLead ? 'Save Changes' : 'Create Lead'}</button>
          </div>
        </form>
      </Modal>

      {/* Lead Details Drawer */}
      <Drawer
        open={!!detailLead}
        onClose={() => setDetailLeadId(null)}
        title={detailLead?.name || ''}
        subtitle={detailLead ? `${detailLead.company} · ${detailLead.city}` : ''}
      >
        {detailLead && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <StatusLabel label={detailLead.status} tone={getToneForStatus(detailLead.status)} />
                <span className="text-xs text-slate-500 font-mono-num">Score: {detailLead.score}/100</span>
                <span className="text-xs text-slate-500 font-mono-num">Est. {formatINR(detailLead.estimatedValue)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => openEditModal(detailLead)} className={btnSecondaryCls}>
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                {detailLead.status !== 'Converted' ? (
                  <button
                    type="button"
                    onClick={() => {
                      convertLead(detailLead.id);
                      setDetailLeadId(null);
                      navigate('/deals');
                    }}
                    className={btnPrimaryCls}
                  >
                    <ArrowRightCircle className="w-4 h-4" /> Convert to Contact & Deal
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDetailLeadId(null);
                      navigate('/deals');
                    }}
                    className={btnSecondaryCls}
                  >
                    View Converted Deal
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Email</div>
                <div className="font-medium mt-0.5">{detailLead.email}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Phone</div>
                <div className="font-medium font-mono-num mt-0.5">{detailLead.phone}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Acquisition Source</div>
                <div className="font-medium mt-0.5">{detailLead.source}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Assigned Owner</div>
                <select
                  value={detailLead.owner}
                  onChange={(e) => updateLead(detailLead.id, { owner: e.target.value })}
                  className="mt-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {owners.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>

            {/* Stage Selector */}
            <div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Pipeline Stage</div>
              <div className="flex flex-wrap gap-1.5">
                {LEAD_STAGES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateLead(detailLead.id, { status: st })}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      detailLead.status === st
                        ? 'bg-[#5146E5] text-white border-[#5146E5]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Notes & Qualification Log</div>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add call summary or qualification note..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addLeadNote(detailLead.id, noteInput.trim());
                    setNoteInput('');
                  }}
                  className={btnPrimaryCls}
                >
                  <Send className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="space-y-2">
                {detailLead.notes.length === 0 ? (
                  <div className="text-xs text-slate-400">No notes logged yet.</div>
                ) : (
                  detailLead.notes.map((n) => (
                    <div key={n.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                      <div className="text-[#182230] dark:text-slate-200">{n.text}</div>
                      <div className="text-[11px] text-slate-400 mt-1">{n.author} · {formatDate(n.createdAt)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* CSV Import Modal */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Simulate Lead CSV Import" subtitle="Paste comma-separated lead rows to import locally">
        <div className="space-y-3">
          <textarea
            rows={5}
            value={importCsvText}
            onChange={(e) => setImportCsvText(e.target.value)}
            className={`${inputCls} font-mono text-xs`}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="button" onClick={handleImportCSV} className={btnPrimaryCls}>Import Leads</button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Lead"
        description={`Are you sure you want to delete ${deleteTarget?.name}? This action cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteLead(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
