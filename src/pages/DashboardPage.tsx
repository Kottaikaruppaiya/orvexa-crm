import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import {
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Users,
  Target,
  Briefcase,
  IndianRupee,
  TrendingUp,
  Percent,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Card, PageHeader, StatusLabel, getToneForStatus, btnSecondaryCls, btnPrimaryCls } from '../components/UI';
import { formatINR, formatIndianNumber, formatDate } from '../utils/format';

type DateRange = '7d' | '30d' | '90d' | 'year';

const SOURCE_COLORS = ['#5146E5', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#64748B'];

export const DashboardPage: React.FC = () => {
  const { company, canAccess, canPerform, setQuickCreateModal, updateTask } = useCRM();
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRange>('30d');

  const workspace = company;
  const canCreate = canPerform('create');

  // Reactive single-company executive metrics
  const metrics = useMemo(() => {
    const scaleFactor = dateRange === '7d' ? 0.28 : dateRange === '30d' ? 1 : dateRange === '90d' ? 2.6 : 8.4;
    const openDealsList = workspace.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const livePipelineSum = openDealsList.reduce((acc, d) => acc + d.amount, 0);
    const liveWonSum = workspace.deals.filter((d) => d.stage === 'Won').reduce((acc, d) => acc + d.amount, 0);

    const leadDelta = workspace.leads.length - 26;
    const contactDelta = workspace.contacts.length - 22;
    const openDealDelta = openDealsList.length - 11;
    const basePipelineDelta = livePipelineSum - 6105000;
    return {
      totalLeads: Math.round((1284 + leadDelta) * (dateRange === '30d' ? 1 : dateRange === '7d' ? 0.25 : dateRange === '90d' ? 2.4 : 4.2)),
      activeCustomers: 846 + contactDelta,
      openDeals: (dateRange === '30d' ? 126 : Math.max(12, Math.round(126 * scaleFactor * 0.45))) + openDealDelta,
      pipelineValue: Math.max(0, (dateRange === '30d' ? 4850000 : Math.round(4850000 * scaleFactor * 0.85)) + basePipelineDelta),
      revenueMonth: Math.round((1280000 + (liveWonSum - 2265000)) * (dateRange === '30d' ? 1 : dateRange === '7d' ? 0.32 : dateRange === '90d' ? 2.8 : 9.6)),
      conversionRate: Number((24.8 + (workspace.leads.filter((l) => l.status === 'Converted').length - 2) * 0.6).toFixed(1)),
    };
  }, [workspace, dateRange]);

  const revenueSeries = useMemo(() => {
    const mult = dateRange === '7d' ? 0.35 : dateRange === '30d' ? 1 : dateRange === '90d' ? 1.15 : 1.3;
    return [
      { month: 'Jul', revenue: Math.round(890000 * mult), target: 900000 },
      { month: 'Aug', revenue: Math.round(1040000 * mult), target: 950000 },
      { month: 'Sep', revenue: Math.round(980000 * mult), target: 1050000 },
      { month: 'Oct', revenue: Math.round(1150000 * mult), target: 1100000 },
      { month: 'Nov', revenue: Math.round(1190000 * mult), target: 1150000 },
      { month: 'Dec', revenue: Math.round(1280000 * mult), target: 1250000 },
    ];
  }, [dateRange]);

  const pipelineBreakdown = useMemo(() => {
    const stages = ['Qualification', 'Discovery', 'Proposal', 'Negotiation', 'Won'] as const;
    return stages.map((stage) => {
      const items = workspace.deals.filter((d) => d.stage === stage);
      return {
        stage,
        count: items.length,
        value: items.reduce((s, d) => s + d.amount, 0),
      };
    });
  }, [workspace.deals]);

  const leadSourcesData = useMemo(() => {
    const map: Record<string, number> = {};
    workspace.leads.forEach((l) => {
      map[l.source] = (map[l.source] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [workspace.leads]);

  const topPerformers = useMemo(() => {
    return [...workspace.team]
      .filter((m) => m.achievedRevenue > 0)
      .sort((a, b) => b.achievedRevenue - a.achievedRevenue)
      .slice(0, 5);
  }, [workspace.team]);

  const upcomingTasks = useMemo(() => {
    return workspace.tasks
      .filter((t) => t.status !== 'Completed')
      .slice(0, 5);
  }, [workspace.tasks]);

  const recentDeals = workspace.deals.slice(0, 5);

  const kpiCards = [
    { label: 'Total Leads', value: formatIndianNumber(metrics.totalLeads), delta: '+14.2%', icon: <Target className="w-4 h-4 text-[#5146E5]" /> },
    { label: 'Active Customers', value: formatIndianNumber(metrics.activeCustomers), delta: '+8.4%', icon: <Users className="w-4 h-4 text-violet-600" /> },
    { label: 'Open Deals', value: formatIndianNumber(metrics.openDeals), delta: '+6.1%', icon: <Briefcase className="w-4 h-4 text-sky-600" /> },
    { label: 'Pipeline Value', value: formatINR(metrics.pipelineValue), delta: '+18.5%', icon: <TrendingUp className="w-4 h-4 text-emerald-600" /> },
    { label: 'Revenue This Month', value: formatINR(metrics.revenueMonth), delta: '+11.8%', icon: <IndianRupee className="w-4 h-4 text-[#5146E5]" /> },
    { label: 'Conversion Rate', value: `${metrics.conversionRate}%`, delta: '+2.3%', icon: <Percent className="w-4 h-4 text-emerald-600" /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${workspace.settings.companyName} Executive Overview`}
        subtitle="Company commercial pipeline, revenue performance, and operational priorities"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(
                [
                  { id: '7d', label: '7 days' },
                  { id: '30d', label: '30 days' },
                  { id: '90d', label: '90 days' },
                  { id: 'year', label: 'This year' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDateRange(r.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    dateRange === r.id
                      ? 'bg-[#5146E5] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#182230] dark:hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* Quick Actions Bar */}
      {canCreate && (
        <div className="flex flex-wrap items-center gap-2.5">
          {canAccess('leads') && (
            <button type="button" onClick={() => setQuickCreateModal('lead')} className={btnPrimaryCls}>
              <Plus className="w-3.5 h-3.5" /> Add Lead
            </button>
          )}
          {canAccess('contacts') && (
            <button type="button" onClick={() => setQuickCreateModal('contact')} className={btnSecondaryCls}>
              <Plus className="w-3.5 h-3.5" /> Add Contact
            </button>
          )}
          {canAccess('deals') && (
            <button type="button" onClick={() => setQuickCreateModal('deal')} className={btnSecondaryCls}>
              <Plus className="w-3.5 h-3.5" /> Create Deal
            </button>
          )}
          {canAccess('tasks') && (
            <button type="button" onClick={() => setQuickCreateModal('task')} className={btnSecondaryCls}>
              <Plus className="w-3.5 h-3.5" /> Create Task
            </button>
          )}
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</span>
              <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <div className="mt-2.5 font-display text-xl font-bold text-[#182230] dark:text-white tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
              {kpi.delta} <span className="text-slate-400 font-normal">vs prior period</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
                Revenue Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly closed revenue vs target (INR)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs font-medium text-[#5146E5] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Full Report <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5146E5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#5146E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: unknown) => formatINR(Number(val))}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#5146E5" strokeWidth={2.5} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="target" name="Target" stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="4 4" fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Lead Sources Donut */}
        <Card className="p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
              Lead Sources
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Channel mix across {workspace.leads.length} active records
            </p>
          </div>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={leadSourcesData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {leadSourcesData.map((_, idx) => (
                    <Cell key={idx} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {leadSourcesData.map((s, idx) => (
              <div key={s.name} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                  <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }} />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="font-mono-num font-semibold text-[#182230] dark:text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Pipeline Funnel & Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
                Sales Pipeline Stage Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active deal distribution and total value per stage
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/deals')}
              className="text-xs font-medium text-[#5146E5] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Open Kanban <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineBreakdown} margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: unknown) => formatINR(Number(val))}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="value" name="Stage Value" fill="#5146E5" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Top Performing Employees */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
                Top Performing Team
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Achieved revenue vs monthly quota</p>
            </div>
            {canAccess('employees') && (
              <button
                type="button"
                onClick={() => navigate('/employees')}
                className="text-xs font-medium text-[#5146E5] hover:underline cursor-pointer"
              >
                Directory
              </button>
            )}
          </div>
          <div className="space-y-3.5">
            {topPerformers.map((emp) => {
              const pct = Math.min(100, Math.round((emp.achievedRevenue / emp.monthlyTarget) * 100));
              return (
                <div key={emp.id}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#182230] dark:text-white">{emp.name}</span>
                    <span className="font-mono-num text-slate-600 dark:text-slate-300">
                      {formatINR(emp.achievedRevenue)} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#5146E5] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Recent Deals, Upcoming Tasks, Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Deals Table */}
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
              Recent Deals
            </h2>
            <button
              type="button"
              onClick={() => navigate('/deals')}
              className="text-xs font-medium text-[#5146E5] hover:underline cursor-pointer"
            >
              View Pipeline
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Deal</th>
                  <th className="py-2.5 px-4">Stage</th>
                  <th className="py-2.5 px-4">Owner</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {recentDeals.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => navigate('/deals')}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#182230] dark:text-white">{d.title}</div>
                      <div className="text-xs text-slate-500">{d.companyName}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusLabel label={d.stage} tone={getToneForStatus(d.stage)} />
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300">{d.owner}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#182230] dark:text-white">
                      {formatINR(d.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Upcoming Tasks & Activities */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white">
                Upcoming Tasks
              </h2>
              <button
                type="button"
                onClick={() => navigate('/tasks')}
                className="text-xs font-medium text-[#5146E5] hover:underline cursor-pointer"
              >
                All Tasks
              </button>
            </div>
            <div className="space-y-2.5">
              {upcomingTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => updateTask(t.id, { status: 'Completed' })}
                    title="Mark complete"
                    className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer"
                  >
                    {t.status === 'Completed' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Circle className="w-4 h-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#182230] dark:text-white truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {t.type} · Due {formatDate(t.dueDate)} · {t.assignee}
                    </div>
                  </div>
                  <StatusLabel label={t.priority} tone={getToneForStatus(t.priority)} />
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-[#182230] dark:text-white mb-3">
              Recent Activities
            </h2>
            <div className="space-y-3">
              {workspace.activities.slice(0, 4).map((act) => (
                <div key={act.id} className="text-xs border-b last:border-0 border-slate-100 dark:border-slate-800 pb-2.5 last:pb-0">
                  <div className="font-semibold text-[#182230] dark:text-white">{act.title}</div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5">{act.description}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {act.actor} · {formatDate(act.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
