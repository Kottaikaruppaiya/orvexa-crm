import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  IndianRupee,
  Printer,
  Download,
  Eye,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Invoice, InvoiceStatus, LineItem, PaymentMethod } from '../types/crm';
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

const INV_STATUSES: InvoiceStatus[] = ['Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue'];
const PAY_METHODS: PaymentMethod[] = ['UPI', 'Bank Transfer', 'Cash', 'Card'];

export const InvoicesPage: React.FC = () => {
  const { workspace, canPerform, addInvoice, deleteInvoice, recordPayment, addToast } = useCRM();
  const canCreate = canPerform('create');
  const canRecordPay = canPerform('billing');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [payModalInvoice, setPayModalInvoice] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const [payForm, setPayForm] = useState({
    amount: 0,
    date: '2026-12-09',
    method: 'UPI' as PaymentMethod,
    reference: '',
  });

  const [form, setForm] = useState({
    invoiceNumber: '',
    customerId: workspace.contacts[0]?.id || '',
    companyGstin: workspace.companies[0]?.gstin || '',
    billingAddress: '',
    shippingAddress: '',
    date: '2026-12-09',
    dueDate: '2027-01-08',
    gstType: workspace.settings.defaultGstMode || ('CGST_SGST' as 'CGST_SGST' | 'IGST'),
    status: 'Unpaid' as InvoiceStatus,
    items: [] as LineItem[],
  });

  const summary = useMemo(() => {
    const totalBilled = workspace.invoices.reduce((s, i) => s + i.grandTotal, 0);
    const totalCollected = workspace.invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = Math.max(0, totalBilled - totalCollected);
    const overdueAmount = workspace.invoices
      .filter((i) => i.status === 'Overdue')
      .reduce((s, i) => s + Math.max(0, i.grandTotal - i.paidAmount), 0);
    return { totalBilled, totalCollected, totalOutstanding, overdueAmount };
  }, [workspace.invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.invoices.filter((inv) => {
      if (q && !`${inv.invoiceNumber} ${inv.customerName} ${inv.companyName}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
      return true;
    });
  }, [workspace.invoices, search, statusFilter]);

  const openAdd = () => {
    if (!canCreate) {
      addToast({ type: 'error', title: 'Read-Only Access', description: 'Your role cannot create invoices.' });
      return;
    }
    const c = workspace.contacts[0];
    const comp = workspace.companies.find((co) => co.id === c?.companyId) || workspace.companies[0];
    const p = workspace.products[0];
    const prefix = workspace.settings.invoicePrefix || 'INV-2026-';
    const dueDays = workspace.settings.invoicePaymentTermsDays || 30;
    const dueDate = new Date(new Date('2026-12-09').getTime() + dueDays * 86400000).toISOString().split('T')[0];
    setForm({
      invoiceNumber: `${prefix}${String(workspace.invoices.length + 81).padStart(3, '0')}`,
      customerId: c?.id || '',
      companyGstin: comp?.gstin || '29AABCU9603R1ZM',
      billingAddress: comp ? `${comp.address}, ${comp.city}` : 'Bengaluru, Karnataka',
      shippingAddress: comp ? `${comp.address}, ${comp.city}` : 'Bengaluru, Karnataka',
      date: '2026-12-09',
      dueDate,
      gstType: workspace.settings.defaultGstMode || 'CGST_SGST',
      status: 'Unpaid',
      items: p
        ? [{ id: generateId('IL'), productId: p.id, productName: p.name, description: p.description, quantity: 4, unitPrice: p.price, discountPercent: 0, taxRate: p.taxRate }]
        : [],
    });
    setFormOpen(true);
  };

  const liveMath = useMemo(() => {
    let sub = 0;
    let disc = 0;
    let tax = 0;
    form.items.forEach((it) => {
      const g = it.quantity * it.unitPrice;
      const d = g * (it.discountPercent / 100);
      const t = (g - d) * (it.taxRate / 100);
      sub += g;
      disc += d;
      tax += t;
    });
    const cgst = form.gstType === 'CGST_SGST' ? Math.round(tax / 2) : 0;
    const sgst = form.gstType === 'CGST_SGST' ? Math.round(tax / 2) : 0;
    const igst = form.gstType === 'IGST' ? Math.round(tax) : 0;
    return {
      subtotal: Math.round(sub),
      discountTotal: Math.round(disc),
      cgstTotal: cgst,
      sgstTotal: sgst,
      igstTotal: igst,
      grandTotal: Math.round(sub - disc + cgst + sgst + igst),
    };
  }, [form.items, form.gstType]);

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.items.length === 0) return;
    const contact = workspace.contacts.find((c) => c.id === form.customerId) || workspace.contacts[0];
    addInvoice({
      invoiceNumber: form.invoiceNumber,
      customerId: contact?.id || 'CON-1',
      customerName: contact?.name || 'Customer',
      companyName: contact?.companyName || workspace.name,
      companyGstin: form.companyGstin,
      billingAddress: form.billingAddress,
      shippingAddress: form.shippingAddress,
      date: form.date,
      dueDate: form.dueDate,
      items: form.items,
      gstType: form.gstType,
      ...liveMath,
      status: form.status,
    });
    setFormOpen(false);
  };

  const openPayModal = (inv: Invoice) => {
    setPayModalInvoice(inv);
    setPayForm({
      amount: Math.max(0, inv.grandTotal - inv.paidAmount),
      date: '2026-12-09',
      method: 'UPI',
      reference: `DEMO-${Math.floor(100000 + Math.random() * 899999)}`,
    });
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInvoice || payForm.amount <= 0) return;
    recordPayment(payModalInvoice.id, {
      amount: Number(payForm.amount),
      date: payForm.date,
      method: payForm.method,
      reference: payForm.reference || 'DEMO-REF',
      recordedBy: workspace.settings.personalName || 'Arjun Deshmukh',
    });
    setPayModalInvoice(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoices & Payments"
        subtitle={`${workspace.settings.companyName} GST invoicing, CGST/SGST/IGST breakdown, and payment receivables ledger`}
        actions={
          canCreate ? (
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Create Invoice
            </button>
          ) : null
        }
      />

      {/* Revenue & Balance Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Billed</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums">{formatINR(summary.totalBilled)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Collected Payments</div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-600 tabular-nums">{formatINR(summary.totalCollected)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Outstanding Balance</div>
          <div className="mt-1 font-display text-xl font-bold text-[#5146E5] tabular-nums">{formatINR(summary.totalOutstanding)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Overdue Receivables</div>
          <div className="mt-1 font-display text-xl font-bold text-red-600 tabular-nums">{formatINR(summary.overdueAmount)}</div>
        </Card>
      </div>

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, company..." />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Statuses</option>
          {INV_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-3">Customer & GSTIN</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3 text-right">Grand Total</th>
                <th className="py-3 px-3 text-right">Paid</th>
                <th className="py-3 px-3 text-right">Balance</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((inv) => {
                const balance = Math.max(0, inv.grandTotal - inv.paidAmount);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => setPreviewInvoice(inv)} className="font-mono-num font-semibold text-[#5146E5] hover:underline cursor-pointer">
                        {inv.invoiceNumber}
                      </button>
                      <div className="text-[11px] text-slate-400">{inv.gstType === 'IGST' ? 'IGST' : 'CGST+SGST'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#182230] dark:text-white">{inv.companyName}</div>
                      <div className="text-xs text-slate-500 font-mono-num">{inv.customerName} · {inv.companyGstin}</div>
                    </td>
                    <td className="py-3 px-3 text-xs font-mono-num text-slate-600 dark:text-slate-300">{formatDate(inv.dueDate)}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">{formatINR(inv.grandTotal)}</td>
                    <td className="py-3 px-3 text-right font-mono-num text-emerald-600">{formatINR(inv.paidAmount)}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">{formatINR(balance)}</td>
                    <td className="py-3 px-3"><StatusLabel label={inv.status} tone={getToneForStatus(inv.status)} /></td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {balance > 0 && canRecordPay && (
                          <button
                            type="button"
                            onClick={() => openPayModal(inv)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <IndianRupee className="w-3 h-3" /> Record Payment
                          </button>
                        )}
                        <button type="button" onClick={() => setPreviewInvoice(inv)} title="Preview" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setDeleteTarget(inv)} title="Delete" className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Invoice Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Create GST Invoice" maxWidth="max-w-3xl">
        <form onSubmit={handleSaveInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Invoice Number</label>
              <input className={`${inputCls} font-mono`} value={form.invoiceNumber} onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Customer</label>
              <select
                className={inputCls}
                value={form.customerId}
                onChange={(e) => {
                  const con = workspace.contacts.find((c) => c.id === e.target.value);
                  const comp = workspace.companies.find((co) => co.id === con?.companyId);
                  setForm({
                    ...form,
                    customerId: e.target.value,
                    companyGstin: comp?.gstin || form.companyGstin,
                    billingAddress: comp ? `${comp.address}, ${comp.city}` : form.billingAddress,
                    shippingAddress: comp ? `${comp.address}, ${comp.city}` : form.shippingAddress,
                  });
                }}
              >
                {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.companyName})</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Customer GSTIN</label>
              <input className={`${inputCls} font-mono`} value={form.companyGstin} onChange={(e) => setForm({ ...form, companyGstin: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>GST Mode</label>
              <select className={inputCls} value={form.gstType} onChange={(e) => setForm({ ...form, gstType: e.target.value as 'CGST_SGST' | 'IGST' })}>
                <option value="CGST_SGST">CGST + SGST (Intra-state)</option>
                <option value="IGST">IGST (Inter-state)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Invoice Date</label>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Due Date</label>
              <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Billing Address</label>
                <input className={inputCls} value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Shipping Address</label>
                <input className={inputCls} value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span>Invoice Line Items</span>
              <button
                type="button"
                onClick={() => {
                  const p = workspace.products[0];
                  if (p) {
                    setForm((prev) => ({
                      ...prev,
                      items: [...prev.items, { id: generateId('IL'), productId: p.id, productName: p.name, description: '', quantity: 1, unitPrice: p.price, discountPercent: 0, taxRate: p.taxRate }],
                    }));
                  }
                }}
                className="text-[#5146E5] hover:underline cursor-pointer"
              >
                + Add Line
              </button>
            </div>
            {form.items.map((it, idx) => (
              <div key={it.id} className="grid grid-cols-12 gap-2 text-xs items-center">
                <select
                  className="col-span-5 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  value={it.productId}
                  onChange={(e) => {
                    const p = workspace.products.find((pr) => pr.id === e.target.value);
                    if (p) {
                      const next = [...form.items];
                      next[idx] = { ...next[idx], productId: p.id, productName: p.name, unitPrice: p.price, taxRate: p.taxRate };
                      setForm({ ...form, items: next });
                    }
                  }}
                >
                  {workspace.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input
                  type="number"
                  min={1}
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...form.items];
                    next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                    setForm({ ...form, items: next });
                  }}
                  className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="number"
                  value={it.unitPrice}
                  onChange={(e) => {
                    const next = [...form.items];
                    next[idx] = { ...next[idx], unitPrice: Number(e.target.value) };
                    setForm({ ...form, items: next });
                  }}
                  className="col-span-3 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <span className="col-span-2 text-right font-mono-num">{it.taxRate}% GST</span>
              </div>
            ))}
          </div>

          <div className="flex justify-end font-mono-num text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
            <div className="w-64 space-y-1">
              <div className="flex justify-between"><span>Subtotal:</span><span>{formatINR(liveMath.subtotal)}</span></div>
              {form.gstType === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between"><span>CGST:</span><span>{formatINR(liveMath.cgstTotal)}</span></div>
                  <div className="flex justify-between"><span>SGST:</span><span>{formatINR(liveMath.sgstTotal)}</span></div>
                </>
              ) : (
                <div className="flex justify-between"><span>IGST:</span><span>{formatINR(liveMath.igstTotal)}</span></div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Grand Total:</span><span>{formatINR(liveMath.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Invoice</button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={!!payModalInvoice} onClose={() => setPayModalInvoice(null)} title="Record Payment" subtitle={payModalInvoice ? `${payModalInvoice.invoiceNumber} · ${payModalInvoice.companyName}` : ''}>
        {payModalInvoice && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs flex justify-between font-mono-num">
              <span>Outstanding Balance:</span>
              <span className="font-bold text-[#5146E5]">{formatINR(payModalInvoice.grandTotal - payModalInvoice.paidAmount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Amount (INR)</label>
                <input type="number" max={payModalInvoice.grandTotal - payModalInvoice.paidAmount} className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} required />
              </div>
              <div>
                <label className={labelCls}>Payment Method</label>
                <select className={inputCls} value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })}>
                  {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Payment Date</label>
                <input type="date" className={inputCls} value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>UTR / Reference</label>
                <input className={`${inputCls} font-mono`} value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModalInvoice(null)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnPrimaryCls}><CheckCircle2 className="w-4 h-4" /> Record Payment</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Invoice Preview */}
      <Modal open={!!previewInvoice} onClose={() => setPreviewInvoice(null)} title="Tax Invoice Preview" maxWidth="max-w-3xl">
        {previewInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between no-print pb-2 border-b border-slate-200 dark:border-slate-800">
              <StatusLabel label={`TAX INVOICE · ${previewInvoice.status}`} tone={getToneForStatus(previewInvoice.status)} />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    addToast({ type: 'info', title: 'Print Dialog', description: 'Opening browser print view.' });
                    window.print();
                  }}
                  className={btnSecondaryCls}
                >
                  <Printer className="w-4 h-4" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => addToast({ type: 'success', title: 'PDF Generated', description: `${previewInvoice.invoiceNumber}.pdf exported.` })}
                  className={btnSecondaryCls}
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
              </div>
            </div>

            <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-7 space-y-5">
              <div className="flex justify-between border-b border-slate-200 pb-4">
                <div className="flex items-start gap-3">
                  {workspace.settings.logoDataUrl && (
                    <img src={workspace.settings.logoDataUrl} alt={workspace.settings.companyName} className="w-11 h-11 rounded-lg object-cover border border-slate-200" />
                  )}
                  <div>
                    <div className="font-display text-lg font-bold">{workspace.settings.companyName}</div>
                    <div className="text-xs text-slate-500">{workspace.settings.address}, {workspace.settings.city} - {workspace.settings.pincode}</div>
                    <div className="text-xs font-mono-num text-slate-600">
                      GSTIN: {workspace.settings.gstin} · Reg: {workspace.settings.registrationNumber}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-[#5146E5]">TAX INVOICE</div>
                  <div className="font-mono-num text-lg font-bold">{previewInvoice.invoiceNumber}</div>
                  <div className="text-xs text-slate-500">Date: {formatDate(previewInvoice.date)} · Due: {formatDate(previewInvoice.dueDate)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-500">Billed To</div>
                  <div className="font-semibold text-sm">{previewInvoice.companyName}</div>
                  <div>{previewInvoice.customerName}</div>
                  <div className="text-slate-500">{previewInvoice.billingAddress}</div>
                  <div className="font-mono-num">GSTIN: {previewInvoice.companyGstin}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500">Shipping Address</div>
                  <div className="text-slate-600 mt-1">{previewInvoice.shippingAddress}</div>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-slate-500">
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Rate</th>
                    <th className="py-2 text-right">GST</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewInvoice.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2 font-medium">{it.productName}</td>
                      <td className="py-2 text-right font-mono-num">{it.quantity}</td>
                      <td className="py-2 text-right font-mono-num">{formatINR(it.unitPrice)}</td>
                      <td className="py-2 text-right font-mono-num">{it.taxRate}%</td>
                      <td className="py-2 text-right font-mono-num font-semibold">{formatINR(Math.round(it.quantity * it.unitPrice * (1 - it.discountPercent / 100)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between items-start gap-6 pt-3 border-t border-slate-200">
                <div className="flex-1 text-xs">
                  <div className="font-semibold mb-1.5">Simulated Payment History</div>
                  {previewInvoice.payments.length === 0 ? (
                    <div className="text-slate-400">No payments logged yet.</div>
                  ) : (
                    previewInvoice.payments.map((p) => (
                      <div key={p.id} className="text-slate-600 font-mono-num">
                        {formatDate(p.date)} · {formatINR(p.amount)} · {p.method} ({p.reference})
                      </div>
                    ))
                  )}
                </div>
                <div className="w-60 space-y-1 text-xs font-mono-num">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(previewInvoice.subtotal)}</span></div>
                  <div className="flex justify-between"><span>Discount</span><span>-{formatINR(previewInvoice.discountTotal)}</span></div>
                  {previewInvoice.gstType === 'CGST_SGST' ? (
                    <>
                      <div className="flex justify-between"><span>CGST</span><span>{formatINR(previewInvoice.cgstTotal)}</span></div>
                      <div className="flex justify-between"><span>SGST</span><span>{formatINR(previewInvoice.sgstTotal)}</span></div>
                    </>
                  ) : (
                    <div className="flex justify-between"><span>IGST</span><span>{formatINR(previewInvoice.igstTotal)}</span></div>
                  )}
                  <div className="flex justify-between font-bold text-sm border-t border-slate-200 pt-1">
                    <span>Grand Total</span><span>{formatINR(previewInvoice.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {workspace.settings.invoiceFooterNote && (
                <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500">
                  {workspace.settings.invoiceFooterNote}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Invoice"
        description={`Delete ${deleteTarget?.invoiceNumber}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteInvoice(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
