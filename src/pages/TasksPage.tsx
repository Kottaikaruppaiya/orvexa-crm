import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  List,
  Kanban,
  CalendarDays,
  AlertCircle,
  Edit3,
  Trash2,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { TaskItem, TaskPriority, TaskStatus, TaskType } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  getToneForStatus,
  Modal,
  ConfirmDialog,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { formatDate, isOverdue } from '../utils/format';

const TYPES: TaskType[] = ['Call', 'Meeting', 'Email', 'Follow-up', 'To-do'];
const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export const TasksPage: React.FC = () => {
  const { workspace, addTask, updateTask, deleteTask } = useCRM();

  const [viewMode, setViewMode] = useState<'list' | 'board' | 'calendar'>('list');
  const [tab, setTab] = useState<'tasks' | 'activities'>('tasks');
  const [search, setSearch] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const owners = workspace.team.map((m) => m.name);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'Call' as TaskType,
    priority: 'High' as TaskPriority,
    status: 'Pending' as TaskStatus,
    assignee: owners[0] || 'Priya Nair',
    dueDate: '2026-12-12',
    reminder: '09:00',
    relatedType: 'Deal' as 'Lead' | 'Contact' | 'Deal' | 'Company',
    relatedId: workspace.deals[0]?.id || '',
    relatedName: workspace.deals[0]?.title || '',
  });

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.tasks.filter((t) => {
      if (q && !`${t.title} ${t.description} ${t.relatedName || ''}`.toLowerCase().includes(q)) return false;
      if (assigneeFilter !== 'All' && t.assignee !== assigneeFilter) return false;
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      return true;
    });
  }, [workspace.tasks, search, assigneeFilter, typeFilter, priorityFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      type: 'Call',
      priority: 'High',
      status: 'Pending',
      assignee: owners[0] || 'Priya Nair',
      dueDate: '2026-12-12',
      reminder: '09:00',
      relatedType: 'Deal',
      relatedId: workspace.deals[0]?.id || '',
      relatedName: workspace.deals[0]?.title || '',
    });
    setFormOpen(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description,
      type: t.type,
      priority: t.priority,
      status: t.status,
      assignee: t.assignee,
      dueDate: t.dueDate,
      reminder: t.reminder || '09:00',
      relatedType: t.relatedType || 'Deal',
      relatedId: t.relatedId || '',
      relatedName: t.relatedName || '',
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) updateTask(editing.id, form);
    else addTask(form);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks & Activities"
        subtitle={`${filteredTasks.filter((t) => t.status !== 'Completed').length} open tasks · ${workspace.activities.length} logged activities`}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('tasks')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  tab === 'tasks' ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Tasks
              </button>
              <button
                type="button"
                onClick={() => setTab('activities')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  tab === 'activities' ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Activity Timeline
              </button>
            </div>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Create Task
            </button>
          </div>
        }
      />

      {tab === 'tasks' ? (
        <>
          <Card className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    className={`${inputCls} pl-9`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tasks..."
                  />
                </div>
                <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="All">All Assignees</option>
                  {owners.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="All">All Types</option>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="All">All Priorities</option>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="All">All Statuses</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                <button type="button" onClick={() => setViewMode('list')} className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'}`}>
                  <List className="w-3.5 h-3.5" /> List
                </button>
                <button type="button" onClick={() => setViewMode('board')} className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 cursor-pointer ${viewMode === 'board' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'}`}>
                  <Kanban className="w-3.5 h-3.5" /> Board
                </button>
                <button type="button" onClick={() => setViewMode('calendar')} className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 cursor-pointer ${viewMode === 'calendar' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'}`}>
                  <CalendarDays className="w-3.5 h-3.5" /> Schedule
                </button>
              </div>
            </div>
          </Card>

          {viewMode === 'list' && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 px-4 w-10">Done</th>
                      <th className="py-3 px-3">Task</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Related To</th>
                      <th className="py-3 px-3">Assignee</th>
                      <th className="py-3 px-3">Priority</th>
                      <th className="py-3 px-3">Due Date</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {filteredTasks.map((t) => {
                      const overdue = isOverdue(t.dueDate, t.status);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2.5 px-4">
                            <button
                              type="button"
                              onClick={() => updateTask(t.id, { status: t.status === 'Completed' ? 'Pending' : 'Completed' })}
                              className="text-slate-400 hover:text-emerald-600 cursor-pointer"
                            >
                              {t.status === 'Completed' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Circle className="w-4 h-4" />}
                            </button>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className={`font-medium ${t.status === 'Completed' ? 'line-through text-slate-400' : 'text-[#182230] dark:text-white'}`}>
                              {t.title}
                            </div>
                            {t.description && <div className="text-xs text-slate-500 truncate max-w-xs">{t.description}</div>}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{t.type}</td>
                          <td className="py-2.5 px-3 text-xs text-slate-500">{t.relatedName || '—'}</td>
                          <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{t.assignee}</td>
                          <td className="py-2.5 px-3"><StatusLabel label={t.priority} tone={getToneForStatus(t.priority)} /></td>
                          <td className="py-2.5 px-3 text-xs font-mono-num whitespace-nowrap">
                            <span className={overdue ? 'text-red-600 font-semibold inline-flex items-center gap-1' : 'text-slate-600 dark:text-slate-300'}>
                              {overdue && <AlertCircle className="w-3.5 h-3.5" />}
                              {formatDate(t.dueDate)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3"><StatusLabel label={t.status} tone={getToneForStatus(t.status)} /></td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button type="button" onClick={() => openEdit(t)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => setDeleteTarget(t)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {viewMode === 'board' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {STATUSES.map((st) => {
                const items = filteredTasks.filter((t) => t.status === st);
                return (
                  <div key={st} className="bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold">{st}</span>
                      <span className="text-xs font-mono-num text-slate-500">{items.length}</span>
                    </div>
                    {items.map((t) => (
                      <Card key={t.id} className="p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold">{t.title}</div>
                          <StatusLabel label={t.priority} tone={getToneForStatus(t.priority)} />
                        </div>
                        <div className="text-xs text-slate-500 mt-1">{t.type} · {t.assignee} · Due {formatDate(t.dueDate)}</div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <select
                            value={t.status}
                            onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                            className="text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                          >
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <button type="button" onClick={() => openEdit(t)} className="text-xs text-[#5146E5] hover:underline cursor-pointer">Edit</button>
                        </div>
                      </Card>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'calendar' && (
            <Card className="p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from(new Set(filteredTasks.map((t) => t.dueDate))).sort().map((date) => (
                  <div key={date} className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
                    <div className="text-xs font-bold font-mono-num text-[#5146E5] mb-2">{formatDate(date)}</div>
                    <div className="space-y-2">
                      {filteredTasks.filter((t) => t.dueDate === date).map((t) => (
                        <div key={t.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs">
                          <div className="font-semibold">{t.title}</div>
                          <div className="text-slate-500 mt-0.5">{t.type} · {t.assignee}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : (
        <Card className="p-6">
          <h3 className="font-display text-base font-semibold mb-4">Customer & Deal Activity Timeline</h3>
          <div className="space-y-3">
            {workspace.activities.map((act) => (
              <div key={act.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold">{act.title}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{act.description}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{act.type} · Actor: {act.actor}</div>
                </div>
                <span className="text-xs font-mono-num text-slate-500 shrink-0">{formatDate(act.timestamp)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={labelCls}>Title *</label>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TaskType })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assignee</label>
              <select className={inputCls} value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Due Date</label>
              <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Related Deal / Account</label>
              <select
                className={inputCls}
                value={form.relatedName}
                onChange={(e) => setForm({ ...form, relatedName: e.target.value })}
              >
                {workspace.deals.map((d) => <option key={d.id} value={d.title}>{d.title}</option>)}
                {workspace.companies.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Task</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Task"
        description={`Delete "${deleteTarget?.title}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
