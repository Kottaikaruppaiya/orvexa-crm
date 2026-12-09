import React, { useState, useMemo, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  Users,
  Building2,
  Kanban,
  CheckSquare,
  CalendarDays,
  Package,
  FileSpreadsheet,
  ReceiptIndianRupee,
  FolderOpen,
  Megaphone,
  MessageSquare,
  LifeBuoy,
  Workflow,
  BarChart3,
  UserCog,
  Plug,
  Bell,
  Settings,
  UserCircle2,
  Search,
  Plus,
  HelpCircle,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  LogOut,
  RotateCcw,
  Sun,
  Moon,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { ModuleKey, UserRole } from '../types/crm';
import { INTERNAL_ROLES } from '../utils/rbac';
import { Modal } from './UI';
import { formatINR } from '../utils/format';

interface NavItem {
  label: string;
  to: string;
  module: ModuleKey;
  icon: React.ReactNode;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/', module: 'dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    ],
  },
  {
    title: 'CUSTOMER MANAGEMENT',
    items: [
      { label: 'Leads', to: '/leads', module: 'leads', icon: <Target className="w-4 h-4" /> },
      { label: 'Contacts', to: '/contacts', module: 'contacts', icon: <Users className="w-4 h-4" /> },
      { label: 'Companies', to: '/companies', module: 'companies', icon: <Building2 className="w-4 h-4" /> },
      { label: 'Deals & Sales Pipeline', to: '/deals', module: 'deals', icon: <Kanban className="w-4 h-4" /> },
    ],
  },
  {
    title: 'BUSINESS OPERATIONS',
    items: [
      { label: 'Products & Services', to: '/products', module: 'products', icon: <Package className="w-4 h-4" /> },
      { label: 'Quotations', to: '/quotations', module: 'quotations', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { label: 'Invoices & Payments', to: '/invoices', module: 'invoices', icon: <ReceiptIndianRupee className="w-4 h-4" /> },
      { label: 'Tasks & Activities', to: '/tasks', module: 'tasks', icon: <CheckSquare className="w-4 h-4" /> },
      { label: 'Calendar', to: '/calendar', module: 'calendar', icon: <CalendarDays className="w-4 h-4" /> },
      { label: 'Documents', to: '/documents', module: 'documents', icon: <FolderOpen className="w-4 h-4" /> },
    ],
  },
  {
    title: 'ENGAGEMENT',
    items: [
      { label: 'Marketing', to: '/marketing', module: 'marketing', icon: <Megaphone className="w-4 h-4" /> },
      { label: 'Communication', to: '/communication', module: 'communication', icon: <MessageSquare className="w-4 h-4" /> },
      { label: 'Customer Support', to: '/support', module: 'support', icon: <LifeBuoy className="w-4 h-4" /> },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { label: 'Automation', to: '/automation', module: 'automation', icon: <Workflow className="w-4 h-4" /> },
      { label: 'Reports & Analytics', to: '/reports', module: 'reports', icon: <BarChart3 className="w-4 h-4" /> },
      { label: 'Employee Management', to: '/employees', module: 'employees', icon: <UserCog className="w-4 h-4" /> },
      { label: 'Integrations', to: '/integrations', module: 'integrations', icon: <Plug className="w-4 h-4" /> },
      { label: 'Notifications', to: '/notifications', module: 'notifications', icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    title: 'CONFIGURATION',
    items: [
      { label: 'Settings', to: '/settings', module: 'settings', icon: <Settings className="w-4 h-4" /> },
      { label: 'My Profile', to: '/profile', module: 'profile', icon: <UserCircle2 className="w-4 h-4" /> },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    company,
    activeRole,
    switchRole,
    logoutDemo,
    resetDemoData,
    setQuickCreateModal,
    updateSettings,
    canAccess,
    canPerform,
  } = useCRM();

  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimerRef = useRef<number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const unreadCount = company.notifications.filter((n) => !n.read).length;
  const brandColor = company.settings.brandColor || '#5146E5';

  const visibleSections = useMemo(() => {
    return NAV_SECTIONS.map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => canAccess(item.module)),
    })).filter((sec) => sec.items.length > 0);
  }, [canAccess]);

  const currentPageTitle = useMemo(() => {
    for (const sec of NAV_SECTIONS) {
      const found = sec.items.find((i) => i.to === location.pathname || (i.to === '/employees' && location.pathname === '/team'));
      if (found) return found.label;
    }
    return 'Dashboard';
  }, [location.pathname]);

  const quickCreateOptions = useMemo(() => {
    if (!canPerform('create')) return [];
    return (
      [
        { key: 'lead' as const, label: 'New Lead', module: 'leads' as ModuleKey },
        { key: 'contact' as const, label: 'New Contact', module: 'contacts' as ModuleKey },
        { key: 'deal' as const, label: 'New Deal', module: 'deals' as ModuleKey },
        { key: 'task' as const, label: 'New Task', module: 'tasks' as ModuleKey },
      ]
    ).filter((opt) => canAccess(opt.module));
  }, [canAccess, canPerform]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; title: string; subtitle: string; route: string }[] = [];
    if (canAccess('leads')) {
      company.leads.forEach((l) => {
        if (l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q)) {
          results.push({ type: 'Lead', title: l.name, subtitle: `${l.company} · ${l.status}`, route: '/leads' });
        }
      });
    }
    if (canAccess('contacts')) {
      company.contacts.forEach((c) => {
        if (c.name.toLowerCase().includes(q) || c.companyName.toLowerCase().includes(q)) {
          results.push({ type: 'Contact', title: c.name, subtitle: `${c.designation} · ${c.companyName}`, route: '/contacts' });
        }
      });
    }
    if (canAccess('companies')) {
      company.companies.forEach((c) => {
        if (c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)) {
          results.push({ type: 'Company', title: c.name, subtitle: `${c.industry} · ${c.city}`, route: '/companies' });
        }
      });
    }
    if (canAccess('deals')) {
      company.deals.forEach((d) => {
        if (d.title.toLowerCase().includes(q) || d.companyName.toLowerCase().includes(q)) {
          results.push({ type: 'Deal', title: d.title, subtitle: `${d.stage} · ${formatINR(d.amount)}`, route: '/deals' });
        }
      });
    }
    if (canAccess('support')) {
      company.tickets.forEach((t) => {
        if (t.subject.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().includes(q)) {
          results.push({ type: 'Ticket', title: `${t.ticketNumber} · ${t.subject}`, subtitle: t.status, route: '/support' });
        }
      });
    }
    return results.slice(0, 8);
  }, [searchQuery, company, canAccess]);

  const userInitials = (company.settings.personalName || 'RS')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const companyInitials = (company.settings.companyName || 'SC')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleNavScroll = () => {
    setIsScrolling(true);
    if (scrollTimerRef.current) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, 900);
  };

  const renderSidebarInner = (isMobile: boolean) => {
    const isNarrow = collapsed && !isMobile;
    return (
      <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 select-none overflow-hidden">
        {/* Fixed Company Brand Header */}
        <div className="sidebar-header h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              if (isMobile) setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            {company.settings.logoDataUrl ? (
              <img
                src={company.settings.logoDataUrl}
                alt={company.settings.companyName}
                className="w-8 h-8 rounded-lg object-cover bg-white border border-slate-700 shrink-0"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-display text-xs font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {companyInitials}
              </div>
            )}
            {!isNarrow && (
              <div className="min-w-0">
                <div className="font-display text-sm font-bold tracking-tight text-white truncate">
                  {company.settings.companyName}
                </div>
                <div className="text-[11px] text-slate-400 truncate">Company CRM</div>
              </div>
            )}
          </button>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Independently Scrollable Navigation */}
        <nav
          onScroll={handleNavScroll}
          className={`sidebar-navigation px-3 py-3.5 space-y-5 ${isScrolling ? 'is-scrolling' : ''}`}
        >
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!isNarrow && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400/90 uppercase">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive =
                    location.pathname === item.to ||
                    (item.to === '/employees' && location.pathname === '/team');
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => {
                        if (isMobile) setMobileMenuOpen(false);
                      }}
                      title={isNarrow ? item.label : undefined}
                      className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'text-white shadow-xs'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/75'
                      }`}
                      style={isActive ? { backgroundColor: brandColor } : undefined}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {!isNarrow && <span className="truncate">{item.label}</span>}
                      {!isNarrow && item.to === '/notifications' && unreadCount > 0 && (
                        <span className="ml-auto text-[11px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300">
                          {unreadCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Fixed User Profile Footer */}
        <div className="sidebar-footer p-3 border-t border-slate-800/80 bg-[#0F172A]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigate('/profile');
                if (isMobile) setMobileMenuOpen(false);
              }}
              title={isNarrow ? `${company.settings.personalName} (${activeRole})` : 'Open My Profile'}
              className={`flex-1 min-w-0 flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-slate-800/80 transition-colors text-left cursor-pointer ${
                location.pathname === '/profile' ? 'bg-slate-800' : ''
              }`}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: brandColor }}
              >
                {userInitials}
              </div>
              {!isNarrow && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {company.settings.personalName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{activeRole}</div>
                </div>
              )}
            </button>
            {!isNarrow && (
              <button
                type="button"
                onClick={logoutDemo}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-slate-950 text-[#182230] dark:text-slate-100">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`sidebar hidden lg:flex z-40 border-r border-slate-800 transition-[width] duration-150 ${
          collapsed ? 'w-[72px]' : 'w-[250px]'
        } no-print`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Slide-In Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full shadow-2xl overflow-hidden">{renderSidebarInner(true)}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell (independently scrollable viewport) */}
      <div
        className={`main-content-shell min-h-screen flex flex-col min-w-0 transition-[padding] duration-150 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[250px]'
        }`}
      >
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate max-w-[140px] sm:max-w-none">{company.settings.companyName}</span>
                <span>/</span>
                <span className="text-[#182230] dark:text-slate-200 font-medium truncate">
                  {currentPageTitle}
                </span>
              </div>
            </div>
          </div>

          {/* Global Search */}
          <div className="hidden md:block relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads, contacts, accounts, deals..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#182230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5146E5] focus:bg-white dark:focus:bg-slate-900"
            />
            {searchFocused && searchQuery.trim() !== '' && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">No matching company records found</div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => {
                          navigate(res.route);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#182230] dark:text-white truncate">{res.title}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{res.subtitle}</div>
                        </div>
                        <span className="text-[11px] font-medium text-[#5146E5] shrink-0">{res.type}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {quickCreateOptions.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQuickMenuOpen(!quickMenuOpen)}
                  className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold flex items-center gap-1.5 transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: brandColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quick Create</span>
                </button>
                {quickMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-1.5 z-40">
                    {quickCreateOptions.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setQuickMenuOpen(false);
                          setQuickCreateModal(item.key);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#182230] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Notification Bell */}
            {canAccess('notifications') && (
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-md bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Help Icon */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="System Guide"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Profile & Role Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div
                  className="w-7 h-7 rounded-lg font-display text-xs font-bold flex items-center justify-center text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  {userInitials}
                </div>
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-semibold text-[#182230] dark:text-white leading-none">
                    {company.settings.personalName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-none">
                    {activeRole}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-2 z-40">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-semibold text-[#182230] dark:text-white">
                      {company.settings.personalName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{company.settings.personalEmail}</div>
                  </div>

                  <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Switch Internal Role
                    </label>
                    <select
                      value={activeRole}
                      onChange={(e) => switchRole(e.target.value as UserRole)}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#182230] dark:text-white"
                    >
                      {INTERNAL_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <UserCircle2 className="w-3.5 h-3.5" />
                      <span>My Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ theme: company.settings.theme === 'dark' ? 'light' : 'dark' });
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      {company.settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                      <span>Switch to {company.settings.theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        resetDemoData();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Company Data</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logoutDemo();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Help Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title={`${company.settings.companyName} CRM Guide`}
        subtitle="Internal business & customer operations reference"
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            <strong>Unified Company Database:</strong> Every employee works inside{' '}
            <span className="font-semibold text-[#182230] dark:text-white">{company.settings.companyName}</span>. Leads, client accounts, quotations, invoices, tickets, and tasks share the same centralized ledger.
          </p>
          <p>
            <strong>Role-Based Access Control:</strong> Use the role switcher in the top-right menu to verify permissions across Company Owner, Administrator, Sales Manager, Sales Executive, Marketing Manager, Support Agent, Accountant, and Viewer.
          </p>
          <p>
            <strong>Company Configuration:</strong> Administrators and Owners can update the company logo, GSTIN, business registration details, branding color, and quotation/invoice prefixes in Settings.
          </p>
        </div>
      </Modal>
    </div>
  );
};
