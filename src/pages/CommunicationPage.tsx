import React, { useMemo, useState } from 'react';
import { Mail, MessageSquare, Phone, Send, Search, Plus } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { Conversation } from '../types/crm';
import { PageHeader, Card, StatusLabel, Modal, inputCls, labelCls, btnPrimaryCls, btnSecondaryCls } from '../components/UI';
import { formatDateTime } from '../utils/format';

type ChannelTab = 'Email' | 'WhatsApp' | 'SMS' | 'Calls';

const TEMPLATES: Record<string, string> = {
  'Quotation Follow-Up': 'Hello, checking in on the quotation shared earlier this week. Please let us know if you need any technical revisions.',
  'Payment Reminder': 'Gentle reminder regarding the pending invoice balance. Kindly share the NEFT/UPI reference once processed.',
  'Site Visit Confirmation': 'Confirming our engineering team visit tomorrow at 10:30 AM. Please share site gate contact details.',
};

export const CommunicationPage: React.FC = () => {
  const { workspace, sendSimulatedMessage, startConversation, markConversationRead } = useCRM();

  const [channel, setChannel] = useState<ChannelTab>('WhatsApp');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(workspace.conversations[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [newContactId, setNewContactId] = useState(workspace.contacts[0]?.id || '');
  const [newMessage, setNewMessage] = useState('');

  const channelConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.conversations.filter((c) => {
      if (c.channel !== channel) return false;
      if (q && !`${c.contactName} ${c.companyName} ${c.subject || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [workspace.conversations, channel, search]);

  const activeConv = workspace.conversations.find((c) => c.id === selectedId && c.channel === channel) || channelConvs[0] || null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    sendSimulatedMessage(activeConv.id, draft.trim());
    setDraft('');
  };

  const handleStartNew = (e: React.FormEvent) => {
    e.preventDefault();
    const contact = workspace.contacts.find((c) => c.id === newContactId);
    if (!contact || !newMessage.trim()) return;
    const created = startConversation({
      channel,
      contactId: contact.id,
      contactName: contact.name,
      companyName: contact.companyName,
      contactPhone: contact.phone,
      contactEmail: contact.email,
      subject: channel === 'Email' ? 'Follow-up from ' + workspace.name : undefined,
      lastMessageAt: new Date().toISOString(),
      unread: false,
      callDuration: channel === 'Calls' ? '04m 10s' : undefined,
      callOutcome: channel === 'Calls' ? 'Connected' : undefined,
      messages: [
        {
          id: 'M-INIT',
          sender: 'Agent',
          senderName: workspace.settings.personalName || 'Agent',
          text: newMessage.trim(),
          timestamp: new Date().toISOString(),
        },
      ],
    });
    setSelectedId(created.id);
    setNewMessage('');
    setNewConvOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Communication Center"
        subtitle="Unified Email, WhatsApp, SMS, and Call logs linked to CRM contacts"
        actions={
          <button type="button" onClick={() => setNewConvOpen(true)} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" /> Log {channel} Thread
          </button>
        }
      />

      <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
        <strong>Simulated Messaging & Call Logs:</strong> All threads and outgoing replies are local demo records. No live WhatsApp, Email, SMS, or PSTN connection is active.
      </div>

      {/* Channel Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        {(
          [
            { id: 'Email', icon: <Mail className="w-3.5 h-3.5" /> },
            { id: 'WhatsApp', icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { id: 'SMS', icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { id: 'Calls', icon: <Phone className="w-3.5 h-3.5" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setChannel(t.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer ${
              channel === t.id ? 'bg-[#5146E5] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon} {t.id}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
        {/* Conversation List */}
        <Card className="lg:col-span-4 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${channel} threads...`} />
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto flex-1">
            {channelConvs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No {channel} conversations yet.</div>
            ) : (
              channelConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(c.id);
                    markConversationRead(c.id);
                  }}
                  className={`w-full text-left p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                    activeConv?.id === c.id ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">{c.contactName}</span>
                    {c.unread && <StatusLabel label="Unread" tone="indigo" />}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{c.companyName}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-1">
                    {c.messages[c.messages.length - 1]?.text}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Thread & Composer */}
        <Card className="lg:col-span-8 flex flex-col overflow-hidden">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 p-8">
              Select a conversation or start a new simulated thread.
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{activeConv.contactName} · {activeConv.companyName}</div>
                  <div className="text-xs text-slate-500 font-mono-num">
                    {activeConv.channel === 'Email' ? activeConv.contactEmail : activeConv.contactPhone}
                    {activeConv.subject && ` · ${activeConv.subject}`}
                    {activeConv.callDuration && ` · Duration ${activeConv.callDuration} (${activeConv.callOutcome})`}
                  </div>
                </div>
                <StatusLabel label={`Simulated ${activeConv.channel}`} tone="amber" />
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/40">
                {activeConv.messages.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.sender === 'Agent' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm ${
                        m.sender === 'Agent'
                          ? 'bg-[#5146E5] text-white'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#182230] dark:text-slate-100'
                      }`}
                    >
                      <div>{m.text}</div>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {m.senderName} · {formatDateTime(m.timestamp)}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-white dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Templates:</span>
                  {Object.entries(TEMPLATES).map(([label, text]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setDraft(text)}
                      className="px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Write simulated ${activeConv.channel} message or call note...`}
                  />
                  <button type="submit" className={btnPrimaryCls}>
                    <Send className="w-3.5 h-3.5" /> Send (Simulated)
                  </button>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>

      <Modal open={newConvOpen} onClose={() => setNewConvOpen(false)} title={`New Simulated ${channel} Thread`}>
        <form onSubmit={handleStartNew} className="space-y-4">
          <div>
            <label className={labelCls}>Select Contact</label>
            <select className={inputCls} value={newContactId} onChange={(e) => setNewContactId(e.target.value)}>
              {workspace.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.companyName})</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{channel === 'Calls' ? 'Call Summary' : 'Message'}</label>
            <textarea rows={3} className={inputCls} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} required />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewConvOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Log Thread</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
