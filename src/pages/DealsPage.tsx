import React, { useMemo, useState } from 'react';
import {
  Plus,
  Kanban,
  BarChart3,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useCRM } from '../context/CRMContext';
import { Deal, DealStage } from '../types/crm';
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
import { formatINR, formatDate } from '../utils/format';

const STAGES: DealStage[] = ['Qualification', 'Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost'];

const STAGE_PROB: Record<DealStage, number> = {
  Qualification: 25,
  Discovery: 40,
  Proposal: 60,
  Negotiation: 80,
  Won: 100,
  Lost: 0,
};

export const DealsPage: React.FC = () => {
  const { workspace, addDeal, updateDeal, deleteDeal, addDealNote, canPerform, addToast } = useCRM();

  const [viewMode, setViewMode] = useState<'kanban' | 'analytics'>('kanban');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [minVal, setMinVal] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [lossModalDeal, setLossModalDeal] = useState<Deal | null>(null);
  const [lossReason, setLossReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [noteText, setNoteText] = useState('');

  const owners = workspace.team.map((m) => m.name);

  const [form, setForm] = useState({
    title: '',
    companyId: workspace.companies[0]?.id || '',
    contactId: workspace.contacts[0]?.id || '',
    amount: 600000,
    stage: 'Qualification' as DealStage,
    probability: 25,
    owner: owners[0] || 'Priya Nair',
    expectedCloseDate: '2026-12-30',
  });

  const filteredDeals = useMemo(() => {
    const min = Number(minVal) || 0;
    return workspace.deals.filter((d) => {
      if (ownerFilter !== 'All' && d.owner !== ownerFilter) return false;
      if (min > 0 && d.amount < min) return false;
      return true;
    });
  }, [workspace.deals, ownerFilter, minVal]);

  const metrics = useMemo(() => {
    const active = filteredDeals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const totalPipeline = active.reduce((s, d) => s + d.amount, 0);
    const weightedForecast = active.reduce((s, d) => s + Math.round(d.amount * (d.probability / 100)), 0);
    const wonTotal = filteredDeals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.amount, 0);
    return { totalPipeline, weightedForecast, wonTotal, activeCount: active.length };
  }, [filteredDeals]);

  const stageAnalytics = useMemo(
    () =>
      STAGES.map((stage) => {
        const list = filteredDeals.filter((d) => d.stage === stage);
        return {
          stage,
          count: list.length,
          value: list.reduce((s, d) => s + d.amount, 0),
        };
      }),
    [filteredDeals]
  );

  const detailDeal = workspace.deals.find((d) => d.id === detailId) || null;

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      companyId: workspace.companies[0]?.id || '',
      contactId: workspace.contacts[0]?.id || '',
      amount: 600000,
      stage: 'Qualification',
      probability: 25,
      owner: owners[0] || 'Priya Nair',
      expectedCloseDate: '2026-12-30',
    });
    setFormOpen(true);
  };

  const openEdit = (d: Deal) => {
    setEditing(d);
    setForm({
      title: d.title,
      companyId: d.companyId,
      contactId: d.contactId,
      amount: d.amount,
      stage: d.stage,
      probability: d.probability,
      owner: d.owner,
      expectedCloseDate: d.expectedCloseDate,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const comp = workspace.companies.find((c) => c.id === form.companyId);
    const con = workspace.contacts.find((c) => c.id === form.contactId);
    const payload = {
      title: form.title.trim(),
      companyId: form.companyId,
      companyName: comp?.name || 'Direct Account',
      contactId: form.contactId,
      contactName: con?.name || 'Primary Contact',
      amount: Number(form.amount) || 0,
      stage: form.stage,
      probability: form.probability,
      owner: form.owner,
      expectedCloseDate: form.expectedCloseDate,
    };
    if (editing) updateDeal(editing.id, payload);
    else addDeal(payload);
    setFormOpen(false);
  };

  const moveDealStage = (deal: Deal, nextStage: DealStage) => {
    if (nextStage === 'Lost' && deal.stage !== 'Lost') {
      setLossModalDeal(deal);
      setLossReason('');
      return;
    }
    updateDeal(deal.id, { stage: nextStage, probability: STAGE_PROB[nextStage] });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Deals & Sales Pipeline"
        subtitle={`${metrics.activeCount} open opportunities · Weighted forecast ${formatINR(metrics.weightedForecast)}`}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" /> Kanban
              </button>
              <button
                type="button"
                onClick={() => setViewMode('analytics')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'analytics' ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Analytics
              </button>
            </div>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Create Deal
            </button>
          </div>
        }
      />

      {/* Pipeline Summary & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Active Pipeline Value</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{formatINR(metrics.totalPipeline)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Weighted Forecast</div>
          <div className="mt-1 font-display text-xl font-bold text-[#5146E5] tabular-nums">{formatINR(metrics.weightedForecast)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Closed Won</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-600 tabular-nums">{formatINR(metrics.wonTotal)}</div>
        </Card>
        <Card className="p-4 flex flex-col justify-center gap-2">
          <div className="flex items-center gap-2">
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="All">All Salespeople</option>
              {owners.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <input
              type="number"
              value={minVal}
              onChange={(e) => setMinVal(e.target.value)}
              placeholder="Min ₹"
              className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </Card>
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageDeals = filteredDeals.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((s, d) => s + d.amount, 0);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedId;
                  const deal = workspace.deals.find((d) => d.id === id);
                  if (deal && deal.stage !== stage) moveDealStage(deal, stage);
                  setDraggedId(null);
                }}
                className="w-[300px] shrink-0 bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col min-h-[520px]"
              >
                <div className="flex items-center justify-between px-1 mb-2.5">
                  <div>
                    <div className="text-xs font-bold text-[#182230] dark:text-white flex items-center gap-2">
                      <span>{stage}</span>
                      <span className="font-mono-num text-slate-400">{stageDeals.length}</span>
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">{formatINR(stageSum)}</div>
                  </div>
                  <StatusLabel label={`${STAGE_PROB[stage]}%`} tone={getToneForStatus(stage)} />
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto">
                  {stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedId(deal.id);
                        e.dataTransfer.setData('text/plain', deal.id);
                      }}
                      onClick={() => setDetailId(deal.id)}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 shadow-2xs hover:border-[#5146E5] cursor-grab active:cursor-grabbing transition-colors"
                    >
                      <div className="font-semibold text-sm text-[#182230] dark:text-white leading-snug">
                        {deal.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{deal.companyName}</div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="font-mono-num text-sm font-bold text-[#182230] dark:text-white">
                          {formatINR(deal.amount)}
                        </span>
                        <span className="text-xs font-mono-num text-slate-500">{deal.probability}% prob</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{deal.owner}</span>
                        <span className="font-mono-num">Close {formatDate(deal.expectedCloseDate)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="p-6">
          <h3 className="font-display text-base font-semibold mb-4">Pipeline Stage Value & Deal Count</h3>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageAnalytics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val: unknown) => formatINR(Number(val))} />
                <Bar dataKey="value" name="Stage Value" fill="#5146E5" radius={[6, 6, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Add/Edit Deal Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Deal' : 'Create New Deal'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Deal Title *</label>
              <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Company</label>
              <select className={inputCls} value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                {workspace.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Primary Contact</label>
              <select className={inputCls} value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>
                {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Amount (INR)</label>
              <input type="number" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Stage</label>
              <select
                className={inputCls}
                value={form.stage}
                onChange={(e) => {
                  const st = e.target.value as DealStage;
                  setForm({ ...form, stage: st, probability: STAGE_PROB[st] });
                }}
              >
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Probability (%)</label>
              <input type="number" min={0} max={100} className={inputCls} value={form.probability} onChange={(e) => setForm({ ...form, probability: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Expected Close Date</label>
              <input type="date" className={inputCls} value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Deal Owner</label>
              <select className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Deal</button>
          </div>
        </form>
      </Modal>

      {/* Deal Detail Drawer */}
      <Drawer
        open={!!detailDeal}
        onClose={() => setDetailId(null)}
        title={detailDeal?.title || ''}
        subtitle={detailDeal ? `${detailDeal.companyName} · ${detailDeal.contactName}` : ''}
      >
        {detailDeal && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <StatusLabel label={detailDeal.stage} tone={getToneForStatus(detailDeal.stage)} />
                <span className="font-mono-num text-base font-bold">{formatINR(detailDeal.amount)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateDeal(detailDeal.id, { stage: 'Won', probability: 100 })}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Won
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLossModalDeal(detailDeal);
                    setLossReason(detailDeal.lossReason || '');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Mark Lost
                </button>
                <button type="button" onClick={() => openEdit(detailDeal)} className={btnSecondaryCls}>
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!canPerform('delete')) {
                      addToast({ type: 'error', title: 'Restricted', description: 'Role cannot delete deals.' });
                      return;
                    }
                    setDeleteTarget(detailDeal);
                  }}
                  className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Move Stage</div>
              <div className="flex flex-wrap gap-1.5">
                {STAGES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => moveDealStage(detailDeal, st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                      detailDeal.stage === st
                        ? 'bg-[#5146E5] text-white border-[#5146E5]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {detailDeal.lossReason && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                <strong>Loss Reason:</strong> {detailDeal.lossReason}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><div className="text-xs text-slate-500">Probability</div><div className="font-mono-num font-semibold">{detailDeal.probability}%</div></div>
              <div><div className="text-xs text-slate-500">Expected Close</div><div className="font-mono-num">{formatDate(detailDeal.expectedCloseDate)}</div></div>
              <div><div className="text-xs text-slate-500">Owner</div><div>{detailDeal.owner}</div></div>
              <div><div className="text-xs text-slate-500">Primary Contact</div><div>{detailDeal.contactName}</div></div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h4 className="font-display text-sm font-semibold mb-2">Deal Notes</h4>
              <div className="flex gap-2 mb-3">
                <input className={inputCls} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add deal update..." />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteText.trim()) return;
                    addDealNote(detailDeal.id, noteText.trim());
                    setNoteText('');
                  }}
                  className={btnPrimaryCls}
                >
                  <Send className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {detailDeal.notes.map((n) => (
                <div key={n.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs mb-2">
                  <div>{n.text}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{n.author} · {formatDate(n.createdAt)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* Loss Reason Modal */}
      <Modal open={!!lossModalDeal} onClose={() => setLossModalDeal(null)} title="Mark Deal Lost" subtitle={lossModalDeal?.title}>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Loss Reason</label>
            <select
              className={inputCls}
              value={lossReason}
              onChange={(e) => setLossReason(e.target.value)}
            >
              <option value="">Select reason...</option>
              <option value="Pricing / Competitor discount">Pricing / Competitor discount</option>
              <option value="Credit terms mismatch">Credit terms mismatch</option>
              <option value="Project deferred or cancelled">Project deferred or cancelled</option>
              <option value="Delivery timeline constraints">Delivery timeline constraints</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLossModalDeal(null)} className={btnSecondaryCls}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (lossModalDeal) {
                  updateDeal(lossModalDeal.id, {
                    stage: 'Lost',
                    probability: 0,
                    lossReason: lossReason || 'Unspecified',
                  });
                }
                setLossModalDeal(null);
              }}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              Confirm Lost
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Deal"
        description={`Delete "${deleteTarget?.title}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteDeal(deleteTarget.id);
            setDetailId(null);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
