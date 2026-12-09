import React, { useMemo, useState } from 'react';
import { Plus, Search, Package, Edit3, Trash2, ArrowUpDown } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Product } from '../types/crm';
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
import { formatINR, formatIndianNumber } from '../utils/format';

export const ProductsPage: React.FC = () => {
  const { workspace, addProduct, updateProduct, deleteProduct, canPerform, addToast } = useCRM();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortPriceAsc, setSortPriceAsc] = useState<boolean | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [detailProd, setDetailProd] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const categories = useMemo(() => Array.from(new Set(workspace.products.map((p) => p.category))), [workspace.products]);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: categories[0] || 'Structural Steel',
    description: '',
    unit: 'Unit',
    price: 5000,
    taxRate: 18,
    stockQuantity: 100,
    status: 'Active' as Product['status'],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = workspace.products.filter((p) => {
      if (q && !`${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q)) return false;
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      return true;
    });
    if (sortPriceAsc !== null) {
      list.sort((a, b) => (sortPriceAsc ? a.price - b.price : b.price - a.price));
    }
    return list;
  }, [workspace.products, search, catFilter, statusFilter, sortPriceAsc]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      sku: `SKY-${Math.floor(100 + Math.random() * 899)}`,
      category: categories[0] || 'Structural Steel',
      description: '',
      unit: 'Unit',
      price: 5000,
      taxRate: 18,
      stockQuantity: 100,
      status: 'Active',
    });
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      description: p.description,
      unit: p.unit,
      price: p.price,
      taxRate: p.taxRate,
      stockQuantity: p.stockQuantity,
      status: p.status,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return;
    if (editing) updateProduct(editing.id, form);
    else addProduct(form);
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products & Services"
        subtitle={`${filtered.length} catalog items with INR pricing & GST slabs`}
        actions={
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Add Product / Service
          </button>
        }
      />

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKU, product name..." />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <option value="All">All Inventory States</option>
          {['Active', 'Low Stock', 'Out of Stock', 'Service'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Product / Service</th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => setSortPriceAsc((prev) => (prev === null ? false : !prev))}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    Unit Price <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right">GST %</th>
                <th className="py-3 px-3 text-right">Stock</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => setDetailProd(p)} className="font-semibold text-[#182230] dark:text-white hover:text-[#5146E5] text-left cursor-pointer">
                      {p.name}
                    </button>
                    <div className="text-xs text-slate-500 truncate max-w-sm">{p.description}</div>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-xs text-slate-600 dark:text-slate-300">{p.sku}</td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{p.category}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold">
                    {formatINR(p.price)} <span className="text-[11px] font-normal text-slate-400">/{p.unit}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">{p.taxRate}%</td>
                  <td className="py-3 px-3 text-right font-mono-num text-xs">
                    {p.status === 'Service' ? 'Unlimited' : formatIndianNumber(p.stockQuantity)}
                  </td>
                  <td className="py-3 px-3"><StatusLabel label={p.status} tone={getToneForStatus(p.status)} /></td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!canPerform('delete')) {
                          addToast({ type: 'error', title: 'Restricted', description: 'Role cannot delete products.' });
                          return;
                        }
                        setDeleteTarget(p);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Product / Service' : 'Add Product / Service'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Name *</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>SKU *</label>
              <input className={`${inputCls} font-mono`} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Unit Price (INR)</label>
              <input type="number" className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Unit (e.g. MT, Cu.m, License)</label>
              <input className={inputCls} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>GST Tax Rate (%)</label>
              <select className={inputCls} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}>
                {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}% GST</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Stock Quantity</label>
              <input type="number" className={inputCls} value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Product['status'] })}>
                {['Active', 'Low Stock', 'Out of Stock', 'Service'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Item</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!detailProd} onClose={() => setDetailProd(null)} title={detailProd?.name || ''} subtitle={detailProd ? `SKU: ${detailProd.sku}` : ''}>
        {detailProd && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5146E5] flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold">{formatINR(detailProd.price)} / {detailProd.unit}</div>
                <div className="text-xs text-slate-500">{detailProd.category} · GST {detailProd.taxRate}%</div>
              </div>
              <div className="ml-auto">
                <StatusLabel label={detailProd.status} tone={getToneForStatus(detailProd.status)} />
              </div>
            </div>
            <p className="text-slate-600 dark:text-slate-300">{detailProd.description}</p>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs flex justify-between">
              <span>Available Stock</span>
              <span className="font-mono-num font-semibold">{detailProd.status === 'Service' ? 'Service Item' : `${detailProd.stockQuantity} ${detailProd.unit}`}</span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Product"
        description={`Delete "${deleteTarget?.name}" from catalog?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteProduct(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
