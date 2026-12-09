import React, { useMemo, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, Clock, MapPin, Edit3, Trash2 } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { CalendarEvent } from '../types/crm';
import { PageHeader, Card, StatusLabel, getToneForStatus, Modal, ConfirmDialog, inputCls, labelCls, btnPrimaryCls, btnSecondaryCls } from '../components/UI';
import { formatDate } from '../utils/format';

export const CalendarPage: React.FC = () => {
  const { workspace, addEvent, updateEvent, deleteEvent } = useCRM();

  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState(new Date('2026-12-09'));
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const [form, setForm] = useState({
    title: '',
    date: '2026-12-09',
    startTime: '11:00',
    endTime: '12:00',
    type: 'Client Meeting' as CalendarEvent['type'],
    location: 'Google Meet',
    participantsStr: workspace.team[0]?.name || 'Priya Nair',
    contactId: workspace.contacts[0]?.id || '',
    dealId: workspace.deals[0]?.id || '',
    description: '',
  });

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();
  const monthLabel = cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const selectedIso = cursorDate.toISOString().split('T')[0];

  const monthDays = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: `pad-start-${i}`, day: 0, inMonth: false });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d, inMonth: true });
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().split('T')[0];
    });
  }, [cursorDate]);

  const navigateStep = (dir: number) => {
    const d = new Date(cursorDate);
    if (view === 'month') d.setMonth(d.getMonth() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursorDate(d);
  };

  const openAdd = (dateStr?: string) => {
    setEditing(null);
    setForm({
      title: '',
      date: dateStr || selectedIso,
      startTime: '11:00',
      endTime: '12:00',
      type: 'Client Meeting',
      location: 'Google Meet',
      participantsStr: workspace.team.slice(0, 2).map((m) => m.name).join(', '),
      contactId: workspace.contacts[0]?.id || '',
      dealId: workspace.deals[0]?.id || '',
      description: '',
    });
    setFormOpen(true);
  };

  const openEdit = (evt: CalendarEvent) => {
    setEditing(evt);
    setForm({
      title: evt.title,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      type: evt.type,
      location: evt.location,
      participantsStr: evt.participants.join(', '),
      contactId: evt.contactId || '',
      dealId: evt.dealId || '',
      description: evt.description,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const contact = workspace.contacts.find((c) => c.id === form.contactId);
    const deal = workspace.deals.find((d) => d.id === form.dealId);
    const payload: Omit<CalendarEvent, 'id'> = {
      title: form.title.trim(),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      type: form.type,
      location: form.location,
      participants: form.participantsStr.split(',').map((s) => s.trim()).filter(Boolean),
      contactId: contact?.id,
      contactName: contact?.name,
      dealId: deal?.id,
      dealTitle: deal?.title,
      description: form.description,
    };
    if (editing) updateEvent(editing.id, payload);
    else addEvent(payload);
    setFormOpen(false);
  };

  const upcomingEvents = [...workspace.events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar"
        subtitle="Meetings, site visits, demos, and linked deal milestones"
        actions={
          <button type="button" onClick={() => openAdd()} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Schedule Event
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <Card className="xl:col-span-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => navigateStep(-1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-display text-base font-semibold min-w-[160px] text-center">{view === 'day' ? formatDate(selectedIso) : monthLabel}</span>
              <button type="button" onClick={() => navigateStep(1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <ChevronRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setCursorDate(new Date('2026-12-09'))} className={btnSecondaryCls}>
                Today
              </button>
            </div>

            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['month', 'week', 'day'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    view === v ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {view === 'month' && (
            <div className="grid grid-cols-7 border-t border-l border-slate-200 dark:border-slate-800">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="p-2 text-xs font-semibold text-slate-500 border-r border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  {d}
                </div>
              ))}
              {monthDays.map((cell) => {
                const dayEvents = cell.inMonth ? workspace.events.filter((e) => e.date === cell.iso) : [];
                return (
                  <div
                    key={cell.iso}
                    onClick={() => cell.inMonth && openAdd(cell.iso)}
                    className={`min-h-[100px] p-1.5 border-r border-b border-slate-200 dark:border-slate-800 ${
                      cell.inMonth ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer' : 'bg-slate-50/40 dark:bg-slate-900/30'
                    }`}
                  >
                    {cell.inMonth && (
                      <>
                        <div className={`text-xs font-mono-num mb-1 ${cell.iso === '2026-12-09' ? 'text-[#5146E5] font-bold' : 'text-slate-500'}`}>
                          {cell.day}
                        </div>
                        <div className="space-y-1">
                          {dayEvents.map((ev) => (
                            <div
                              key={ev.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEdit(ev);
                              }}
                              className="px-1.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-medium text-indigo-800 dark:text-indigo-200 truncate"
                            >
                              {ev.startTime} {ev.title}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {view === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((iso) => {
                const dayEvents = workspace.events.filter((e) => e.date === iso);
                return (
                  <div key={iso} className="border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 min-h-[260px]">
                    <div className="text-xs font-semibold font-mono-num mb-2">{formatDate(iso)}</div>
                    <div className="space-y-2">
                      {dayEvents.map((ev) => (
                        <div key={ev.id} onClick={() => openEdit(ev)} className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs cursor-pointer">
                          <div className="font-semibold">{ev.title}</div>
                          <div className="text-[11px] text-slate-500 font-mono-num">{ev.startTime}–{ev.endTime}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {view === 'day' && (
            <div className="space-y-3">
              {workspace.events.filter((e) => e.date === selectedIso).length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No events scheduled for {formatDate(selectedIso)}.</div>
              ) : (
                workspace.events.filter((e) => e.date === selectedIso).map((ev) => (
                  <div key={ev.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-sm">{ev.title}</div>
                      <div className="text-xs text-slate-500 mt-1">{ev.startTime} – {ev.endTime} · {ev.location}</div>
                      {ev.dealTitle && <div className="text-xs text-[#5146E5] mt-1">Deal: {ev.dealTitle}</div>}
                    </div>
                    <button type="button" onClick={() => openEdit(ev)} className={btnSecondaryCls}>Edit</button>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>

        {/* Upcoming Events Panel */}
        <Card className="p-4 space-y-3 h-fit">
          <h3 className="font-display text-base font-semibold">Upcoming Events</h3>
          {upcomingEvents.map((ev) => (
            <div key={ev.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold leading-snug">{ev.title}</div>
                <StatusLabel label={ev.type} tone="indigo" />
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5 font-mono-num">
                <Clock className="w-3.5 h-3.5" /> {formatDate(ev.date)} · {ev.startTime}
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{ev.location}</span>
              </div>
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate">{ev.participants.join(', ')}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openEdit(ev)} className="p-1 hover:text-[#5146E5] cursor-pointer"><Edit3 className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setDeleteTarget(ev)} className="p-1 hover:text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Event' : 'Schedule Event'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={labelCls}>Event Title *</label>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Date</label>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CalendarEvent['type'] })}>
                {['Site Visit', 'Client Meeting', 'Review', 'Demo', 'Follow-up'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Start Time</label>
              <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>End Time</label>
              <input type="time" className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Linked Contact</label>
              <select className={inputCls} value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>
                <option value="">None</option>
                {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Linked Deal</label>
              <select className={inputCls} value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })}>
                <option value="">None</option>
                {workspace.deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Location / Meeting Link</label>
            <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Participants (comma separated)</label>
            <input className={inputCls} value={form.participantsStr} onChange={(e) => setForm({ ...form, participantsStr: e.target.value })} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Event</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Cancel Event"
        description={`Remove "${deleteTarget?.title}" from calendar?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteEvent(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
