import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  CompanyDatabase,
  UserRole,
  ModuleKey,
  Lead,
  Contact,
  Company,
  Deal,
  TaskItem,
  CalendarEvent,
  Product,
  Quotation,
  Invoice,
  PaymentRecord,
  Campaign,
  Conversation,
  SupportTicket,
  AutomationWorkflow,
  TeamMember,
  DocumentItem,
  CompanySettings,
  ActivityEntry,
} from '../types/crm';
import { SKYLINE_COMPANY_DB } from '../data/seedData';
import { generateId } from '../utils/format';
import { canAccessModule, canPerformAction, PermissionAction } from '../utils/rbac';

const STORAGE_KEY = 'skyline_crm_single_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface PersistedState {
  isAuthenticated: boolean;
  currentUserId: string;
  activeRole: UserRole;
  company: CompanyDatabase;
}

function getInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && parsed.company && parsed.company.id === 'skyline_single') {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage and re-seed
  }
  return {
    isAuthenticated: false,
    currentUserId: 'TM-1',
    activeRole: 'Company Owner',
    company: structuredClone(SKYLINE_COMPANY_DB),
  };
}

interface CRMContextValue {
  isAuthenticated: boolean;
  currentUserId: string;
  currentEmployee: TeamMember;
  activeRole: UserRole;
  company: CompanyDatabase;
  /** Alias preserved for single-company module access */
  workspace: CompanyDatabase;
  toasts: ToastMessage[];
  quickCreateModal: null | 'lead' | 'contact' | 'deal' | 'task';
  setQuickCreateModal: (m: null | 'lead' | 'contact' | 'deal' | 'task') => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  loginDemo: (employeeId?: string, roleOverride?: UserRole) => void;
  logoutDemo: () => void;
  switchEmployee: (employeeId: string) => void;
  switchRole: (role: UserRole) => void;
  resetDemoData: () => void;
  canAccess: (module: ModuleKey) => boolean;
  canPerform: (action: PermissionAction | 'team' | 'edit_deals') => boolean;

