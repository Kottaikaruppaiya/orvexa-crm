export type UserRole =
  | 'Company Owner'
  | 'Administrator'
  | 'Sales Manager'
  | 'Sales Executive'
  | 'Marketing Manager'
  | 'Support Agent'
  | 'Accountant'
  | 'Viewer';

export type ModuleKey =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'products'
  | 'quotations'
  | 'invoices'
  | 'tasks'
  | 'calendar'
  | 'documents'
  | 'marketing'
  | 'communication'
  | 'support'
  | 'automation'
  | 'reports'
  | 'employees'
  | 'integrations'
  | 'notifications'
  | 'settings'
  | 'profile';

export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'Qualified'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export type LeadSource =
  | 'Website'
  | 'Referral'
  | 'Social Media'
  | 'Google Ads'
  | 'Direct'
  | 'WhatsApp';

export interface NoteEntry {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  entityType: 'lead' | 'contact' | 'company' | 'deal' | 'ticket';
  entityId: string;
  type: 'Call' | 'Email' | 'Meeting' | 'Note' | 'Status Change' | 'System';
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: LeadStage;
  score: number;
  estimatedValue: number;
  owner: string;
  city: string;
  createdAt: string;
  notes: NoteEntry[];
  convertedContactId?: string;
  convertedDealId?: string;
}

export type ContactCategory = 'Enterprise' | 'Mid-Market' | 'Channel Partner' | 'Architect / Consultant' | 'Government' | 'VIP';

export interface Contact {
  id: string;
  name: string;
  designation: string;
  companyId: string;
  companyName: string;
  email: string;
  phone: string;
  location: string;
  category: ContactCategory;
  owner: string;
  tags: string[];
  createdAt: string;
  notes: NoteEntry[];
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  website: string;
  phone: string;
  address: string;
  city: string;
  gstin: string;
  annualRevenue: number;
  employees: number;
  owner: string;
  createdAt: string;
  notes: NoteEntry[];
}

export type DealStage = 'Qualification' | 'Discovery' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

export interface Deal {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  contactId: string;
  contactName: string;
  amount: number;
  stage: DealStage;
  probability: number;
  owner: string;
  expectedCloseDate: string;
  createdAt: string;
  lossReason?: string;
  notes: NoteEntry[];
}

export type TaskType = 'Call' | 'Meeting' | 'Email' | 'Follow-up' | 'To-do';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: string;
  dueDate: string;
  reminder?: string;
  relatedType?: 'Lead' | 'Contact' | 'Deal' | 'Company';
  relatedId?: string;
  relatedName?: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  type: 'Site Visit' | 'Client Meeting' | 'Review' | 'Demo' | 'Follow-up';
  location: string;
  participants: string[];
  contactId?: string;
  contactName?: string;
  dealId?: string;
  dealTitle?: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  unit: string;
  price: number;
  taxRate: number;
  stockQuantity: number;
  status: 'Active' | 'Low Stock' | 'Out of Stock' | 'Service';
}

export interface LineItem {
  id: string;
  productId: string;
  productName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
}

export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';

export interface Quotation {
  id: string;
  quotationNumber: string;
  customerId: string;
  customerName: string;
  companyId: string;
  companyName: string;
  date: string;
  validUntil: string;
  items: LineItem[];
  gstType: 'CGST_SGST' | 'IGST';
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  totalAmount: number;
  terms: string;
  status: QuotationStatus;
  owner: string;
  convertedInvoiceId?: string;
}

export type InvoiceStatus = 'Draft' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';
export type PaymentMethod = 'UPI' | 'Bank Transfer' | 'Cash' | 'Card';

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference: string;
  recordedBy: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  companyName: string;
  companyGstin: string;
  billingAddress: string;
  shippingAddress: string;
  date: string;
  dueDate: string;
  items: LineItem[];
  gstType: 'CGST_SGST' | 'IGST';
  subtotal: number;
  discountTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  paidAmount: number;
  status: InvoiceStatus;
  payments: PaymentRecord[];
  quotationRef?: string;
}

export type CampaignType = 'Email' | 'WhatsApp' | 'SMS' | 'Social Media';
export type CampaignStatus = 'Draft' | 'Scheduled' | 'Active' | 'Completed';

export interface Campaign {
  id: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  segment: string;
  budget: number;
  spent: number;
  audienceCount: number;
  leadsGenerated: number;
  conversionRate: number;
  startDate: string;
  endDate: string;
  owner: string;
  description: string;
}

