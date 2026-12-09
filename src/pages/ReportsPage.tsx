import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useCRM } from '../context/CRMContext';
import { PageHeader, Card, btnSecondaryCls } from '../components/UI';
import { formatINR, formatIndianNumber, exportToCSV } from '../utils/format';

const TABS = [
  'Sales Performance',
  'Revenue Reports',
  'Lead Conversion',
  'Pipeline Analysis',
  'Customer Growth',
  'Employee Performance',
  'Campaign Performance',
  'Payment Collection',
] as const;

type ReportTab = (typeof TABS)[number];

export const ReportsPage: React.FC = () => {
  const { workspace, addToast } = useCRM();
  const [activeTab, setActiveTab] = useState<ReportTab>('Sales Performance');
  const [period, setPeriod] = useState<'30d' | '90d' | 'year'>('90d');

  const chartData = useMemo(() => {
    const mult = period === '30d' ? 0.45 : period === '90d' ? 1 : 2.2;
    if (activeTab === 'Sales Performance' || activeTab === 'Revenue Reports') {
      return [
        { label: 'Jul', value: Math.round(890000 * mult), secondary: Math.round(740000 * mult) },
        { label: 'Aug', value: Math.round(1040000 * mult), secondary: Math.round(880000 * mult) },
        { label: 'Sep', value: Math.round(980000 * mult), secondary: Math.round(910000 * mult) },
        { label: 'Oct', value: Math.round(1150000 * mult), secondary: Math.round(1020000 * mult) },
        { label: 'Nov', value: Math.round(1190000 * mult), secondary: Math.round(1120000 * mult) },
        { label: 'Dec', value: Math.round(1280000 * mult), secondary: Math.round(1200000 * mult) },
      ];
    }
    if (activeTab === 'Lead Conversion') {
      const stages = ['New', 'Contacted', 'Interested', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted'];
      return stages.map((st) => ({
        label: st,
        value: workspace.leads.filter((l) => l.status === st).length,
      }));
    }
    if (activeTab === 'Pipeline Analysis') {
      const stages = ['Qualification', 'Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost'];
      return stages.map((st) => ({
        label: st,
        value: workspace.deals.filter((d) => d.stage === st).reduce((s, d) => s + d.amount, 0),
      }));
    }
    if (activeTab === 'Customer Growth') {
      return [
        { label: 'Jul', value: 14 },
        { label: 'Aug', value: 19 },
        { label: 'Sep', value: 23 },
        { label: 'Oct', value: 28 },
        { label: 'Nov', value: 34 },
        { label: 'Dec', value: workspace.contacts.length + 18 },
      ];
    }
    if (activeTab === 'Employee Performance') {
      return workspace.team.map((m) => ({
        label: m.name.split(' ')[0],
        value: m.achievedRevenue,
        secondary: m.monthlyTarget,
      }));
    }
    if (activeTab === 'Campaign Performance') {
      return workspace.campaigns.map((c) => ({
        label: c.name.slice(0, 14),
        value: c.leadsGenerated,
      }));
    }
    // Payment Collection
    return workspace.invoices.map((inv) => ({
      label: inv.invoiceNumber,
      value: inv.paidAmount,
      secondary: inv.grandTotal,
    }));
  }, [activeTab, period, workspace]);

  const isCurrency = ['Sales Performance', 'Revenue Reports', 'Pipeline Analysis', 'Employee Performance', 'Payment Collection'].includes(activeTab);

  const handleExport = () => {
    exportToCSV(
      `${workspace.id}_${activeTab.toLowerCase().replace(/\s+/g, '_')}.csv`,
      ['Label', 'Primary Value'],
      chartData.map((r) => [r.label, r.value])
    );
    addToast({ type: 'success', title: 'Report Exported', description: `${activeTab} exported to CSV.` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle={`Cross-module business intelligence for ${workspace.name}`}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as '30d' | '90d' | 'year')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="year">This Financial Year</option>
            </select>
            <button type="button" onClick={handleExport} className={btnSecondaryCls}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === t ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Deals Won</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">
            {formatINR(workspace.deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.amount, 0))}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Invoices Collected</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-600 tabular-nums">
            {formatINR(workspace.invoices.reduce((s, i) => s + i.paidAmount, 0))}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Active Leads Pool</div>
          <div className="mt-1 font-display text-xl font-bold text-[#5146E5] tabular-nums">
            {formatIndianNumber(workspace.leads.length)}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-display text-base font-semibold mb-4">{activeTab} Trend</h3>
        <div className="h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeTab === 'Revenue Reports' || activeTab === 'Customer Growth' ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tickFormatter={(v) => (isCurrency ? `₹${(v / 100000).toFixed(1)}L` : String(v))}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <Tooltip formatter={(v: unknown) => (isCurrency ? formatINR(Number(v)) : String(v))} />
                <Line type="monotone" dataKey="value" name={activeTab} stroke="#5146E5" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tickFormatter={(v) => (isCurrency ? `₹${(v / 100000).toFixed(1)}L` : String(v))}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <Tooltip formatter={(v: unknown) => (isCurrency ? formatINR(Number(v)) : String(v))} />
                <Bar dataKey="value" name={activeTab} fill="#5146E5" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-semibold">
          Breakdown Table — {activeTab}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">Segment / Period</th>
                <th className="py-2.5 px-4 text-right">Metric</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {chartData.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-4 font-medium">{row.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono-num font-semibold">
                    {isCurrency ? formatINR(row.value) : formatIndianNumber(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
