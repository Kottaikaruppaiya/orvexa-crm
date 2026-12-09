import React, { useState } from 'react';
import { Plug, Settings2, MessageSquare, Mail, CalendarDays, Globe, IndianRupee, CreditCard, Webhook, Sheet } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { IntegrationItem } from '../types/crm';
import { PageHeader, Card, StatusLabel, Modal, inputCls, labelCls, btnPrimaryCls, btnSecondaryCls } from '../components/UI';

function getIcon(name: string) {
  if (name.includes('WhatsApp')) return <MessageSquare className="w-5 h-5 text-emerald-600" />;
  if (name.includes('Gmail')) return <Mail className="w-5 h-5 text-red-500" />;
  if (name.includes('Calendar')) return <CalendarDays className="w-5 h-5 text-[#5146E5]" />;
  if (name.includes('Website')) return <Globe className="w-5 h-5 text-sky-600" />;
  if (name.includes('Razorpay')) return <IndianRupee className="w-5 h-5 text-blue-600" />;
  if (name.includes('Stripe')) return <CreditCard className="w-5 h-5 text-violet-600" />;
  if (name.includes('SMS')) return <MessageSquare className="w-5 h-5 text-amber-600" />;
  if (name.includes('Webhooks')) return <Webhook className="w-5 h-5 text-slate-700 dark:text-slate-200" />;
  if (name.includes('Sheets')) return <Sheet className="w-5 h-5 text-emerald-700" />;
  return <Plug className="w-5 h-5 text-[#5146E5]" />;
}

export const IntegrationsPage: React.FC = () => {
  const { workspace, toggleIntegration } = useCRM();
  const [configItem, setConfigItem] = useState<IntegrationItem | null>(null);
  const [configNote, setConfigNote] = useState('');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integrations Marketplace"
        subtitle="Explore simulated connectors for messaging, payments, forms, and spreadsheets"
      />

      <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
        <strong>Simulated Connection States:</strong> These integration cards demonstrate workspace configuration flows locally. No real third-party OAuth tokens or external APIs are connected.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {workspace.integrations.map((intg) => (
          <Card key={intg.id} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  {getIcon(intg.name)}
                </div>
                <StatusLabel
                  label={intg.connected ? 'Simulated Active' : 'Not Connected'}
                  tone={intg.connected ? 'green' : 'neutral'}
                />
              </div>
              <h3 className="mt-3.5 font-display text-base font-semibold">{intg.name}</h3>
              <div className="text-xs text-slate-400">{intg.category}</div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{intg.description}</p>
              {intg.connected && intg.configNote && (
                <div className="mt-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-500 font-mono-num">
                  {intg.configNote}
                </div>
              )}
            </div>

            <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfigItem(intg);
                  setConfigNote(intg.configNote || 'Demo Sandbox Mode');
                }}
                className={btnSecondaryCls}
              >
                <Settings2 className="w-3.5 h-3.5" /> Configure
              </button>
              <button
                type="button"
                onClick={() => toggleIntegration(intg.id)}
                className={intg.connected ? btnSecondaryCls : btnPrimaryCls}
              >
                {intg.connected ? 'Disconnect' : 'Connect (Demo)'}
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!configItem} onClose={() => setConfigItem(null)} title={`Configure ${configItem?.name || ''} (Simulated)`}>
        {configItem && (
          <div className="space-y-4">
            <div>
              <label className={labelCls}>Demo Configuration Label / Endpoint</label>
              <input className={inputCls} value={configNote} onChange={(e) => setConfigNote(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfigItem(null)} className={btnSecondaryCls}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  if (!configItem.connected) toggleIntegration(configItem.id, configNote);
                  else {
                    toggleIntegration(configItem.id, configNote);
                    toggleIntegration(configItem.id, configNote);
                  }
                  setConfigItem(null);
                }}
                className={btnPrimaryCls}
              >
                Save Demo Config
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