  // Lead CRUD & Conversion
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'notes'>) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  addLeadNote: (leadId: string, text: string) => void;
  convertLead: (leadId: string) => { contactId: string; companyId: string; dealId: string } | null;

  // Contacts
  addContact: (contact: Omit<Contact, 'id' | 'createdAt' | 'notes'>) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  addContactNote: (contactId: string, text: string) => void;

  // Companies
  addCompany: (companyData: Omit<Company, 'id' | 'createdAt' | 'notes'>) => Company;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  deleteCompany: (id: string) => void;
  addCompanyNote: (companyId: string, text: string) => void;

  // Deals
  addDeal: (deal: Omit<Deal, 'id' | 'createdAt' | 'notes'>) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  deleteDeal: (id: string) => void;
  addDealNote: (dealId: string, text: string) => void;

  // Tasks
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt'>) => TaskItem;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;

  // Events
  addEvent: (evt: Omit<CalendarEvent, 'id'>) => CalendarEvent;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  // Products
  addProduct: (prod: Omit<Product, 'id'>) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  // Quotations
  addQuotation: (q: Omit<Quotation, 'id'>) => Quotation;
  updateQuotation: (id: string, patch: Partial<Quotation>) => void;
  deleteQuotation: (id: string) => void;
  duplicateQuotation: (id: string) => Quotation | null;
  convertQuotationToInvoice: (quotationId: string) => Invoice | null;

  // Invoices & Payments
  addInvoice: (inv: Omit<Invoice, 'id' | 'payments' | 'paidAmount'>) => Invoice;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  recordPayment: (invoiceId: string, payment: Omit<PaymentRecord, 'id' | 'invoiceId'>) => void;

  // Marketing
  addCampaign: (c: Omit<Campaign, 'id'>) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;

  // Communication
  sendSimulatedMessage: (conversationId: string, text: string) => void;
  startConversation: (conv: Omit<Conversation, 'id'>) => Conversation;
  markConversationRead: (conversationId: string) => void;

  // Support Tickets
  addTicket: (t: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'firstResponseTime' | 'replies'>) => SupportTicket;
  updateTicket: (id: string, patch: Partial<SupportTicket>) => void;
  deleteTicket: (id: string) => void;
  addTicketReply: (ticketId: string, text: string, isInternal: boolean) => void;

  // Automations
  addAutomation: (a: Omit<AutomationWorkflow, 'id' | 'runsCount' | 'lastRunAt' | 'executions'>) => AutomationWorkflow;
  toggleAutomation: (id: string) => void;
  runSimulatedAutomation: (id: string) => void;
  deleteAutomation: (id: string) => void;

  // Employees
  inviteTeamMember: (m: Omit<TeamMember, 'id' | 'achievedRevenue' | 'dealsClosed' | 'joinedDate'>) => void;
  updateTeamMember: (id: string, patch: Partial<TeamMember>) => void;

  // Documents
  addDocument: (d: Omit<DocumentItem, 'id' | 'uploadedAt'>) => void;
  deleteDocument: (id: string) => void;

  // Integrations
  toggleIntegration: (id: string, configNote?: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Company Settings & Profile
  updateSettings: (patch: Partial<CompanySettings>) => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(getInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [quickCreateModal, setQuickCreateModal] = useState<null | 'lead' | 'contact' | 'deal' | 'task'>(null);

  const company = state.company;
  const currentEmployee =
    company.team.find((m) => m.id === state.currentUserId) || company.team[0];

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (company.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [company.settings.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota overflow if large attachments uploaded
    }
  }, [state]);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('TST');
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateCompanyDb = useCallback(
    (updater: (db: CompanyDatabase) => CompanyDatabase, audit?: { action: string; module: string; details: string }) => {
      setState((prev) => {
        let next = updater(prev.company);
        if (audit) {
          next = {
            ...next,
            auditLogs: [
              {
                id: generateId('AUD'),
                timestamp: new Date().toISOString(),
                actor: next.settings.personalName || prev.activeRole,
                action: audit.action,
                module: audit.module,
                details: audit.details,
              },
              ...next.auditLogs.slice(0, 49),
            ],
          };
        }
        return {
          ...prev,
          company: next,
        };
      });
    },
    []
  );

  const loginDemo = (employeeId?: string, roleOverride?: UserRole) => {
    const emp = company.team.find((m) => m.id === employeeId) || company.team[0];
    const nextRole = roleOverride ?? emp.role;
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUserId: emp.id,
      activeRole: nextRole,
      company: {
        ...prev.company,
        settings: {
          ...prev.company.settings,
          personalName: emp.name,
          personalEmail: emp.email,
          personalPhone: emp.phone,
          personalDesignation: emp.designation || emp.role,
          personalDepartment: emp.department,
        },
      },
    }));
    addToast({
      type: 'success',
      title: `Signed in to ${company.settings.companyName}`,
      description: `${emp.name} (${nextRole})`,
    });
  };

  const logoutDemo = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  };

  const switchEmployee = (employeeId: string) => {
    const emp = company.team.find((m) => m.id === employeeId);
    if (!emp) return;
    setState((prev) => ({
      ...prev,
      currentUserId: emp.id,
      activeRole: emp.role,
      company: {
        ...prev.company,
        settings: {
          ...prev.company.settings,
          personalName: emp.name,
          personalEmail: emp.email,
          personalPhone: emp.phone,
          personalDesignation: emp.designation || emp.role,
          personalDepartment: emp.department,
        },
      },
    }));
    addToast({ type: 'info', title: 'Switched Employee Session', description: `${emp.name} · ${emp.role}` });
  };

  const switchRole = (role: UserRole) => {
    const matchingEmp = company.team.find((m) => m.role === role);
    setState((prev) => ({
      ...prev,
      activeRole: role,
      currentUserId: matchingEmp ? matchingEmp.id : prev.currentUserId,
      company: matchingEmp
        ? {
            ...prev.company,
            settings: {
              ...prev.company.settings,
              personalName: matchingEmp.name,
              personalEmail: matchingEmp.email,
              personalPhone: matchingEmp.phone,
              personalDesignation: matchingEmp.designation || matchingEmp.role,
              personalDepartment: matchingEmp.department,
            },
          }
        : prev.company,
    }));
    addToast({ type: 'info', title: 'Role Permissions Updated', description: `Active role: ${role}` });
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      isAuthenticated: true,
      currentUserId: 'TM-1',
      activeRole: 'Company Owner',
      company: structuredClone(SKYLINE_COMPANY_DB),
    };
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    addToast({ type: 'success', title: 'Company Data Reset', description: `Restored initial database for ${SKYLINE_COMPANY_DB.name}.` });
  };

  const canAccess = useCallback(
    (module: ModuleKey) => canAccessModule(state.activeRole, module),
    [state.activeRole]
  );

  const canPerform = useCallback(
    (action: PermissionAction | 'team' | 'edit_deals'): boolean => {
      if (action === 'team') return canPerformAction(state.activeRole, 'employees');
      if (action === 'edit_deals') {
        return (
          state.activeRole === 'Company Owner' ||
          state.activeRole === 'Administrator' ||
          state.activeRole === 'Sales Manager' ||
          state.activeRole === 'Sales Executive'
        );
      }
      return canPerformAction(state.activeRole, action);
    },
    [state.activeRole]
  );

  const guardWrite = useCallback((): boolean => {
    if (state.activeRole === 'Viewer') {
      addToast({ type: 'error', title: 'Read-Only Access', description: 'Viewer role cannot create or modify company records.' });
      return false;
    }
    return true;
  }, [state.activeRole, addToast]);

  // Leads
  const addLead = (leadData: Omit<Lead, 'id' | 'createdAt' | 'notes'>): Lead => {
    const created: Lead = {
      ...leadData,
      id: generateId('LD'),
      createdAt: new Date().toISOString().split('T')[0],
      notes: [],
    };
    if (!guardWrite()) return created;
    const act: ActivityEntry = {
      id: generateId('ACT'),
      entityType: 'lead',
      entityId: created.id,
      type: 'System',
      title: 'Lead created',
      description: `${created.name} (${created.company}) added via ${created.source}.`,
      actor: company.settings.personalName || state.activeRole,
      timestamp: new Date().toISOString(),
    };
    updateCompanyDb(
      (db) => ({ ...db, leads: [created, ...db.leads], activities: [act, ...db.activities] }),
      { action: 'Lead Created', module: 'Leads', details: `Created ${created.name} (${created.company})` }
    );
    addToast({ type: 'success', title: 'Lead Added', description: `${created.name} saved to pipeline.` });
    return created;
  };

  const updateLead = (id: string, patch: Partial<Lead>) => {
    if (!guardWrite()) return;
    updateCompanyDb(
      (db) => ({ ...db, leads: db.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) }),
      { action: 'Lead Updated', module: 'Leads', details: `Updated lead ${id}` }
    );
    addToast({ type: 'success', title: 'Lead Updated' });
  };

  const deleteLead = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete leads.' });
      return;
    }
    updateCompanyDb(
      (db) => ({ ...db, leads: db.leads.filter((l) => l.id !== id) }),
      { action: 'Lead Deleted', module: 'Leads', details: `Removed lead ${id}` }
    );
    addToast({ type: 'info', title: 'Lead Deleted' });
  };

  const addLeadNote = (leadId: string, text: string) => {
    if (!guardWrite()) return;
    const note = { id: generateId('LN'), author: company.settings.personalName || state.activeRole, text, createdAt: new Date().toISOString().split('T')[0] };
    updateCompanyDb((db) => ({
      ...db,
      leads: db.leads.map((l) => (l.id === leadId ? { ...l, notes: [note, ...l.notes] } : l)),
    }));
    addToast({ type: 'success', title: 'Note Added' });
  };

  const convertLead = (leadId: string) => {
    if (!guardWrite()) return null;
    const lead = company.leads.find((l) => l.id === leadId);
    if (!lead) return null;

    let comp = company.companies.find((c) => c.name.toLowerCase() === lead.company.toLowerCase());
    let newCompany: Company | null = null;
    if (!comp) {
      newCompany = {
        id: generateId('COMP'),
        name: lead.company,
        industry: 'Commercial & Infrastructure',
        website: '',
        phone: lead.phone,
        address: lead.city,
        city: lead.city,
        gstin: '',
        annualRevenue: Math.max(lead.estimatedValue * 10, 50000000),
        employees: 50,
        owner: lead.owner,
        createdAt: new Date().toISOString().split('T')[0],
        notes: [],
      };
      comp = newCompany;
    }

    const newContact: Contact = {
      id: generateId('CON'),
      name: lead.name,
      designation: 'Procurement / Project Lead',
      companyId: comp.id,
      companyName: comp.name,
      email: lead.email,
      phone: lead.phone,
      location: lead.city,
      category: 'Mid-Market',
      owner: lead.owner,
      tags: ['Converted Lead', lead.source],
      createdAt: new Date().toISOString().split('T')[0],
      notes: [...lead.notes],
    };

    const newDeal: Deal = {
      id: generateId('DL'),
      title: `${lead.company} — ${lead.name} Opportunity`,
      companyId: comp.id,
      companyName: comp.name,
      contactId: newContact.id,
      contactName: newContact.name,
      amount: lead.estimatedValue || 500000,
      stage: 'Qualification',
      probability: 35,
      owner: lead.owner,
      expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      createdAt: new Date().toISOString().split('T')[0],
      notes: [],
    };

    const act: ActivityEntry = {
      id: generateId('ACT'),
      entityType: 'deal',
      entityId: newDeal.id,
      type: 'Status Change',
      title: 'Lead converted to Contact, Company & Deal',
      description: `${lead.name} converted into active opportunity ${newDeal.title}.`,
      actor: company.settings.personalName || state.activeRole,
      timestamp: new Date().toISOString(),
    };

    updateCompanyDb(
      (db) => ({
        ...db,
        companies: newCompany ? [newCompany, ...db.companies] : db.companies,
        contacts: [newContact, ...db.contacts],
        deals: [newDeal, ...db.deals],
        leads: db.leads.map((l) =>
          l.id === leadId ? { ...l, status: 'Converted', convertedContactId: newContact.id, convertedDealId: newDeal.id } : l
        ),
        activities: [act, ...db.activities],
      }),
      { action: 'Lead Converted', module: 'Leads', details: `Converted ${lead.name} into contact ${newContact.name} and deal ${newDeal.title}` }
    );

    addToast({ type: 'success', title: 'Lead Converted', description: `Created Contact, Company, and Deal for ${lead.name}.` });
    return { contactId: newContact.id, companyId: comp.id, dealId: newDeal.id };
  };

  // Contacts
  const addContact = (c: Omit<Contact, 'id' | 'createdAt' | 'notes'>): Contact => {
    const created: Contact = { ...c, id: generateId('CON'), createdAt: new Date().toISOString().split('T')[0], notes: [] };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, contacts: [created, ...db.contacts] }), { action: 'Contact Created', module: 'Contacts', details: `Added ${created.name}` });
    addToast({ type: 'success', title: 'Contact Created', description: created.name });
    return created;
  };
  const updateContact = (id: string, patch: Partial<Contact>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, contacts: db.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    addToast({ type: 'success', title: 'Contact Updated' });
  };
  const deleteContact = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete contacts.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, contacts: db.contacts.filter((c) => c.id !== id) }));
    addToast({ type: 'info', title: 'Contact Removed' });
  };
  const addContactNote = (contactId: string, text: string) => {
    if (!guardWrite()) return;
    const note = { id: generateId('CN'), author: company.settings.personalName || state.activeRole, text, createdAt: new Date().toISOString().split('T')[0] };
    updateCompanyDb((db) => ({ ...db, contacts: db.contacts.map((c) => (c.id === contactId ? { ...c, notes: [note, ...c.notes] } : c)) }));
    addToast({ type: 'success', title: 'Note Added' });
  };

  // Companies
  const addCompany = (c: Omit<Company, 'id' | 'createdAt' | 'notes'>): Company => {
    const created: Company = { ...c, id: generateId('COMP'), createdAt: new Date().toISOString().split('T')[0], notes: [] };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, companies: [created, ...db.companies] }), { action: 'Company Created', module: 'Companies', details: `Added ${created.name}` });
    addToast({ type: 'success', title: 'Company Added', description: created.name });
    return created;
  };
  const updateCompany = (id: string, patch: Partial<Company>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, companies: db.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    addToast({ type: 'success', title: 'Company Updated' });
  };
  const deleteCompany = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete accounts.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, companies: db.companies.filter((c) => c.id !== id) }));
    addToast({ type: 'info', title: 'Company Deleted' });
  };
  const addCompanyNote = (companyId: string, text: string) => {
    if (!guardWrite()) return;
    const note = { id: generateId('CMN'), author: company.settings.personalName || state.activeRole, text, createdAt: new Date().toISOString().split('T')[0] };
    updateCompanyDb((db) => ({ ...db, companies: db.companies.map((c) => (c.id === companyId ? { ...c, notes: [note, ...c.notes] } : c)) }));
    addToast({ type: 'success', title: 'Note Added' });
  };

  // Deals
  const addDeal = (d: Omit<Deal, 'id' | 'createdAt' | 'notes'>): Deal => {
    const created: Deal = { ...d, id: generateId('DL'), createdAt: new Date().toISOString().split('T')[0], notes: [] };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, deals: [created, ...db.deals] }), { action: 'Deal Created', module: 'Deals', details: `Created ${created.title}` });
    addToast({ type: 'success', title: 'Deal Created', description: created.title });
    return created;
  };
  const updateDeal = (id: string, patch: Partial<Deal>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({
      ...db,
      deals: db.deals.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
    addToast({ type: 'success', title: 'Pipeline Updated' });
  };
  const deleteDeal = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete deals.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, deals: db.deals.filter((d) => d.id !== id) }));
    addToast({ type: 'info', title: 'Deal Deleted' });
  };
  const addDealNote = (dealId: string, text: string) => {
    if (!guardWrite()) return;
    const note = { id: generateId('DN'), author: company.settings.personalName || state.activeRole, text, createdAt: new Date().toISOString().split('T')[0] };
    updateCompanyDb((db) => ({ ...db, deals: db.deals.map((d) => (d.id === dealId ? { ...d, notes: [note, ...d.notes] } : d)) }));
    addToast({ type: 'success', title: 'Deal Note Added' });
  };

  // Tasks
  const addTask = (t: Omit<TaskItem, 'id' | 'createdAt'>): TaskItem => {
    const created: TaskItem = { ...t, id: generateId('TSK'), createdAt: new Date().toISOString().split('T')[0] };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, tasks: [created, ...db.tasks] }), { action: 'Task Created', module: 'Tasks', details: created.title });
    addToast({ type: 'success', title: 'Task Created', description: created.title });
    return created;
  };
  const updateTask = (id: string, patch: Partial<TaskItem>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, tasks: db.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
    addToast({ type: 'success', title: 'Task Updated' });
  };
  const deleteTask = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, tasks: db.tasks.filter((t) => t.id !== id) }));
    addToast({ type: 'info', title: 'Task Deleted' });
  };

  // Events
  const addEvent = (e: Omit<CalendarEvent, 'id'>): CalendarEvent => {
    const created: CalendarEvent = { ...e, id: generateId('EVT') };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, events: [created, ...db.events] }));
    addToast({ type: 'success', title: 'Event Scheduled', description: created.title });
    return created;
  };
  const updateEvent = (id: string, patch: Partial<CalendarEvent>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, events: db.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
    addToast({ type: 'success', title: 'Event Updated' });
  };
  const deleteEvent = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, events: db.events.filter((e) => e.id !== id) }));
    addToast({ type: 'info', title: 'Event Cancelled' });
  };

  // Products
  const addProduct = (p: Omit<Product, 'id'>): Product => {
    const created: Product = { ...p, id: generateId('PRD') };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, products: [created, ...db.products] }));
    addToast({ type: 'success', title: 'Product Added', description: created.name });
    return created;
  };
  const updateProduct = (id: string, patch: Partial<Product>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, products: db.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
    addToast({ type: 'success', title: 'Product Updated' });
  };
  const deleteProduct = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete catalog items.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, products: db.products.filter((p) => p.id !== id) }));
    addToast({ type: 'info', title: 'Product Removed' });
  };

  // Quotations
  const addQuotation = (q: Omit<Quotation, 'id'>): Quotation => {
    const created: Quotation = { ...q, id: generateId('QT') };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, quotations: [created, ...db.quotations] }), { action: 'Quotation Created', module: 'Quotations', details: created.quotationNumber });
    addToast({ type: 'success', title: 'Quotation Created', description: created.quotationNumber });
    return created;
  };
  const updateQuotation = (id: string, patch: Partial<Quotation>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, quotations: db.quotations.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
    addToast({ type: 'success', title: 'Quotation Updated' });
  };
  const deleteQuotation = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete quotations.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, quotations: db.quotations.filter((q) => q.id !== id) }));
    addToast({ type: 'info', title: 'Quotation Deleted' });
  };
  const duplicateQuotation = (id: string): Quotation | null => {
    if (!guardWrite()) return null;
    const src = company.quotations.find((q) => q.id === id);
    if (!src) return null;
    const copy: Quotation = {
      ...structuredClone(src),
      id: generateId('QT'),
      quotationNumber: `${src.quotationNumber}-COPY`,
      status: 'Draft',
      date: new Date().toISOString().split('T')[0],
      convertedInvoiceId: undefined,
    };
    updateCompanyDb((db) => ({ ...db, quotations: [copy, ...db.quotations] }));
    addToast({ type: 'success', title: 'Quotation Duplicated', description: copy.quotationNumber });
    return copy;
  };
  const convertQuotationToInvoice = (quotationId: string): Invoice | null => {
    if (!guardWrite()) return null;
    const q = company.quotations.find((item) => item.id === quotationId);
    if (!q) return null;
    const clientCompany = company.companies.find((c) => c.id === q.companyId);
    const prefix = company.settings.invoicePrefix || 'INV-2026-';
    const invNum = `${prefix}${String(company.invoices.length + 81).padStart(3, '0')}`;
    const dueDays = company.settings.invoicePaymentTermsDays || 30;
    const cgst = q.gstType === 'CGST_SGST' ? Math.round(q.taxTotal / 2) : 0;
    const sgst = q.gstType === 'CGST_SGST' ? Math.round(q.taxTotal / 2) : 0;
    const igst = q.gstType === 'IGST' ? Math.round(q.taxTotal) : 0;

    const inv: Invoice = {
      id: generateId('INV'),
      invoiceNumber: invNum,
      customerId: q.customerId,
      customerName: q.customerName,
      companyName: q.companyName,
      companyGstin: clientCompany?.gstin || '29AABCU9603R1ZM',
      billingAddress: clientCompany ? `${clientCompany.address}, ${clientCompany.city}` : 'Bengaluru, Karnataka',
      shippingAddress: clientCompany ? `${clientCompany.address}, ${clientCompany.city}` : 'Bengaluru, Karnataka',
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + dueDays * 86400000).toISOString().split('T')[0],
      items: structuredClone(q.items),
      gstType: q.gstType,
      subtotal: q.subtotal,
      discountTotal: q.discountTotal,
      cgstTotal: cgst,
      sgstTotal: sgst,
      igstTotal: igst,
      grandTotal: q.totalAmount,
      paidAmount: 0,
      status: 'Unpaid',
      payments: [],
      quotationRef: q.quotationNumber,
    };

    updateCompanyDb(
      (db) => ({
        ...db,
        invoices: [inv, ...db.invoices],
        quotations: db.quotations.map((item) =>
          item.id === quotationId ? { ...item, status: 'Accepted', convertedInvoiceId: inv.id } : item
        ),
      }),
      { action: 'Converted to Invoice', module: 'Quotations', details: `${q.quotationNumber} → ${inv.invoiceNumber}` }
    );
    addToast({ type: 'success', title: 'Invoice Generated', description: `Created ${inv.invoiceNumber} from ${q.quotationNumber}.` });
    return inv;
  };

  // Invoices & Payments
  const addInvoice = (inv: Omit<Invoice, 'id' | 'payments' | 'paidAmount'>): Invoice => {
    const created: Invoice = { ...inv, id: generateId('INV'), payments: [], paidAmount: 0 };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, invoices: [created, ...db.invoices] }), { action: 'Invoice Created', module: 'Invoices', details: created.invoiceNumber });
    addToast({ type: 'success', title: 'Invoice Created', description: created.invoiceNumber });
    return created;
  };
  const updateInvoice = (id: string, patch: Partial<Invoice>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, invoices: db.invoices.map((inv) => (inv.id === id ? { ...inv, ...patch } : inv)) }));
    addToast({ type: 'success', title: 'Invoice Updated' });
  };
  const deleteInvoice = (id: string) => {
    if (!canPerform('delete')) {
      addToast({ type: 'error', title: 'Restricted Action', description: 'Your role cannot delete invoices.' });
      return;
    }
    updateCompanyDb((db) => ({ ...db, invoices: db.invoices.filter((inv) => inv.id !== id) }));
    addToast({ type: 'info', title: 'Invoice Deleted' });
  };
  const recordPayment = (invoiceId: string, payment: Omit<PaymentRecord, 'id' | 'invoiceId'>) => {
    if (!guardWrite()) return;
    const pay: PaymentRecord = { ...payment, id: generateId('PAY'), invoiceId };
    updateCompanyDb(
      (db) => ({
        ...db,
        invoices: db.invoices.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          const nextPaid = Math.min(inv.grandTotal, inv.paidAmount + pay.amount);
          const nextStatus: Invoice['status'] = nextPaid >= inv.grandTotal ? 'Paid' : nextPaid > 0 ? 'Partially Paid' : inv.status;
          return {
            ...inv,
            paidAmount: nextPaid,
            status: nextStatus,
            payments: [pay, ...inv.payments],
          };
        }),
      }),
      { action: 'Payment Recorded', module: 'Invoices', details: `₹${pay.amount} via ${pay.method}` }
    );
    addToast({ type: 'success', title: 'Payment Recorded', description: `Payment logged via ${pay.method}.` });
  };

  // Marketing
  const addCampaign = (c: Omit<Campaign, 'id'>): Campaign => {
    const created: Campaign = { ...c, id: generateId('CMP') };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, campaigns: [created, ...db.campaigns] }));
    addToast({ type: 'success', title: 'Campaign Created', description: created.name });
    return created;
  };
  const updateCampaign = (id: string, patch: Partial<Campaign>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, campaigns: db.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    addToast({ type: 'success', title: 'Campaign Updated' });
  };
  const deleteCampaign = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, campaigns: db.campaigns.filter((c) => c.id !== id) }));
    addToast({ type: 'info', title: 'Campaign Deleted' });
  };

  // Communication
  const sendSimulatedMessage = (conversationId: string, text: string) => {
    if (!guardWrite()) return;
    const msg = {
      id: generateId('MSG'),
      sender: 'Agent' as const,
      senderName: company.settings.personalName || state.activeRole,
      text,
      timestamp: new Date().toISOString(),
    };
    updateCompanyDb((db) => ({
      ...db,
      conversations: db.conversations.map((conv) =>
        conv.id === conversationId ? { ...conv, lastMessageAt: msg.timestamp, unread: false, messages: [...conv.messages, msg] } : conv
      ),
    }));
    addToast({ type: 'success', title: 'Message Logged', description: 'Saved in company conversation history.' });
  };
  const startConversation = (conv: Omit<Conversation, 'id'>): Conversation => {
    const created: Conversation = { ...conv, id: generateId('CONV') };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, conversations: [created, ...db.conversations] }));
    addToast({ type: 'success', title: 'Conversation Started' });
    return created;
  };
  const markConversationRead = (conversationId: string) => {
    updateCompanyDb((db) => ({
      ...db,
      conversations: db.conversations.map((c) => (c.id === conversationId ? { ...c, unread: false } : c)),
    }));
  };

  // Support Tickets
  const addTicket = (t: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'firstResponseTime' | 'replies'>): SupportTicket => {
    const num = `TKT-${1043 + company.tickets.length}`;
    const created: SupportTicket = {
      ...t,
      id: generateId('TKT'),
      ticketNumber: num,
      createdAt: new Date().toISOString(),
      firstResponseTime: 'Pending',
      replies: [],
    };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, tickets: [created, ...db.tickets] }), { action: 'Ticket Created', module: 'Support', details: `${num} · ${created.subject}` });
    addToast({ type: 'success', title: 'Ticket Created', description: num });
    return created;
  };
  const updateTicket = (id: string, patch: Partial<SupportTicket>) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, tickets: db.tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
    addToast({ type: 'success', title: 'Ticket Updated' });
  };
  const deleteTicket = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, tickets: db.tickets.filter((t) => t.id !== id) }));
    addToast({ type: 'info', title: 'Ticket Deleted' });
  };
  const addTicketReply = (ticketId: string, text: string, isInternal: boolean) => {
    if (!guardWrite()) return;
    const reply = {
      id: generateId('TR'),
      author: company.settings.personalName || state.activeRole,
      role: 'Agent' as const,
      isInternal,
      text,
      timestamp: new Date().toISOString(),
    };
    updateCompanyDb((db) => ({
      ...db,
      tickets: db.tickets.map((t) =>
        t.id === ticketId
          ? { ...t, firstResponseTime: t.firstResponseTime === 'Pending' ? '5 mins' : t.firstResponseTime, replies: [...t.replies, reply] }
          : t
      ),
    }));
    addToast({ type: 'success', title: isInternal ? 'Internal Note Added' : 'Reply Logged' });
  };

  // Automations
  const addAutomation = (a: Omit<AutomationWorkflow, 'id' | 'runsCount' | 'lastRunAt' | 'executions'>): AutomationWorkflow => {
    const created: AutomationWorkflow = {
      ...a,
      id: generateId('AUT'),
      runsCount: 0,
      lastRunAt: 'Never',
      executions: [],
    };
    if (!guardWrite()) return created;
    updateCompanyDb((db) => ({ ...db, automations: [created, ...db.automations] }));
    addToast({ type: 'success', title: 'Workflow Created', description: created.name });
    return created;
  };
  const toggleAutomation = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({
      ...db,
      automations: db.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
    addToast({ type: 'info', title: 'Automation Status Toggled' });
  };
  const runSimulatedAutomation = (id: string) => {
    if (!guardWrite()) return;
    const now = new Date().toISOString();
    updateCompanyDb((db) => ({
      ...db,
      automations: db.automations.map((a) => {
        if (a.id !== id) return a;
        const exec = {
          id: generateId('EX'),
          timestamp: now,
          triggerRecord: 'Manual Test Run',
          result: 'Simulated Success' as const,
          details: `Executed "${a.action}" locally across company records.`,
        };
        return {
          ...a,
          runsCount: a.runsCount + 1,
          lastRunAt: now,
          executions: [exec, ...a.executions],
        };
      }),
    }));
    addToast({ type: 'success', title: 'Workflow Executed', description: 'Execution logged in workflow history.' });
  };
  const deleteAutomation = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, automations: db.automations.filter((a) => a.id !== id) }));
    addToast({ type: 'info', title: 'Workflow Deleted' });
  };

  // Employees
  const inviteTeamMember = (m: Omit<TeamMember, 'id' | 'achievedRevenue' | 'dealsClosed' | 'joinedDate'>) => {
    if (!canPerform('employees')) {
      addToast({ type: 'error', title: 'Restricted', description: 'Only Company Owner or Administrator can add employees.' });
      return;
    }
    const created: TeamMember = {
      ...m,
      id: generateId('TM'),
      achievedRevenue: 0,
      dealsClosed: 0,
      joinedDate: new Date().toISOString().split('T')[0],
    };
    updateCompanyDb((db) => ({ ...db, team: [created, ...db.team] }), {
      action: 'Employee Added',
      module: 'Employee Management',
      details: `Added ${created.name} (${created.role})`,
    });
    addToast({ type: 'success', title: 'Employee Added', description: `${created.name} added to company directory.` });
  };
  const updateTeamMember = (id: string, patch: Partial<TeamMember>) => {
    if (!canPerform('employees')) {
      addToast({ type: 'error', title: 'Restricted', description: 'Only Company Owner or Administrator can modify employee access.' });
      return;
    }
    updateCompanyDb(
      (db) => ({ ...db, team: db.team.map((m) => (m.id === id ? { ...m, ...patch } : m)) }),
      { action: 'Employee Updated', module: 'Employee Management', details: `Updated employee ${id}` }
    );
    addToast({ type: 'success', title: 'Employee Updated' });
  };

  // Documents
  const addDocument = (d: Omit<DocumentItem, 'id' | 'uploadedAt'>) => {
    if (!guardWrite()) return;
    const created: DocumentItem = { ...d, id: generateId('DOC'), uploadedAt: new Date().toISOString().split('T')[0] };
    updateCompanyDb((db) => ({ ...db, documents: [created, ...db.documents] }));
    addToast({ type: 'success', title: 'Document Saved', description: created.name });
  };
  const deleteDocument = (id: string) => {
    if (!guardWrite()) return;
    updateCompanyDb((db) => ({ ...db, documents: db.documents.filter((d) => d.id !== id) }));
    addToast({ type: 'info', title: 'Document Deleted' });
  };

  // Integrations
  const toggleIntegration = (id: string, configNote?: string) => {
    if (!canPerform('integrations')) {
      addToast({ type: 'error', title: 'Restricted', description: 'Only Company Owner or Administrator can manage integrations.' });
      return;
    }
    updateCompanyDb((db) => ({
      ...db,
      integrations: db.integrations.map((intg) =>
        intg.id === id
          ? {
              ...intg,
              connected: !intg.connected,
              lastSync: !intg.connected ? new Date().toLocaleString('en-IN') : undefined,
              configNote: configNote ?? intg.configNote ?? 'Configured for company desk',
            }
          : intg
      ),
    }));
    addToast({ type: 'info', title: 'Integration Updated' });
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    updateCompanyDb((db) => ({
      ...db,
      notifications: db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };
  const markAllNotificationsRead = () => {
    updateCompanyDb((db) => ({
      ...db,
      notifications: db.notifications.map((n) => ({ ...n, read: true })),
    }));
    addToast({ type: 'success', title: 'All notifications marked read' });
  };

  // Settings & Profile
  const updateSettings = (patch: Partial<CompanySettings>) => {
    updateCompanyDb(
      (db) => {
        const nextSettings = { ...db.settings, ...patch };
        const updatingPersonal =
          patch.personalName !== undefined ||
          patch.personalEmail !== undefined ||
          patch.personalPhone !== undefined ||
          patch.personalDesignation !== undefined ||
          patch.personalDepartment !== undefined;
        return {
          ...db,
          name: patch.companyName ?? db.name,
          settings: nextSettings,
          team: updatingPersonal
            ? db.team.map((m) =>
                m.id === state.currentUserId
                  ? {
                      ...m,
                      name: nextSettings.personalName,
                      email: nextSettings.personalEmail,
                      phone: nextSettings.personalPhone,
                      designation: nextSettings.personalDesignation,
                    }
                  : m
              )
            : db.team,
        };
      },
      { action: 'Settings Saved', module: 'Settings', details: 'Company & profile configuration persisted locally' }
    );
    addToast({ type: 'success', title: 'Configuration Saved', description: 'Changes saved to company database.' });
  };

  return (
    <CRMContext.Provider
      value={{
        isAuthenticated: state.isAuthenticated,
        currentUserId: state.currentUserId,
        currentEmployee,
        activeRole: state.activeRole,
        company,
        workspace: company,
        toasts,
        quickCreateModal,
        setQuickCreateModal,
        addToast,
        dismissToast,
        loginDemo,
        logoutDemo,
        switchEmployee,
        switchRole,
        resetDemoData,
        canAccess,
        canPerform,
        addLead,
        updateLead,
        deleteLead,
        addLeadNote,
        convertLead,
        addContact,
        updateContact,
        deleteContact,
        addContactNote,
        addCompany,
        updateCompany,
        deleteCompany,
        addCompanyNote,
        addDeal,
        updateDeal,
        deleteDeal,
        addDealNote,
        addTask,
        updateTask,
        deleteTask,
        addEvent,
        updateEvent,
        deleteEvent,
        addProduct,
        updateProduct,
        deleteProduct,
        addQuotation,
        updateQuotation,
        deleteQuotation,
        duplicateQuotation,
        convertQuotationToInvoice,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        recordPayment,
        addCampaign,
        updateCampaign,
        deleteCampaign,
        sendSimulatedMessage,
        startConversation,
        markConversationRead,
        addTicket,
        updateTicket,
        deleteTicket,
        addTicketReply,
        addAutomation,
        toggleAutomation,
        runSimulatedAutomation,
        deleteAutomation,
        inviteTeamMember,
        updateTeamMember,
        addDocument,
        deleteDocument,
        toggleIntegration,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
