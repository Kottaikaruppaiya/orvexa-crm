import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Upload,
  FileText,
  Download,
  Trash2,
  Eye,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { DocumentItem } from '../types/crm';
import {
  PageHeader,
  Card,
  StatusLabel,
  Modal,
  ConfirmDialog,
  inputCls,
  btnPrimaryCls,
} from '../components/UI';
import { formatDate } from '../utils/format';

const CATEGORIES = ['All', 'Contracts', 'Blueprints & Specs', 'Proposals', 'Invoices', 'Compliance'] as const;

export const DocumentsPage: React.FC = () => {
  const { workspace, addDocument, deleteDocument, addToast } = useCRM();

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.documents.filter((d) => {
      if (q && !`${d.name} ${d.owner} ${d.relatedName || ''}`.toLowerCase().includes(q)) return false;
      if (catFilter !== 'All' && d.category !== catFilter) return false;
      return true;
    });
  }, [workspace.documents, search, catFilter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const isImg = file.type.startsWith('image/');
    const reader = new FileReader();
    reader.onload = () => {
      addDocument({
        name: file.name,
        type: isImg ? 'Image' : file.name.endsWith('.pdf') ? 'PDF' : 'Document',
        category: 'Proposals',
        size: sizeStr,
        owner: workspace.settings.personalName || 'Priya Nair',
        relatedType: 'Company',
        relatedId: workspace.companies[0]?.id,
        relatedName: workspace.companies[0]?.name,
        dataUrl: typeof reader.result === 'string' && file.size < 450000 ? reader.result : undefined,
        previewContent: `Uploaded file: ${file.name} (${sizeStr}). Stored in local browser session.`,
      });
    };
    if (isImg) reader.readAsDataURL(file);
    else {
      addDocument({
        name: file.name,
        type: file.name.endsWith('.pdf') ? 'PDF' : file.name.endsWith('.xlsx') ? 'Spreadsheet' : 'Document',
        category: 'Proposals',
        size: sizeStr,
        owner: workspace.settings.personalName || 'Priya Nair',
        relatedType: 'Company',
        relatedId: workspace.companies[0]?.id,
        relatedName: workspace.companies[0]?.name,
        previewContent: `Local demo document record for ${file.name} (${sizeStr}).`,
      });
    }
    e.target.value = '';
  };

  const handleDownload = (doc: DocumentItem) => {
    if (doc.dataUrl) {
      const a = document.createElement('a');
      a.href = doc.dataUrl;
      a.download = doc.name;
      a.click();
    } else {
      const blob = new Blob([doc.previewContent || doc.name], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.name}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
    addToast({ type: 'success', title: 'Download Started', description: doc.name });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        subtitle="Contracts, BOQ spreadsheets, architectural specs, and compliance certificates"
        actions={
          <>
            <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />
            <button type="button" onClick={() => fileInputRef.current?.click()} className={btnPrimaryCls}>
              <Upload className="w-4 h-4" /> Upload File
            </button>
          </>
        }
      />

      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search files, linked accounts..." />
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  catFilter === c ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button type="button" onClick={() => setViewMode('list')} className={`px-2.5 py-1 text-xs rounded-md flex items-center gap-1 cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'}`}>
            <List className="w-3.5 h-3.5" /> List
          </button>
          <button type="button" onClick={() => setViewMode('grid')} className={`px-2.5 py-1 text-xs rounded-md flex items-center gap-1 cursor-pointer ${viewMode === 'grid' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'}`}>
            <LayoutGrid className="w-3.5 h-3.5" /> Grid
          </button>
        </div>
      </Card>

      {viewMode === 'list' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Linked Record</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-3">Size</th>
                  <th className="py-3 px-3">Uploaded</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => setPreviewDoc(doc)} className="font-medium text-[#182230] dark:text-white hover:text-[#5146E5] flex items-center gap-2 cursor-pointer">
                        <FileText className="w-4 h-4 text-[#5146E5] shrink-0" />
                        <span>{doc.name}</span>
                      </button>
                    </td>
                    <td className="py-3 px-3"><StatusLabel label={doc.category} tone="indigo" /></td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{doc.relatedName || '—'}</td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">{doc.owner}</td>
                    <td className="py-3 px-3 text-xs font-mono-num text-slate-500">{doc.size}</td>
                    <td className="py-3 px-3 text-xs font-mono-num text-slate-500">{formatDate(doc.uploadedAt)}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button type="button" onClick={() => setPreviewDoc(doc)} title="Preview" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDownload(doc)} title="Download" className="p-1.5 rounded-lg text-slate-500 hover:text-[#5146E5] cursor-pointer"><Download className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget(doc)} title="Delete" className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <Card key={doc.id} className="p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[#5146E5] flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <StatusLabel label={doc.type} tone="neutral" />
                </div>
                <button type="button" onClick={() => setPreviewDoc(doc)} className="mt-3 font-semibold text-sm text-left hover:text-[#5146E5] break-all cursor-pointer">
                  {doc.name}
                </button>
                <div className="text-xs text-slate-500 mt-1">{doc.category} · {doc.size}</div>
                {doc.relatedName && <div className="text-xs text-slate-400 mt-1">Linked: {doc.relatedName}</div>}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>{formatDate(doc.uploadedAt)}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => handleDownload(doc)} className="p-1 hover:text-[#5146E5] cursor-pointer"><Download className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setDeleteTarget(doc)} className="p-1 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!previewDoc} onClose={() => setPreviewDoc(null)} title={previewDoc?.name || ''} subtitle={previewDoc ? `${previewDoc.category} · ${previewDoc.size}` : ''}>
        {previewDoc && (
          <div className="space-y-4">
            {previewDoc.dataUrl ? (
              <img src={previewDoc.dataUrl} alt={previewDoc.name} className="max-h-80 rounded-lg border border-slate-200 mx-auto" />
            ) : (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed">
                {previewDoc.previewContent || 'Demo document summary preview.'}
              </div>
            )}
            <div className="flex justify-end">
              <button type="button" onClick={() => handleDownload(previewDoc)} className={btnPrimaryCls}>
                <Download className="w-4 h-4" /> Download File
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Document"
        description={`Remove "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDocument(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
