import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { PageHeader, Card, StatusLabel, getToneForStatus, btnSecondaryCls } from '../components/UI';
import { formatDateTime } from '../utils/format';

const TYPES = ['All', 'Lead', 'Payment', 'Task', 'Deal', 'Support'] as const;

export const NotificationsPage: React.FC = () => {
  const { workspace, markNotificationRead, markAllNotificationsRead } = useCRM();
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState<string>('All');

  const filtered = useMemo(
    () => workspace.notifications.filter((n) => typeFilter === 'All' || n.type === typeFilter),
    [workspace.notifications, typeFilter]
  );

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCount} unread alerts across leads, billing, tasks, deals, and support`}
        actions={
          <div className="flex items-center gap-2">
            <button type="button" onClick={markAllNotificationsRead} className={btnSecondaryCls}>
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
            <button type="button" onClick={() => navigate('/settings')} className={btnSecondaryCls}>
              <Settings className="w-4 h-4" /> Preferences
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              typeFilter === t ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <Card className="divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {filtered.map((n) => (
          <div
            key={n.id}
            onClick={() => {
              markNotificationRead(n.id);
              navigate(n.targetRoute);
            }}
            className={`p-4 flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors ${
              !n.read ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <Bell className={`w-4 h-4 ${!n.read ? 'text-[#5146E5]' : 'text-slate-400'}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${!n.read ? 'font-bold text-[#182230] dark:text-white' : 'font-medium text-slate-700 dark:text-slate-200'}`}>
                    {n.title}
                  </span>
                  <StatusLabel label={n.type} tone={getToneForStatus(n.type === 'Support' ? 'Urgent' : n.type === 'Payment' ? 'Paid' : 'Proposal')} />
                  {!n.read && <StatusLabel label="Unread" tone="indigo" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.message}</p>
              </div>
            </div>
            <span className="text-[11px] font-mono-num text-slate-400 shrink-0">{formatDateTime(n.timestamp)}</span>
          </div>
        ))}
      </Card>
    </div>
  );
};
