import React, { useState } from 'react';
import {
  Save,
  RotateCcw,
  Download,
  Plus,
  Trash2,
  Upload,
  Building2,
  ShieldAlert,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  PageHeader,
  Card,
  StatusLabel,
  inputCls,
  labelCls,
  btnPrimaryCls,
  btnSecondaryCls,
} from '../components/UI';
import { exportToCSV, formatDateTime, generateId } from '../utils/format';

const SECTIONS = [
  'Company profile & branding',
  'Business & tax registration',
  'Regional & currency',
  'Invoice & quotation settings',
  'Lead pipeline configuration',
  'Deal pipeline configuration',
  'Custom fields',
  'Employee access overview',
  'Notifications & email',
  'Security policy',
  'Data export & reset',
  'Audit logs',
  'Appearance & theme',
] as const;

type SettingSection = (typeof SECTIONS)[number];

const BRAND_COLORS = [
  { name: 'Indigo', hex: '#5146E5' },
  { name: 'Deep Navy', hex: '#1E293B' },
  { name: 'Emerald', hex: '#0F766E' },
  { name: 'Royal Blue', hex: '#1D4ED8' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Amber', hex: '#B45309' },
];

export const SettingsPage: React.FC = () => {
  const { company, activeRole, canPerform, updateSettings, resetDemoData, addToast } = useCRM();
  const [section, setSection] = useState<SettingSection>('Company profile & branding');
  const [local, setLocal] = useState(company.settings);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldModule, setNewFieldModule] = useState('Leads');

  const canEditSettings = canPerform('settings');

  React.useEffect(() => {
    setLocal(company.settings);
  }, [company.settings]);

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canEditSettings) {
      addToast({ type: 'error', title: 'Restricted', description: 'Only Company Owner or Administrator can modify company settings.' });
      return;
    }
    updateSettings(local);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      addToast({ type: 'error', title: 'File Too Large', description: 'Please upload a company logo under 1 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setLocal((prev) => ({ ...prev, logoDataUrl: dataUrl }));
      if (canEditSettings) {
        updateSettings({ logoDataUrl: dataUrl });
      }
    };
    reader.readAsDataURL(file);
  };

  const initials = (local.companyName || 'SC')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Company Settings"
        subtitle={`Configure ${company.settings.companyName} identity, tax registration, branding, invoicing, and system policies`}
        actions={
          canEditSettings ? (
            <button type="button" onClick={() => handleSave()} className={btnPrimaryCls}>
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          ) : null
        }
      />

      {!canEditSettings && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Read-only view: Company settings can only be modified by the Company Owner or Administrator.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nested Navigation */}
        <Card className="lg:col-span-3 p-2 h-fit">
          <div className="space-y-0.5">
            {SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSection(sec)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  section === sec
                    ? 'bg-[#5146E5] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </Card>

        {/* Settings Panel */}
        <Card className="lg:col-span-9 p-6">
          <h2 className="font-display text-lg font-semibold mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            {section}
          </h2>

          {section === 'Company profile & branding' && (
            <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
              {/* Logo Upload & Preview */}
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                {local.logoDataUrl ? (
                  <img
                    src={local.logoDataUrl}
                    alt={local.companyName}
                    className="w-16 h-16 rounded-xl object-cover bg-white border border-slate-200"
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-xl flex items-center justify-center font-display text-lg font-bold text-white shrink-0"
                    style={{ backgroundColor: local.brandColor || '#5146E5' }}
                  >
                    {initials}
                  </div>
                )}
                <div className="flex-1 min-w-[200px]">
                  <div className="text-sm font-semibold text-[#182230] dark:text-white flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#5146E5]" /> Company Logo
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shown in sidebar header, sign-in screen, quotations, and tax invoices.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <label className={`${btnSecondaryCls} cursor-pointer`}>
                      <Upload className="w-3.5 h-3.5" /> Upload Logo
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={!canEditSettings} />
                    </label>
                    {local.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocal({ ...local, logoDataUrl: undefined });
                          if (canEditSettings) updateSettings({ logoDataUrl: undefined });
                        }}
                        className="px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Company Legal / Display Name</label>
                  <input
                    className={inputCls}
                    value={local.companyName}
                    onChange={(e) => setLocal({ ...local, companyName: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Company Tagline</label>
                  <input
                    className={inputCls}
                    value={local.tagline}
                    onChange={(e) => setLocal({ ...local, tagline: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Official Website</label>
                  <input
                    className={inputCls}
                    value={local.website}
                    onChange={(e) => setLocal({ ...local, website: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Brand Accent Color</label>
                  <div className="flex items-center gap-2 mt-1">
                    {BRAND_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        disabled={!canEditSettings}
                        onClick={() => setLocal({ ...local, brandColor: c.hex })}
                        className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                          local.brandColor === c.hex ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={local.brandColor || '#5146E5'}
                      onChange={(e) => setLocal({ ...local, brandColor: e.target.value })}
                      disabled={!canEditSettings}
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </div>
                </div>
              </div>

              {canEditSettings && (
                <button type="submit" className={btnPrimaryCls}>Save Company Branding</button>
              )}
            </form>
          )}

          {section === 'Business & tax registration' && (
            <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Business Registration Type</label>
                  <select
                    className={inputCls}
                    value={local.registrationType}
                    onChange={(e) => setLocal({ ...local, registrationType: e.target.value })}
                    disabled={!canEditSettings}
                  >
                    <option value="Private Limited Company (CIN)">Private Limited Company (CIN)</option>
                    <option value="Limited Liability Partnership (LLPIN)">Limited Liability Partnership (LLPIN)</option>
                    <option value="Public Limited Company">Public Limited Company</option>
                    <option value="Proprietorship / Partnership">Proprietorship / Partnership</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Registration Number (CIN / LLPIN)</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.registrationNumber}
                    onChange={(e) => setLocal({ ...local, registrationNumber: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>GSTIN</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.gstin}
                    onChange={(e) => setLocal({ ...local, gstin: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>PAN</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.pan}
                    onChange={(e) => setLocal({ ...local, pan: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>MSME / Udyam Number</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.msmeNumber || ''}
                    onChange={(e) => setLocal({ ...local, msmeNumber: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Company Phone</label>
                  <input
                    className={inputCls}
                    value={local.phone}
                    onChange={(e) => setLocal({ ...local, phone: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Primary Company Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={local.email}
                    onChange={(e) => setLocal({ ...local, email: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Registered Office Address</label>
                  <input
                    className={inputCls}
                    value={local.address}
                    onChange={(e) => setLocal({ ...local, address: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>City</label>
                  <input
                    className={inputCls}
                    value={local.city}
                    onChange={(e) => setLocal({ ...local, city: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>State</label>
                    <input
                      className={inputCls}
                      value={local.state}
                      onChange={(e) => setLocal({ ...local, state: e.target.value })}
                      disabled={!canEditSettings}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>PIN Code</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={local.pincode}
                      onChange={(e) => setLocal({ ...local, pincode: e.target.value })}
                      disabled={!canEditSettings}
                    />
                  </div>
                </div>
              </div>
              {canEditSettings && (
                <button type="submit" className={btnPrimaryCls}>Save Business & Tax Details</button>
              )}
            </form>
          )}

          {section === 'Regional & currency' && (
            <form onSubmit={handleSave} className="space-y-4 max-w-xl">
              <div>
                <label className={labelCls}>Primary Currency</label>
                <select
                  className={inputCls}
                  value={local.currency}
                  onChange={(e) => setLocal({ ...local, currency: e.target.value as 'INR' | 'USD' | 'EUR' })}
                  disabled={!canEditSettings}
                >
                  <option value="INR">INR (₹) — Indian Rupee</option>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Company Timezone</label>
                <select
                  className={inputCls}
                  value={local.timezone}
                  onChange={(e) => setLocal({ ...local, timezone: e.target.value })}
                  disabled={!canEditSettings}
                >
                  <option value="Asia/Kolkata (IST, UTC+05:30)">Asia/Kolkata (IST, UTC+05:30)</option>
                  <option value="Asia/Dubai (GST, UTC+04:00)">Asia/Dubai (GST, UTC+04:00)</option>
                  <option value="Asia/Singapore (SGT, UTC+08:00)">Asia/Singapore (SGT, UTC+08:00)</option>
                  <option value="Europe/London (GMT/BST)">Europe/London (GMT/BST)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Fiscal Year Starts</label>
                <select
                  className={inputCls}
                  value={local.fiscalYearStart}
                  onChange={(e) => setLocal({ ...local, fiscalYearStart: e.target.value })}
                  disabled={!canEditSettings}
                >
                  <option value="April">April (India Financial Year)</option>
                  <option value="January">January (Calendar Year)</option>
                </select>
              </div>
              {canEditSettings && (
                <button type="submit" className={btnPrimaryCls}>Save Regional Settings</button>
              )}
            </form>
          )}

          {section === 'Invoice & quotation settings' && (
            <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Quotation Number Prefix</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.quotationPrefix}
                    onChange={(e) => setLocal({ ...local, quotationPrefix: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Default Quotation Validity (Days)</label>
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={local.quotationValidityDays}
                    onChange={(e) => setLocal({ ...local, quotationValidityDays: Number(e.target.value) })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Invoice Number Prefix</label>
                  <input
                    className={`${inputCls} font-mono`}
                    value={local.invoicePrefix}
                    onChange={(e) => setLocal({ ...local, invoicePrefix: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div>
                  <label className={labelCls}>Default Payment Terms (Days)</label>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={local.invoicePaymentTermsDays}
                    onChange={(e) => setLocal({ ...local, invoicePaymentTermsDays: Number(e.target.value) })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Default GST Tax Mode</label>
                  <select
                    className={inputCls}
                    value={local.defaultGstMode}
                    onChange={(e) => setLocal({ ...local, defaultGstMode: e.target.value as 'CGST_SGST' | 'IGST' })}
                    disabled={!canEditSettings}
                  >
                    <option value="CGST_SGST">Intra-state (CGST + SGST)</option>
                    <option value="IGST">Inter-state (IGST)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Default Quotation Terms & Conditions</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={local.defaultQuotationTerms}
                    onChange={(e) => setLocal({ ...local, defaultQuotationTerms: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Invoice Footer / Jurisdiction Note</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={local.invoiceFooterNote}
                    onChange={(e) => setLocal({ ...local, invoiceFooterNote: e.target.value })}
                    disabled={!canEditSettings}
                  />
                </div>
              </div>
              {canEditSettings && (
                <button type="submit" className={btnPrimaryCls}>Save Document Defaults</button>
              )}
            </form>
          )}

          {section === 'Lead pipeline configuration' && (
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs text-slate-500">Configured Lead Stages (comma separated):</p>
              <input
                className={inputCls}
                value={local.leadStages.join(', ')}
                onChange={(e) => setLocal({ ...local, leadStages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                disabled={!canEditSettings}
              />
              {canEditSettings && (
                <button type="button" onClick={() => handleSave()} className={btnPrimaryCls}>Save Lead Stages</button>
              )}
            </div>
          )}

          {section === 'Deal pipeline configuration' && (
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs text-slate-500">Configured Deal Pipeline Stages (comma separated):</p>
              <input
                className={inputCls}
                value={local.dealStages.join(', ')}
                onChange={(e) => setLocal({ ...local, dealStages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                disabled={!canEditSettings}
              />
              {canEditSettings && (
                <button type="button" onClick={() => handleSave()} className={btnPrimaryCls}>Save Deal Stages</button>
              )}
            </div>
          )}

          {section === 'Custom fields' && (
            <div className="space-y-4">
              {canEditSettings && (
                <div className="flex flex-wrap gap-2">
                  <select className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" value={newFieldModule} onChange={(e) => setNewFieldModule(e.target.value)}>
                    {['Leads', 'Contacts', 'Companies', 'Deals', 'Products'].map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <input className={`${inputCls} max-w-xs`} value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)} placeholder="New custom field label..." />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFieldLabel.trim()) return;
                      const updated = [...local.customFields, { id: generateId('CF'), module: newFieldModule, label: newFieldLabel.trim(), type: 'Text', required: false }];
                      setLocal({ ...local, customFields: updated });
                      updateSettings({ customFields: updated });
                      setNewFieldLabel('');
                    }}
                    className={btnPrimaryCls}
                  >
                    <Plus className="w-4 h-4" /> Add Field
                  </button>
                </div>
              )}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {local.customFields.map((cf) => (
                  <div key={cf.id} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold">{cf.label}</span>
                      <span className="text-slate-400 ml-2">({cf.module} · {cf.type})</span>
                    </div>
                    {canEditSettings && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = local.customFields.filter((f) => f.id !== cf.id);
                          setLocal({ ...local, customFields: updated });
                          updateSettings({ customFields: updated });
                        }}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'Employee access overview' && (
            <div className="space-y-3 text-sm">
              <p className="text-slate-600 dark:text-slate-300">
                Internal staff accounts: <strong>{company.team.length}</strong> · Current role: <StatusLabel label={activeRole} tone="indigo" />
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {company.team.map((m) => (
                  <div key={m.id} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{m.name}</div>
                      <div className="text-slate-500">{m.email} · {m.department}</div>
                    </div>
                    <StatusLabel label={m.role} tone="indigo" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'Notifications & email' && (
            <div className="space-y-3 max-w-lg text-sm">
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span>In-app deal & lead alerts</span>
                <input type="checkbox" checked={local.inAppAlerts} onChange={(e) => setLocal({ ...local, inAppAlerts: e.target.checked })} disabled={!canEditSettings} />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span>Email notifications</span>
                <input type="checkbox" checked={local.emailNotifications} onChange={(e) => setLocal({ ...local, emailNotifications: e.target.checked })} disabled={!canEditSettings} />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span>Weekly executive digest</span>
                <input type="checkbox" checked={local.weeklyDigest} onChange={(e) => setLocal({ ...local, weeklyDigest: e.target.checked })} disabled={!canEditSettings} />
              </label>
              {canEditSettings && (
                <button type="button" onClick={() => handleSave()} className={btnPrimaryCls}>Save Notification Defaults</button>
              )}
            </div>
          )}

          {section === 'Security policy' && (
            <div className="space-y-4 max-w-lg text-sm">
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span>Require 2FA for Administrator & Company Owner</span>
                <input type="checkbox" checked={local.twoFactorRequired} onChange={(e) => setLocal({ ...local, twoFactorRequired: e.target.checked })} disabled={!canEditSettings} />
              </label>
              <div>
                <label className={labelCls}>Session Idle Timeout (Minutes)</label>
                <input type="number" className={inputCls} value={local.sessionTimeoutMinutes} onChange={(e) => setLocal({ ...local, sessionTimeoutMinutes: Number(e.target.value) })} disabled={!canEditSettings} />
              </div>
              {canEditSettings && (
                <button type="button" onClick={() => handleSave()} className={btnPrimaryCls}>Save Security Policy</button>
              )}
            </div>
          )}

          {section === 'Data export & reset' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Export records from the {company.settings.companyName} database or restore the default company seed dataset.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    exportToCSV(
                      `skyline_leads_export.csv`,
                      ['Name', 'Company', 'Email', 'Status', 'Value'],
                      company.leads.map((l) => [l.name, l.company, l.email, l.status, l.estimatedValue])
                    );
                    addToast({ type: 'success', title: 'Company Leads Exported' });
                  }}
                  className={btnSecondaryCls}
                >
                  <Download className="w-4 h-4" /> Export Leads CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportToCSV(
                      `skyline_invoices_export.csv`,
                      ['Invoice #', 'Customer', 'Company', 'Grand Total', 'Paid', 'Status'],
                      company.invoices.map((i) => [i.invoiceNumber, i.customerName, i.companyName, i.grandTotal, i.paidAmount, i.status])
                    );
                    addToast({ type: 'success', title: 'Invoices Exported' });
                  }}
                  className={btnSecondaryCls}
                >
                  <Download className="w-4 h-4" /> Export Invoices CSV
                </button>
                {canEditSettings && (
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="px-4 py-2 text-sm font-medium rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset Company Database
                  </button>
                )}
              </div>
            </div>
          )}

          {section === 'Audit logs' && (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {company.auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold">{log.action} · <span className="text-[#5146E5]">{log.module}</span></div>
                    <div className="text-slate-500 mt-0.5">{log.details}</div>
                  </div>
                  <div className="text-right text-slate-400 shrink-0">
                    <div>{log.actor}</div>
                    <div className="font-mono-num">{formatDateTime(log.timestamp)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'Appearance & theme' && (
            <div className="space-y-4 max-w-lg text-sm">
              <div>
                <label className={labelCls}>Interface Theme</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['light', 'dark'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setLocal({ ...local, theme: mode });
                        updateSettings({ theme: mode });
                      }}
                      className={`p-3.5 rounded-xl border text-left capitalize font-semibold cursor-pointer ${
                        local.theme === mode ? 'border-[#5146E5] bg-indigo-50/70 dark:bg-indigo-950/40 text-[#5146E5]' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {mode} Mode
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span>Compact Table Density</span>
                <input
                  type="checkbox"
                  checked={local.compactDensity}
                  onChange={(e) => {
                    setLocal({ ...local, compactDensity: e.target.checked });
                    updateSettings({ compactDensity: e.target.checked });
                  }}
                />
              </label>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
