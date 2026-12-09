import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Copy,
  Printer,
  FileCheck2,
  Edit3,
  Trash2,
  Eye,
  Download,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { LineItem, Quotation, QuotationStatus } from '../types/crm';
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
import { formatINR, formatDate, generateId } from '../utils/format';

const STATUSES: QuotationStatus[] = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'];

function computeTotals(items: LineItem[]) {
  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  items.forEach((it) => {
    const gross = it.quantity * it.unitPrice;
    const disc = gross * (it.discountPercent / 100);
    const taxable = gross - disc;
    const tax = taxable * (it.taxRate / 100);
    subtotal += gross;
    discountTotal += disc;
    taxTotal += tax;
  });
  return {
    subtotal: Math.round(subtotal),
    discountTotal: Math.round(discountTotal),
    taxTotal: Math.round(taxTotal),
    totalAmount: Math.round(subtotal - discountTotal + taxTotal),
  };
}

export const QuotationsPage: React.FC = () => {
  const {
    workspace,
    canPerform,
    addQuotation,
    updateQuotation,
    deleteQuotation,
    duplicateQuotation,
    convertQuotationToInvoice,
    addToast,
  } = useCRM();
  const navigate = useNavigate();
  const canCreate = canPerform('create');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Quotation | null>(null);
  const [previewQuotation, setPreviewQuotation] = useState<Quotation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Quotation | null>(null);

  const [form, setForm] = useState({
    quotationNumber: '',
    customerId: workspace.contacts[0]?.id || '',
    date: '2026-12-09',
    validUntil: '2027-01-08',
    gstType: workspace.settings.defaultGstMode || ('CGST_SGST' as 'CGST_SGST' | 'IGST'),
    status: 'Draft' as QuotationStatus,
    terms: workspace.settings.defaultQuotationTerms || 'Delivery within 7 business days of PO. 30% advance, 70% within 15 days.',
    items: [] as LineItem[],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.quotations.filter((qt) => {
      if (q && !`${qt.quotationNumber} ${qt.customerName} ${qt.companyName}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'All' && qt.status !== statusFilter) return false;
      return true;
    });
  }, [workspace.quotations, search, statusFilter]);

  const openAdd = () => {
    if (!canCreate) {
      addToast({ type: 'error', title: 'Read-Only Access', description: 'Your role cannot create quotations.' });
      return;
    }
    setEditing(null);
    const firstProd = workspace.products[0];
    const prefix = workspace.settings.quotationPrefix || 'QTN-2026-';
    const validityDays = workspace.settings.quotationValidityDays || 30;
    const validUntil = new Date(new Date('2026-12-09').getTime() + validityDays * 86400000).toISOString().split('T')[0];
    setForm({
      quotationNumber: `${prefix}${String(workspace.quotations.length + 51).padStart(3, '0')}`,
      customerId: workspace.contacts[0]?.id || '',
      date: '2026-12-09',
      validUntil,
      gstType: workspace.settings.defaultGstMode || 'CGST_SGST',
      status: 'Draft',
      terms: workspace.settings.defaultQuotationTerms || 'Delivery within 7 business days of PO. 30% advance, 70% within 15 days.',
      items: firstProd
        ? [{ id: generateId('QL'), productId: firstProd.id, productName: firstProd.name, description: firstProd.description, quantity: 5, unitPrice: firstProd.price, discountPercent: 0, taxRate: firstProd.taxRate }]
        : [],
    });
    setFormOpen(true);
  };

  const openEdit = (qt: Quotation) => {
    setEditing(qt);
    setForm({
      quotationNumber: qt.quotationNumber,
      customerId: qt.customerId,
      date: qt.date,
      validUntil: qt.validUntil,
      gstType: qt.gstType,
      status: qt.status,
      terms: qt.terms,
      items: structuredClone(qt.items),
    });
    setFormOpen(true);
  };

  const addLineItem = () => {
    const prod = workspace.products[0];
    if (!prod) return;
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: generateId('QL'), productId: prod.id, productName: prod.name, description: '', quantity: 1, unitPrice: prod.price, discountPercent: 0, taxRate: prod.taxRate },
      ],
    }));
  };

  const updateLine = (idx: number, patch: Partial<LineItem>) => {
    setForm((prev) => {
      const next = [...prev.items];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, items: next };
    });
  };

  const liveTotals = useMemo(() => computeTotals(form.items), [form.items]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.items.length === 0) return;
    const contact = workspace.contacts.find((c) => c.id === form.customerId) || workspace.contacts[0];
    const payload = {
      quotationNumber: form.quotationNumber,
      customerId: contact?.id || 'CON-1',
      customerName: contact?.name || 'Customer',
      companyId: contact?.companyId || 'COMP-1',
      companyName: contact?.companyName || workspace.name,
      date: form.date,
      validUntil: form.validUntil,
      items: form.items,
      gstType: form.gstType,
      ...liveTotals,
      terms: form.terms,
      status: form.status,
      owner: workspace.settings.personalName || 'Priya Nair',
    };
    if (editing) updateQuotation(editing.id, payload);
    else addQuotation(payload);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quotations"
        subtitle="Create GST-ready commercial proposals, preview A4 layouts, and convert to invoices"
        actions={
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> New Quotation
          </button>
        }
      />

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search quotation #, customer..." />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Quotation #</th>
                <th className="py-3 px-3">Customer & Company</th>
                <th className="py-3 px-3">Date / Valid Until</th>
                <th className="py-3 px-3 text-right">Taxable</th>
                <th className="py-3 px-3 text-right">GST</th>
                <th className="py-3 px-3 text-right">Total (INR)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => setPreviewQuotation(q)} className="font-mono-num font-semibold text-[#5146E5] hover:underline cursor-pointer">
                      {q.quotationNumber}
                    </button>
                    <div className="text-[11px] text-slate-400">{q.items.length} line item(s)</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-[#182230] dark:text-white">{q.customerName}</div>
                    <div className="text-xs text-slate-500">{q.companyName}</div>
                  </td>
                  <td className="py-3 px-3 text-xs font-mono-num text-slate-600 dark:text-slate-300">
                    <div>{formatDate(q.date)}</div>
                    <div className="text-slate-400">Valid {formatDate(q.validUntil)}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">{formatINR(q.subtotal - q.discountTotal)}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">{formatINR(q.taxTotal)}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-bold">{formatINR(q.totalAmount)}</td>
                  <td className="py-3 px-3"><StatusLabel label={q.status} tone={getToneForStatus(q.status)} /></td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => setPreviewQuotation(q)} title="Preview A4" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => duplicateQuotation(q.id)} title="Duplicate" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                      {!q.convertedInvoiceId && (
                        <button
                          type="button"
                          onClick={() => {
                            convertQuotationToInvoice(q.id);
                            navigate('/invoices');
                          }}
                          title="Convert to Invoice"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button type="button" onClick={() => openEdit(q)} title="Edit" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget(q)} title="Delete" className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Quotation Builder Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.quotationNumber}` : 'Create Quotation'} maxWidth="max-w-3xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Quotation Number</label>
              <input className={`${inputCls} font-mono`} value={form.quotationNumber} onChange={(e) => setForm({ ...form, quotationNumber: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Customer</label>
              <select className={inputCls} value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.companyName})</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>GST Mode</label>
              <select className={inputCls} value={form.gstType} onChange={(e) => setForm({ ...form, gstType: e.target.value as 'CGST_SGST' | 'IGST' })}>
                <option value="CGST_SGST">Intra-state (CGST + SGST)</option>
                <option value="IGST">Inter-state (IGST)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Date</label>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Valid Until</label>
              <input type="date" className={inputCls} value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as QuotationStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Line Items</span>
              <button type="button" onClick={addLineItem} className="text-xs font-semibold text-[#5146E5] hover:underline cursor-pointer">+ Add Line Item</button>
            </div>
            {form.items.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center text-xs">
                <select
                  className="col-span-5 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  value={item.productId}
                  onChange={(e) => {
                    const p = workspace.products.find((pr) => pr.id === e.target.value);
                    if (p) updateLine(idx, { productId: p.id, productName: p.name, unitPrice: p.price, taxRate: p.taxRate });
                  }}
                >
                  {workspace.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min={1} value={item.quantity} onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })} className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" placeholder="Qty" />
                <input type="number" value={item.unitPrice} onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })} className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" placeholder="Rate" />
                <input type="number" min={0} max={50} value={item.discountPercent} onChange={(e) => updateLine(idx, { discountPercent: Number(e.target.value) })} className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800" placeholder="Disc%" />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))}
                  className="col-span-1 text-red-500 hover:text-red-700 text-center cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-4 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl text-xs">
            <div className="flex-1">
              <label className={labelCls}>Terms & Conditions</label>
              <textarea rows={2} className={inputCls} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />
            </div>
            <div className="w-full sm:w-56 space-y-1 font-mono-num">
              <div className="flex justify-between"><span>Subtotal:</span><span>{formatINR(liveTotals.subtotal)}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Discount:</span><span>-{formatINR(liveTotals.discountTotal)}</span></div>
              <div className="flex justify-between"><span>GST ({form.gstType === 'IGST' ? 'IGST' : 'CGST+SGST'}):</span><span>{formatINR(liveTotals.taxTotal)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Grand Total:</span><span>{formatINR(liveTotals.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Quotation</button>
          </div>
        </form>
      </Modal>

      {/* Printable A4 Preview Modal */}
      <Modal open={!!previewQuotation} onClose={() => setPreviewQuotation(null)} title="Quotation A4 Preview" maxWidth="max-w-3xl">
        {previewQuotation && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800 no-print">
              <StatusLabel label={`Quotation · ${previewQuotation.status}`} tone={getToneForStatus(previewQuotation.status)} />
              <div className="flex items-center gap-2">
                {!previewQuotation.convertedInvoiceId && canCreate && (
                  <button
                    type="button"
                    onClick={() => {
                      convertQuotationToInvoice(previewQuotation.id);
                      setPreviewQuotation(null);
                      navigate('/invoices');
                    }}
                    className={btnPrimaryCls}
                  >
                    <FileCheck2 className="w-4 h-4" /> Convert to Invoice
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    addToast({ type: 'info', title: 'Print Dialog', description: 'Opening browser print dialog for A4 layout.' });
                    window.print();
                  }}
                  className={btnSecondaryCls}
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => addToast({ type: 'success', title: 'PDF Export Ready', description: `${previewQuotation.quotationNumber}.pdf generated.` })}
                  className={btnSecondaryCls}
                >
                  <Download className="w-4 h-4" /> Download
                </button>
              </div>
            </div>

            {/* A4 Sheet */}
            <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-8 shadow-xs space-y-6">
              <div className="flex justify-between items-start border-b border-slate-200 pb-5">
                <div className="flex items-start gap-3">
                  {workspace.settings.logoDataUrl && (
                    <img src={workspace.settings.logoDataUrl} alt={workspace.settings.companyName} className="w-11 h-11 rounded-lg object-cover border border-slate-200" />
                  )}
                  <div>
                    <div className="font-display text-xl font-bold text-[#182230]">{workspace.settings.companyName}</div>
                    <div className="text-xs text-slate-500 mt-1">{workspace.settings.address}, {workspace.settings.city} - {workspace.settings.pincode}</div>
                    <div className="text-xs text-slate-500 font-mono-num">
                      GSTIN: {workspace.settings.gstin} · Reg: {workspace.settings.registrationNumber}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold tracking-wider text-[#5146E5]">QUOTATION</div>
                  <div className="font-mono-num text-lg font-bold mt-0.5">{previewQuotation.quotationNumber}</div>
                  <div className="text-xs text-slate-500 mt-1">Date: {formatDate(previewQuotation.date)} · Valid: {formatDate(previewQuotation.validUntil)}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500">Prepared For</div>
                <div className="font-semibold text-sm mt-0.5">{previewQuotation.customerName}</div>
                <div className="text-xs text-slate-600">{previewQuotation.companyName}</div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-slate-500">
                    <th className="py-2">Item & Description</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Unit Price</th>
                    <th className="py-2 text-right">Disc %</th>
                    <th className="py-2 text-right">GST %</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewQuotation.items.map((it) => {
                    const net = it.quantity * it.unitPrice * (1 - it.discountPercent / 100) * (1 + it.taxRate / 100);
                    return (
                      <tr key={it.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold">{it.productName}</div>
                          {it.description && <div className="text-slate-500">{it.description}</div>}
                        </td>
                        <td className="py-2.5 text-right font-mono-num">{it.quantity}</td>
                        <td className="py-2.5 text-right font-mono-num">{formatINR(it.unitPrice)}</td>
                        <td className="py-2.5 text-right font-mono-num">{it.discountPercent}%</td>
                        <td className="py-2.5 text-right font-mono-num">{it.taxRate}%</td>
                        <td className="py-2.5 text-right font-mono-num font-semibold">{formatINR(Math.round(net))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs font-mono-num border-t border-slate-200 pt-3">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(previewQuotation.subtotal)}</span></div>
                  <div className="flex justify-between"><span>Discount</span><span>-{formatINR(previewQuotation.discountTotal)}</span></div>
                  <div className="flex justify-between">
                    <span>{previewQuotation.gstType === 'IGST' ? 'IGST' : 'CGST + SGST'}</span>
                    <span>{formatINR(previewQuotation.taxTotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-1.5">
                    <span>Grand Total</span><span>{formatINR(previewQuotation.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                <div className="font-semibold text-slate-800 mb-1">Terms & Conditions</div>
                <div>{previewQuotation.terms}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Quotation"
        description={`Delete quotation ${deleteTarget?.quotationNumber}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteQuotation(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
