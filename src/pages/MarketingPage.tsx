import React, { useMemo, useState } from 'react';
import { Plus, Megaphone, Trash2, Eye } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useCRM } from '../context/CRMContext';
import { Campaign, CampaignStatus, CampaignType } from '../types/crm';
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

const TYPES: CampaignType[] = ['Email', 'WhatsApp', 'SMS', 'Social Media'];
const STATUSES: CampaignStatus[] = ['Draft', 'Scheduled', 'Active', 'Completed'];

export const MarketingPage: React.FC = () => {
  const { workspace, addCampaign, updateCampaign, deleteCampaign } = useCRM();

  const [typeFilter, setTypeFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [detailCampaign, setDetailCampaign] = useState<Campaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);

  const [form, setForm] = useState({
    name: '',
    type: 'Email' as CampaignType,
    status: 'Scheduled' as CampaignStatus,
    segment: 'Commercial Builders',
    budget: 100000,
    spent: 0,
    audienceCount: 1000,
    leadsGenerated: 0,
    conversionRate: 0,
    startDate: '2026-12-15',
    endDate: '2027-01-15',
    owner: workspace.team[0]?.name || 'Karthik Reddy',
    description: '',
  });

  const filtered = useMemo(
    () => workspace.campaigns.filter((c) => typeFilter === 'All' || c.type === typeFilter),
    [workspace.campaigns, typeFilter]
  );

  const totals = useMemo(() => {
    const budget = workspace.campaigns.reduce((s, c) => s + c.budget, 0);
    const leads = workspace.campaigns.reduce((s, c) => s + c.leadsGenerated, 0);
    const avgConv = workspace.campaigns.length
      ? (workspace.campaigns.reduce((s, c) => s + c.conversionRate, 0) / workspace.campaigns.length).toFixed(1)
      : '0';
    return { budget, leads, avgConv };
  }, [workspace.campaigns]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addCampaign(form);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marketing Campaigns"
        subtitle="Plan multi-channel outreach and track simulated lead attribution"
        actions={
          <button type="button" onClick={() => setFormOpen(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Create Campaign
          </button>
        }
      />

      <div className="px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-300">
        <strong>Simulated Campaign Delivery:</strong> No live emails, WhatsApp broadcasts, or SMS messages are dispatched externally in this demo.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Campaign Budget</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{formatINR(totals.budget)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Leads Attributed (Demo)</div>
          <div className="mt-1 font-display text-xl font-bold text-[#5146E5] tabular-nums">{formatIndianNumber(totals.leads)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Avg Conversion Rate</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-600 tabular-nums">{totals.avgConv}%</div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-display text-base font-semibold">Campaign Lead Generation</h3>
          <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {['All', ...TYPES].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  typeFilter === t ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filtered}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v: string) => v.slice(0, 14) + '…'} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="leadsGenerated" name="Leads Generated" fill="#5146E5" radius={[6, 6, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-3">Channel</th>
                <th className="py-3 px-3">Segment</th>
                <th className="py-3 px-3 text-right">Budget</th>
                <th className="py-3 px-3 text-right">Leads</th>
                <th className="py-3 px-3 text-right">Conv %</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => setDetailCampaign(c)} className="font-semibold hover:text-[#5146E5] text-left cursor-pointer">
                      {c.name}
                    </button>
                    <div className="text-xs text-slate-500">{formatDate(c.startDate)} – {formatDate(c.endDate)}</div>
                  </td>
                  <td className="py-3 px-3 text-xs">{c.type}</td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{c.segment}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">{formatINR(c.budget)}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold">{c.leadsGenerated}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">{c.conversionRate}%</td>
                  <td className="py-3 px-3"><StatusLabel label={c.status} tone={getToneForStatus(c.status)} /></td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setDetailCampaign(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Marketing Campaign (Simulated)">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelCls}>Campaign Name *</label>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CampaignType })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Target Segment</label>
              <input className={inputCls} value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Budget (INR)</label>
              <input type="number" className={inputCls} value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Start Date</label>
              <input type="date" className={inputCls} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>End Date</label>
              <input type="date" className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}><Megaphone className="w-4 h-4" /> Save Campaign</button>
          </div>
        </form>
      </Modal>

      <Drawer open={!!detailCampaign} onClose={() => setDetailCampaign(null)} title={detailCampaign?.name || ''} subtitle={detailCampaign ? `${detailCampaign.type} · ${detailCampaign.segment}` : ''}>
        {detailCampaign && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <StatusLabel label={detailCampaign.status} tone={getToneForStatus(detailCampaign.status)} />
              <select
                value={detailCampaign.status}
                onChange={(e) => {
                  const st = e.target.value as CampaignStatus;
                  updateCampaign(detailCampaign.id, { status: st });
                  setDetailCampaign({ ...detailCampaign, status: st });
                }}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <p className="text-slate-600 dark:text-slate-300">{detailCampaign.description}</p>
            <div className="grid grid-cols-2 gap-4">
              <div><div className="text-xs text-slate-500">Audience Size</div><div className="font-mono-num font-semibold">{formatIndianNumber(detailCampaign.audienceCount)}</div></div>
              <div><div className="text-xs text-slate-500">Budget / Spent</div><div className="font-mono-num font-semibold">{formatINR(detailCampaign.spent)} / {formatINR(detailCampaign.budget)}</div></div>
              <div><div className="text-xs text-slate-500">Leads Generated</div><div className="font-mono-num font-semibold">{detailCampaign.leadsGenerated}</div></div>
              <div><div className="text-xs text-slate-500">Conversion Rate</div><div className="font-mono-num font-semibold">{detailCampaign.conversionRate}%</div></div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Campaign"
        description={`Delete "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCampaign(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
