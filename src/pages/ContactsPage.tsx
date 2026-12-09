import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Upload,
  LayoutGrid,
  Table2,
  Phone,
  Mail,
  MessageSquare,
  Edit3,
  Trash2,
  Send,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Contact, ContactCategory } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  getToneForStatus,
  Modal,
  Drawer,
  ConfirmDialog,
  Pagination,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { formatINR, formatDate, exportToCSV } from '../utils/format';

const CATEGORIES: ContactCategory[] = ['Enterprise', 'Mid-Market', 'Channel Partner', 'Architect / Consultant', 'Government', 'VIP'];

export const ContactsPage: React.FC = () => {
  const { workspace, addContact, updateContact, deleteContact, addContactNote, canPerform, addToast } = useCRM();

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [tagFilter, setTagFilter] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'deals' | 'invoices' | 'tasks' | 'notes'>('overview');
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [noteText, setNoteText] = useState('');

  const owners = workspace.team.map((m) => m.name);
  const [form, setForm] = useState({
    name: '',
    designation: '',
    companyId: workspace.companies[0]?.id || '',
    email: '',
    phone: '',
    location: 'Bengaluru, Karnataka',
    category: 'Enterprise' as ContactCategory,
    owner: owners[0] || 'Priya Nair',
    tagsStr: 'Decision Maker',
  });

  const allTags = useMemo(() => {
    const set = new Set<string>();
    workspace.contacts.forEach((c) => c.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [workspace.contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.contacts.filter((c) => {
      if (q && !`${c.name} ${c.companyName} ${c.email} ${c.location} ${c.designation}`.toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (tagFilter !== 'All' && !c.tags.includes(tagFilter)) return false;
      return true;
    });
  }, [workspace.contacts, search, categoryFilter, tagFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const detailContact = workspace.contacts.find((c) => c.id === detailId) || null;

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      designation: '',
      companyId: workspace.companies[0]?.id || '',
      email: '',
      phone: '',
      location: 'Bengaluru, Karnataka',
      category: 'Enterprise',
      owner: owners[0] || 'Priya Nair',
      tagsStr: 'New Contact',
    });
    setFormOpen(true);
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    setForm({
      name: c.name,
      designation: c.designation,
      companyId: c.companyId,
      email: c.email,
      phone: c.phone,
      location: c.location,
      category: c.category,
      owner: c.owner,
      tagsStr: c.tags.join(', '),
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const comp = workspace.companies.find((co) => co.id === form.companyId);
    const payload = {
      name: form.name.trim(),
      designation: form.designation.trim() || 'Manager',
      companyId: comp?.id || form.companyId,
      companyName: comp?.name || 'Direct Account',
      email: form.email.trim(),
      phone: form.phone.trim() || '+91 98450 00000',
      location: form.location.trim(),
      category: form.category,
      owner: form.owner,
      tags: form.tagsStr.split(',').map((s) => s.trim()).filter(Boolean),
    };
    if (editing) updateContact(editing.id, payload);
    else addContact(payload);
    setFormOpen(false);
  };

  const simulateOutreach = (channel: 'Call' | 'Email' | 'WhatsApp', contact: Contact) => {
    addToast({
      type: 'info',
      title: `Simulated ${channel} Action`,
      description: `Demo ${channel.toLowerCase()} logged for ${contact.name} (${channel === 'Email' ? contact.email : contact.phone}). No external message sent.`,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contacts"
        subtitle={`${filtered.length} customer & stakeholder profiles · ${workspace.name}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                exportToCSV(
                  `${workspace.id}_contacts.csv`,
                  ['Name', 'Designation', 'Company', 'Email', 'Phone', 'Location', 'Category', 'Owner'],
                  filtered.map((c) => [c.name, c.designation, c.companyName, c.email, c.phone, c.location, c.category, c.owner])
                );
                addToast({ type: 'success', title: 'Contacts Exported' });
              }}
              className={btnSecondaryCls}
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              type="button"
              onClick={() => addToast({ type: 'info', title: 'Import Simulation', description: 'Use Leads CSV import or Quick Create to add records.' })}
              className={btnSecondaryCls}
            >
              <Upload className="w-4 h-4" /> Import
            </button>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                placeholder="Search contacts, companies, cities..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Segments</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Tags</option>
              {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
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
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'grid' ? 'bg-white dark:bg-slate-900 text-[#182230] dark:text-white shadow-xs' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
          </div>
        </div>
      </Card>

      {viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-3">Company</th>
                  <th className="py-3 px-3">Email & Phone</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Segment</th>
                  <th className="py-3 px-3">Tags</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailId(c.id);
                          setDetailTab('overview');
                        }}
                        className="font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer"
                      >
                        {c.name}
                      </button>
                      <div className="text-xs text-slate-500">{c.designation}</div>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-[#182230] dark:text-slate-200">{c.companyName}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                      <div>{c.email}</div>
                      <div className="font-mono-num text-slate-500">{c.phone}</div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-500">{c.location}</td>
                    <td className="py-2.5 px-3">
                      <StatusLabel label={c.category} tone={getToneForStatus(c.category)} />
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-500">
                      {c.tags.join(' · ')}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{c.owner}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => simulateOutreach('Call', c)} title="Simulated Call" className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => simulateOutreach('Email', c)} title="Simulated Email" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => openEdit(c)} title="Edit" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!canPerform('delete')) {
                              addToast({ type: 'error', title: 'Restricted', description: 'Role cannot delete contacts.' });
                              return;
                            }
                            setDeleteTarget(c);
                          }}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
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
          <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} onPageChange={setPage} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paginated.map((c) => (
            <Card key={c.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailId(c.id);
                        setDetailTab('overview');
                      }}
                      className="font-display text-base font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer"
                    >
                      {c.name}
                    </button>
                    <div className="text-xs text-slate-500">{c.designation} · {c.companyName}</div>
                  </div>
                  <StatusLabel label={c.category} tone={getToneForStatus(c.category)} />
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <div>{c.email}</div>
                  <div className="font-mono-num">{c.phone}</div>
                  <div className="text-slate-500">{c.location}</div>
                </div>
                <div className="mt-2.5 text-[11px] text-slate-400">{c.tags.join(' · ')}</div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">Owner: {c.owner}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => simulateOutreach('Call', c)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"><Phone className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => simulateOutreach('Email', c)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"><Mail className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => simulateOutreach('WhatsApp', c)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"><MessageSquare className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Contact Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Contact' : 'Add Contact'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Designation</label>
              <input className={inputCls} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Company</label>
              <select className={inputCls} value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                {workspace.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ContactCategory })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Email *</label>
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Location</label>
              <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Owner</label>
              <select className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Tags (comma separated)</label>
              <input className={inputCls} value={form.tagsStr} onChange={(e) => setForm({ ...form, tagsStr: e.target.value })} />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Contact</button>
          </div>
        </form>
      </Modal>

      {/* Contact 360 Drawer */}
      <Drawer
        open={!!detailContact}
        onClose={() => setDetailId(null)}
        title={detailContact?.name || ''}
        subtitle={detailContact ? `${detailContact.designation} · ${detailContact.companyName}` : ''}
      >
        {detailContact && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => simulateOutreach('Call', detailContact)} className={btnSecondaryCls}><Phone className="w-3.5 h-3.5" /> Call</button>
                <button type="button" onClick={() => simulateOutreach('Email', detailContact)} className={btnSecondaryCls}><Mail className="w-3.5 h-3.5" /> Email</button>
                <button type="button" onClick={() => simulateOutreach('WhatsApp', detailContact)} className={btnSecondaryCls}><MessageSquare className="w-3.5 h-3.5" /> WhatsApp</button>
              </div>
              <button type="button" onClick={() => openEdit(detailContact)} className={btnPrimaryCls}>Edit Profile</button>
            </div>

            <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'deals', label: 'Deals' },
                  { id: 'invoices', label: 'Invoices' },
                  { id: 'tasks', label: 'Tasks' },
                  { id: 'notes', label: 'Notes & Timeline' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDetailTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    detailTab === tab.id ? 'bg-white dark:bg-slate-900 text-[#182230] dark:text-white shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {detailTab === 'overview' && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><div className="text-xs text-slate-500">Email</div><div className="font-medium">{detailContact.email}</div></div>
                <div><div className="text-xs text-slate-500">Phone</div><div className="font-medium font-mono-num">{detailContact.phone}</div></div>
                <div><div className="text-xs text-slate-500">Location</div><div className="font-medium">{detailContact.location}</div></div>
                <div><div className="text-xs text-slate-500">Segment</div><div className="mt-0.5"><StatusLabel label={detailContact.category} tone={getToneForStatus(detailContact.category)} /></div></div>
                <div><div className="text-xs text-slate-500">Owner</div><div className="font-medium">{detailContact.owner}</div></div>
                <div><div className="text-xs text-slate-500">Tags</div><div className="text-xs text-slate-600 dark:text-slate-300">{detailContact.tags.join(' · ')}</div></div>
              </div>
            )}

            {detailTab === 'deals' && (
              <div className="space-y-2.5">
                {workspace.deals.filter((d) => d.contactId === detailContact.id).map((d) => (
                  <div key={d.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{d.title}</div>
                      <div className="text-xs text-slate-500">Close {formatDate(d.expectedCloseDate)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-bold">{formatINR(d.amount)}</div>
                      <StatusLabel label={d.stage} tone={getToneForStatus(d.stage)} />
                    </div>
                  </div>
                ))}
                {workspace.deals.filter((d) => d.contactId === detailContact.id).length === 0 && (
                  <div className="text-xs text-slate-400">No deals linked directly to this contact.</div>
                )}
              </div>
            )}

            {detailTab === 'invoices' && (
              <div className="space-y-2.5">
                {workspace.invoices.filter((i) => i.customerId === detailContact.id).map((inv) => (
                  <div key={inv.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold font-mono-num">{inv.invoiceNumber}</div>
                      <div className="text-xs text-slate-500">Due {formatDate(inv.dueDate)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-bold">{formatINR(inv.grandTotal)}</div>
                      <StatusLabel label={inv.status} tone={getToneForStatus(inv.status)} />
                    </div>
                  </div>
                ))}
                {workspace.invoices.filter((i) => i.customerId === detailContact.id).length === 0 && (
                  <div className="text-xs text-slate-400">No invoices recorded for this contact.</div>
                )}
              </div>
            )}

            {detailTab === 'tasks' && (
              <div className="space-y-2">
                {workspace.tasks.filter((t) => t.relatedId === detailContact.id || t.relatedName === detailContact.companyName).map((t) => (
                  <div key={t.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold">{t.title}</div>
                      <div className="text-[11px] text-slate-500">{t.type} · Due {formatDate(t.dueDate)}</div>
                    </div>
                    <StatusLabel label={t.status} tone={getToneForStatus(t.status)} />
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'notes' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add contact interaction note..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!noteText.trim()) return;
                      addContactNote(detailContact.id, noteText.trim());
                      setNoteText('');
                    }}
                    className={btnPrimaryCls}
                  >
                    <Send className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                {detailContact.notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs">
                    <div>{n.text}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{n.author} · {formatDate(n.createdAt)}</div>
                  </div>
                ))}
                {workspace.conversations.filter((cv) => cv.contactId === detailContact.id).map((cv) => (
                  <div key={cv.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="font-semibold">{cv.channel} Thread</div>
                    <div className="text-slate-500 mt-0.5">{cv.messages[cv.messages.length - 1]?.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Contact"
        description={`Remove ${deleteTarget?.name} from your contact directory?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteContact(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
