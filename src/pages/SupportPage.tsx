import React, { useMemo, useState } from 'react';
import { Plus, Search, Send, Trash2, Clock } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { SupportTicket, TicketPriority, TicketStatus } from '../types/crm';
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
import { formatDateTime } from '../utils/format';

const TICKET_STATUSES: TicketStatus[] = ['Open', 'In Progress', 'Waiting', 'Resolved', 'Closed'];
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES: SupportTicket['category'][] = [
  'Delivery & Logistics',
  'Billing & GST',
  'Quality Assurance',
  'Technical Support',
  'Account Access',
];

export const SupportPage: React.FC = () => {
  const { workspace, addTicket, updateTicket, deleteTicket, addTicketReply } = useCRM();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupportTicket | null>(null);

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  const agents = workspace.team.map((m) => m.name);
  const [form, setForm] = useState({
    subject: '',
    customerId: workspace.contacts[0]?.id || '',
    category: 'Delivery & Logistics' as SupportTicket['category'],
    priority: 'High' as TicketPriority,
    assignedAgent: agents.find((a) => a.includes('Sneha')) || agents[0] || 'Sneha Kulkarni',
    status: 'Open' as TicketStatus,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.tickets.filter((t) => {
      if (q && !`${t.ticketNumber} ${t.subject} ${t.customerName} ${t.companyName}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [workspace.tickets, search, statusFilter, priorityFilter]);

  const metrics = useMemo(() => {
    const open = workspace.tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
    const resolved = workspace.tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;
    return { open, resolved, avgResponse: '16 mins', slaRate: '96.4%' };
  }, [workspace.tickets]);

  const detailTicket = workspace.tickets.find((t) => t.id === detailId) || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const contact = workspace.contacts.find((c) => c.id === form.customerId) || workspace.contacts[0];
    addTicket({
      subject: form.subject.trim(),
      customerId: contact?.id || 'CON-1',
      customerName: contact?.name || 'Customer',
      companyName: contact?.companyName || workspace.name,
      category: form.category,
      priority: form.priority,
      assignedAgent: form.assignedAgent,
      status: form.status,
    });
    setForm({ ...form, subject: '' });
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Support"
        subtitle="Manage client tickets, SLA response times, and internal resolution threads"
        actions={
          <button type="button" onClick={() => setFormOpen(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> New Ticket
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4"><div className="text-xs text-slate-500">Open / Active Tickets</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{metrics.open}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Resolved & Closed</div><div className="mt-1 font-display text-xl font-bold text-emerald-600 tabular-nums">{metrics.resolved}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Avg First Response</div><div className="mt-1 font-display text-xl font-bold text-[#5146E5] tabular-nums">{metrics.avgResponse}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">SLA Resolution Compliance</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{metrics.slaRate}</div></Card>
      </div>

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ticket #, subject, customer..." />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Statuses</option>
          {TICKET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Assigned Agent</th>
                <th className="py-3 px-3">Response</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => setDetailId(t.id)} className="font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer">
                      <span className="font-mono-num text-[#5146E5] mr-2">{t.ticketNumber}</span>
                      {t.subject}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-xs">
                    <div className="font-medium">{t.customerName}</div>
                    <div className="text-slate-500">{t.companyName}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{t.category}</td>
                  <td className="py-3 px-3"><StatusLabel label={t.priority} tone={getToneForStatus(t.priority)} /></td>
                  <td className="py-3 px-3 text-xs">{t.assignedAgent}</td>
                  <td className="py-3 px-3 text-xs font-mono-num text-slate-500">
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {t.firstResponseTime}</span>
                  </td>
                  <td className="py-3 px-3"><StatusLabel label={t.status} tone={getToneForStatus(t.status)} /></td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setDeleteTarget(t)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelCls}>Subject *</label>
            <input className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Describe issue or inquiry..." required />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Customer</label>
              <select className={inputCls} value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.companyName})</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as SupportTicket['category'] })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assign Agent</label>
              <select className={inputCls} value={form.assignedAgent} onChange={(e) => setForm({ ...form, assignedAgent: e.target.value })}>
                {agents.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Create Ticket</button>
          </div>
        </form>
      </Modal>

      <Drawer
        open={!!detailTicket}
        onClose={() => setDetailId(null)}
        title={detailTicket ? `${detailTicket.ticketNumber} · ${detailTicket.subject}` : ''}
        subtitle={detailTicket ? `${detailTicket.customerName} (${detailTicket.companyName})` : ''}
      >
        {detailTicket && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={detailTicket.status}
                  onChange={(e) => updateTicket(detailTicket.id, { status: e.target.value as TicketStatus })}
                  className={inputCls}
                >
                  {TICKET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Assigned Agent</label>
                <select
                  value={detailTicket.assignedAgent}
                  onChange={(e) => updateTicket(detailTicket.id, { assignedAgent: e.target.value })}
                  className={inputCls}
                >
                  {agents.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-display text-sm font-semibold">Conversation & Internal Notes</h4>
              {detailTicket.replies.length === 0 ? (
                <div className="text-xs text-slate-400">No replies logged yet.</div>
              ) : (
                detailTicket.replies.map((r) => (
                  <div
                    key={r.id}
                    className={`p-3 rounded-xl border text-xs ${
                      r.isInternal
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span>{r.author} {r.isInternal && '· Internal Note'}</span>
                      <span className="text-[11px] font-normal text-slate-400">{formatDateTime(r.timestamp)}</span>
                    </div>
                    <div>{r.text}</div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={isInternalNote} onChange={(e) => setIsInternalNote(e.target.checked)} />
                <span>Log as Internal Note (not visible to customer)</span>
              </label>
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={isInternalNote ? 'Write internal team note...' : 'Write customer reply...'}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!replyText.trim()) return;
                    addTicketReply(detailTicket.id, replyText.trim(), isInternalNote);
                    setReplyText('');
                  }}
                  className={btnPrimaryCls}
                >
                  <Send className="w-3.5 h-3.5" /> Post
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Ticket"
        description={`Delete ticket ${deleteTarget?.ticketNumber}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTicket(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