export interface MessageItem {
  id: string;
  sender: 'Agent' | 'Customer';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  channel: 'Email' | 'WhatsApp' | 'SMS' | 'Calls';
  contactId: string;
  contactName: string;
  companyName: string;
  contactPhone: string;
  contactEmail: string;
  subject?: string;
  lastMessageAt: string;
  unread: boolean;
  callDuration?: string;
  callOutcome?: 'Connected' | 'Missed' | 'Voicemail' | 'Scheduled';
  messages: MessageItem[];
}

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Open' | 'In Progress' | 'Waiting' | 'Resolved' | 'Closed';

export interface TicketReply {
  id: string;
  author: string;
  role: 'Customer' | 'Agent';
  isInternal: boolean;
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  customerId: string;
  customerName: string;
  companyName: string;
  category: 'Delivery & Logistics' | 'Billing & GST' | 'Quality Assurance' | 'Technical Support' | 'Account Access';
  priority: TicketPriority;
  assignedAgent: string;
  status: TicketStatus;
  createdAt: string;
  firstResponseTime: string;
  replies: TicketReply[];
}

export interface AutomationExecution {
  id: string;
  timestamp: string;
  triggerRecord: string;
  result: 'Simulated Success' | 'Skipped';
  details: string;
}

export interface AutomationWorkflow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  trigger: string;
  condition: string;
  action: string;
  runsCount: number;
  lastRunAt: string;
  executions: AutomationExecution[];
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: 'Sales' | 'Engineering' | 'Operations' | 'Marketing' | 'Support' | 'Finance' | 'Executive';
  role: UserRole;
  status: 'Active' | 'Inactive';
  monthlyTarget: number;
  achievedRevenue: number;
  dealsClosed: number;
  joinedDate: string;
  designation?: string;
  location?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: 'PDF' | 'Spreadsheet' | 'Contract' | 'Blueprint' | 'Image' | 'Document';
  category: 'Contracts' | 'Blueprints & Specs' | 'Proposals' | 'Invoices' | 'Compliance';
  size: string;
  uploadedAt: string;
  owner: string;
  relatedType?: 'Contact' | 'Company' | 'Deal';
  relatedId?: string;
  relatedName?: string;
  previewContent?: string;
  dataUrl?: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  lastSync?: string;
  configNote?: string;
}

export interface NotificationItem {
  id: string;
  type: 'Lead' | 'Payment' | 'Task' | 'Deal' | 'Support';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetRoute: string;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  logoDataUrl?: string;
  brandColor: string;
  gstin: string;
  pan: string;
  registrationNumber: string; // CIN / LLPIN
  registrationType: string;
  msmeNumber?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
  currency: 'INR' | 'USD' | 'EUR';
  timezone: string;
  fiscalYearStart: string;
  // Invoice & Quotation settings
  quotationPrefix: string;
  quotationValidityDays: number;
  defaultQuotationTerms: string;
  invoicePrefix: string;
  invoicePaymentTermsDays: number;
  defaultGstMode: 'CGST_SGST' | 'IGST';
  invoiceFooterNote: string;
  // Personal profile (current employee)
  personalName: string;
  personalEmail: string;
  personalPhone: string;
  personalDesignation: string;
  personalDepartment: string;
  // Appearance & preferences
  theme: 'light' | 'dark';
  compactDensity: boolean;
  emailNotifications: boolean;
  inAppAlerts: boolean;
  weeklyDigest: boolean;
  twoFactorRequired: boolean;
  sessionTimeoutMinutes: number;
  leadStages: string[];
  dealStages: string[];
  customFields: { id: string; module: string; label: string; type: string; required: boolean }[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  module: string;
  details: string;
}

export interface CompanyDatabase {
  id: 'skyline_single';
  name: string;
  industry: string;
  leads: Lead[];
  contacts: Contact[];
  companies: Company[];
  deals: Deal[];
  tasks: TaskItem[];
  events: CalendarEvent[];
  products: Product[];
  quotations: Quotation[];
  invoices: Invoice[];
  campaigns: Campaign[];
  conversations: Conversation[];
  tickets: SupportTicket[];
  automations: AutomationWorkflow[];
  team: TeamMember[];
  documents: DocumentItem[];
  integrations: IntegrationItem[];
  notifications: NotificationItem[];
  activities: ActivityEntry[];
  settings: CompanySettings;
  auditLogs: AuditLogEntry[];
}
