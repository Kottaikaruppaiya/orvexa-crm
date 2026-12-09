import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { Modal, inputCls, labelCls, btnPrimaryCls, btnSecondaryCls } from './UI';
import { LeadSource, LeadStage, ContactCategory, DealStage, TaskPriority, TaskType } from '../types/crm';

export const QuickCreateModal: React.FC = () => {
  const {
    quickCreateModal,
    setQuickCreateModal,
    workspace,
    addLead,
    addContact,
    addDeal,
    addTask,
  } = useCRM();

  const owners = workspace.team.map((m) => m.name);
  const defaultOwner = owners[0] || 'Rajesh Sharma';

  // Lead state
  const [leadName, setLeadName] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCity, setLeadCity] = useState('Bengaluru');
  const [leadValue, setLeadValue] = useState('750000');
  const [leadSource, setLeadSource] = useState<LeadSource>('Website');
  const [leadOwner, setLeadOwner] = useState(defaultOwner);

  // Contact state
  const [conName, setConName] = useState('');
  const [conDesig, setConDesig] = useState('');
  const [conCompanyId, setConCompanyId] = useState(workspace.companies[0]?.id || '');
  const [conEmail, setConEmail] = useState('');
  const [conPhone, setConPhone] = useState('');
  const [conCat, setConCat] = useState<ContactCategory>('Enterprise');

  // Deal state
  const [dealTitle, setDealTitle] = useState('');
  const [dealCompanyId, setDealCompanyId] = useState(workspace.companies[0]?.id || '');
  const [dealAmount, setDealAmount] = useState('500000');
  const [dealStage, setDealStage] = useState<DealStage>('Qualification');
  const [dealDate, setDealDate] = useState('2026-12-30');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('Call');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('High');
  const [taskAssignee, setTaskAssignee] = useState(defaultOwner);
  const [taskDue, setTaskDue] = useState('2026-12-12');

  const [error, setError] = useState('');

  if (!quickCreateModal) return null;

  const close = () => {
    setError('');
    setQuickCreateModal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (quickCreateModal === 'lead') {
      if (!leadName.trim() || !leadCompany.trim()) {
        setError('Lead name and company are required.');
        return;
      }
      addLead({
        name: leadName.trim(),
        company: leadCompany.trim(),
        email: leadEmail.trim() || 'contact@company.in',
        phone: leadPhone.trim() || '+91 98450 00000',
        source: leadSource,
        status: 'New' as LeadStage,
        score: 75,
        estimatedValue: Number(leadValue) || 500000,
        owner: leadOwner,
        city: leadCity.trim() || 'Bengaluru',
      });
      setLeadName('');
      setLeadCompany('');
      setLeadEmail('');
      setLeadPhone('');
      close();
    } else if (quickCreateModal === 'contact') {
      if (!conName.trim() || !conEmail.trim()) {
        setError('Contact name and email are required.');
        return;
      }
      const comp = workspace.companies.find((c) => c.id === conCompanyId) || workspace.companies[0];
      addContact({
        name: conName.trim(),
        designation: conDesig.trim() || 'Manager',
        companyId: comp?.id || 'COMP-1',
        companyName: comp?.name || workspace.settings.companyName,
        email: conEmail.trim(),
        phone: conPhone.trim() || '+91 98000 00000',
        location: comp?.city || 'Bengaluru, Karnataka',
        category: conCat,
        owner: defaultOwner,
        tags: ['New Contact'],
      });
      setConName('');
      setConEmail('');
      close();
    } else if (quickCreateModal === 'deal') {
      if (!dealTitle.trim()) {
        setError('Deal title is required.');
        return;
      }
      const comp = workspace.companies.find((c) => c.id === dealCompanyId) || workspace.companies[0];
      const relContact = workspace.contacts.find((c) => c.companyId === comp?.id) || workspace.contacts[0];
      addDeal({
        title: dealTitle.trim(),
        companyId: comp?.id || 'COMP-1',
        companyName: comp?.name || 'Direct Account',
        contactId: relContact?.id || 'CON-1',
        contactName: relContact?.name || 'Primary Contact',
        amount: Number(dealAmount) || 500000,
        stage: dealStage,
        probability: dealStage === 'Won' ? 100 : dealStage === 'Negotiation' ? 80 : 40,
        owner: defaultOwner,
        expectedCloseDate: dealDate,
      });
      setDealTitle('');
      close();
    } else if (quickCreateModal === 'task') {
      if (!taskTitle.trim()) {
        setError('Task title is required.');
        return;
      }
      addTask({
        title: taskTitle.trim(),
        description: '',
        type: taskType,
        priority: taskPriority,
        status: 'Pending',
        assignee: taskAssignee,
        dueDate: taskDue,
      });
      setTaskTitle('');
      close();
    }
  };

  const titles = {
    lead: 'Quick Add Lead',
    contact: 'Quick Add Contact',
    deal: 'Quick Create Deal',
    task: 'Quick Create Task',
  };

  return (
    <Modal open={!!quickCreateModal} onClose={close} title={titles[quickCreateModal]} subtitle={workspace.settings.companyName}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {quickCreateModal === 'lead' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input className={inputCls} value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="e.g. Karthikeya Rao" />
              </div>
              <div>
                <label className={labelCls}>Company *</label>
                <input className={inputCls} value={leadCompany} onChange={(e) => setLeadCompany(e.target.value)} placeholder="e.g. Apex Infra LLP" />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" className={inputCls} value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="name@company.in" />
              </div>
              <div>
                <label className={labelCls}>Phone</label>
                <input className={inputCls} value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} placeholder="+91 98450 00000" />
              </div>
              <div>
                <label className={labelCls}>Source</label>
                <select className={inputCls} value={leadSource} onChange={(e) => setLeadSource(e.target.value as LeadSource)}>
                  {['Website', 'Referral', 'Social Media', 'Google Ads', 'Direct', 'WhatsApp'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Estimated Value (INR)</label>
                <input type="number" className={inputCls} value={leadValue} onChange={(e) => setLeadValue(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input className={inputCls} value={leadCity} onChange={(e) => setLeadCity(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Owner</label>
                <select className={inputCls} value={leadOwner} onChange={(e) => setLeadOwner(e.target.value)}>
                  {owners.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
          </>
        )}

        {quickCreateModal === 'contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input className={inputCls} value={conName} onChange={(e) => setConName(e.target.value)} placeholder="e.g. Ramesh Hegde" />
            </div>
            <div>
              <label className={labelCls}>Designation</label>
              <input className={inputCls} value={conDesig} onChange={(e) => setConDesig(e.target.value)} placeholder="VP Procurement" />
            </div>
            <div>
              <label className={labelCls}>Company</label>
              <select className={inputCls} value={conCompanyId} onChange={(e) => setConCompanyId(e.target.value)}>
                {workspace.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={conCat} onChange={(e) => setConCat(e.target.value as ContactCategory)}>
                {['Enterprise', 'Mid-Market', 'Channel Partner', 'Architect / Consultant', 'Government', 'VIP'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Email *</label>
              <input type="email" className={inputCls} value={conEmail} onChange={(e) => setConEmail(e.target.value)} placeholder="ramesh@company.in" />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={conPhone} onChange={(e) => setConPhone(e.target.value)} placeholder="+91 98450 12345" />
            </div>
          </div>
        )}

        {quickCreateModal === 'deal' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Deal Title *</label>
              <input className={inputCls} value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="e.g. Metro Phase III Structural Package" />
            </div>
            <div>
              <label className={labelCls}>Company</label>
              <select className={inputCls} value={dealCompanyId} onChange={(e) => setDealCompanyId(e.target.value)}>
                {workspace.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Deal Amount (INR)</label>
              <input type="number" className={inputCls} value={dealAmount} onChange={(e) => setDealAmount(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Stage</label>
              <select className={inputCls} value={dealStage} onChange={(e) => setDealStage(e.target.value as DealStage)}>
                {['Qualification', 'Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Expected Close Date</label>
              <input type="date" className={inputCls} value={dealDate} onChange={(e) => setDealDate(e.target.value)} />
            </div>
          </div>
        )}

        {quickCreateModal === 'task' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className={labelCls}>Task Title *</label>
              <input className={inputCls} value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g. Call Suresh to confirm delivery slot" />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={taskType} onChange={(e) => setTaskType(e.target.value as TaskType)}>
                {['Call', 'Meeting', 'Email', 'Follow-up', 'To-do'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select className={inputCls} value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}>
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assignee</label>
              <select className={inputCls} value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)}>
                {owners.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Due Date</label>
              <input type="date" className={inputCls} value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
            </div>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button type="button" onClick={close} className={btnSecondaryCls}>Cancel</button>
          <button type="submit" className={btnPrimaryCls}>Save Record</button>
        </div>
      </form>
    </Modal>
  );
};
