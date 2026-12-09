import React, { useState } from 'react';
import { Plus, Play, ArrowRight, Power, Trash2, Zap, GitBranch, CheckSquare } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { AutomationWorkflow } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  Modal,
  ConfirmDialog,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { formatDateTime } from '../utils/format';

const TEMPLATES = [
  {
    name: 'New lead → Assign salesperson → Create follow-up task',
    trigger: 'New lead created',
    condition: 'Estimated Value >= ₹5,00,000',
    action: 'Assign salesperson → Create follow-up task',
  },
  {
    name: 'Invoice overdue → Create reminder',
    trigger: 'Invoice becomes overdue',
    condition: 'Balance > ₹0',
    action: 'Create collection reminder task → Alert Accountant',
  },
  {
    name: 'Deal won → Create customer',
    trigger: 'Deal stage updated to Won',
    condition: 'Deal Amount > ₹1,00,000',
    action: 'Create customer onboarding record → Notify Operations',
  },
  {
    name: 'New website inquiry → Notify sales team',
    trigger: 'New website inquiry received',
    condition: 'Source = Website',
    action: 'Send instant notification to sales team',
  },
];

export const AutomationPage: React.FC = () => {
  const { workspace, addAutomation, toggleAutomation, runSimulatedAutomation, deleteAutomation } = useCRM();

  const [selectedId, setSelectedId] = useState<string>(workspace.automations[0]?.id || '');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AutomationWorkflow | null>(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    trigger: 'New lead created',
    condition: 'Estimated Value >= ₹5,00,000',
    action: 'Assign salesperson → Create follow-up task',
    enabled: true,
  });

  const activeWorkflow = workspace.automations.find((a) => a.id === selectedId) || workspace.automations[0] || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const created = addAutomation(form);
    setSelectedId(created.id);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflow Automation"
        subtitle="Visual trigger-condition-action pipelines with local simulation & execution history"
        actions={
          <button type="button" onClick={() => setFormOpen(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Create Workflow
          </button>
        }
      />

      <div className="px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-300">
        <strong>Simulated Workflow Engine:</strong> Triggering or testing a workflow records a simulated execution entry locally without calling external services.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Automation List */}
        <div className="lg:col-span-5 space-y-3">
          {workspace.automations.map((wf) => (
            <Card
              key={wf.id}
              className={`p-4 cursor-pointer transition-colors ${
                activeWorkflow?.id === wf.id ? 'border-[#5146E5] ring-1 ring-[#5146E5]' : 'hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div onClick={() => setSelectedId(wf.id)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm">{wf.name}</div>
                  <StatusLabel label={wf.enabled ? 'Enabled' : 'Paused'} tone={wf.enabled ? 'green' : 'neutral'} />
                </div>
                <p className="text-xs text-slate-500 mt-1">{wf.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono-num">{wf.runsCount} simulated runs</span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleAutomation(wf.id)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Power className="w-3 h-3" /> {wf.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(wf)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Visual Node Canvas & Execution History */}
        <Card className="lg:col-span-7 p-6 space-y-6">
          {!activeWorkflow ? (
            <div className="text-sm text-slate-400 text-center py-12">Select or create a workflow to inspect its visual nodes.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-lg font-bold">{activeWorkflow.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">Last simulated run: {activeWorkflow.lastRunAt === 'Never' ? 'Never' : formatDateTime(activeWorkflow.lastRunAt)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => runSimulatedAutomation(activeWorkflow.id)}
                  className={btnPrimaryCls}
                >
                  <Play className="w-4 h-4" /> Simulate Execution
                </button>
              </div>

              {/* Visual Connected Nodes */}
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="w-full md:flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5146E5] mb-1">
                      <Zap className="w-3.5 h-3.5" /> 1. Trigger
                    </div>
                    <div className="text-sm font-semibold">{activeWorkflow.trigger}</div>
                  </div>

                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0 rotate-90 md:rotate-0" />

                  <div className="w-full md:flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 mb-1">
                      <GitBranch className="w-3.5 h-3.5" /> 2. Condition
                    </div>
                    <div className="text-sm font-semibold">{activeWorkflow.condition}</div>
                  </div>

                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0 rotate-90 md:rotate-0" />

                  <div className="w-full md:flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 mb-1">
                      <CheckSquare className="w-3.5 h-3.5" /> 3. Action
                    </div>
                    <div className="text-sm font-semibold">{activeWorkflow.action}</div>
                  </div>
                </div>
              </div>

              {/* Execution History */}
              <div>
                <h4 className="font-display text-sm font-semibold mb-3">Simulated Execution History</h4>
                {activeWorkflow.executions.length === 0 ? (
                  <div className="text-xs text-slate-400">No simulated executions yet. Click "Simulate Execution" above to test.</div>
                ) : (
                  <div className="space-y-2">
                    {activeWorkflow.executions.map((ex) => (
                      <div key={ex.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold">{ex.triggerRecord}</div>
                          <div className="text-slate-500 mt-0.5">{ex.details}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <StatusLabel label={ex.result} tone="green" />
                          <div className="text-[11px] text-slate-400 font-mono-num mt-1">{formatDateTime(ex.timestamp)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create Workflow Automation">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelCls}>Quick-Start Template</label>
            <select
              className={inputCls}
              onChange={(e) => {
                const tpl = TEMPLATES[Number(e.target.value)];
                if (tpl) setForm({ ...form, name: tpl.name, trigger: tpl.trigger, condition: tpl.condition, action: tpl.action });
              }}
              defaultValue=""
            >
              <option value="" disabled>Choose a template...</option>
              {TEMPLATES.map((t, idx) => <option key={idx} value={idx}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Workflow Name *</label>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe what this workflow automates..." />
          </div>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className={labelCls}>Trigger Event</label>
              <input className={inputCls} value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Condition</label>
              <input className={inputCls} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Action Sequence</label>
              <input className={inputCls} value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            <span>Enable workflow immediately</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Create Workflow</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Workflow"
        description={`Delete workflow "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAutomation(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
