import { useState } from 'react';
import { Link, useLocation, NavLink } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  LayoutDashboard,
  Truck,
  Package,
  Users,
  Building2,
  FileText,
  DollarSign,
  Settings,
  X,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Bell,
  AlertTriangle,
  Moon,
  Sun,
  Shield,
  Calculator,
} from 'lucide-react';
import { useAppStore } from '../../store';
import { Badge } from '../ui';
import { toast } from '../ui/Toast';
import { getExpiryCounts } from '../../services/expiry.js';

const navigation = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { key: 'fleet', label: 'Fleet', icon: Truck, href: '/fleet', children: [
    { key: 'trucks', label: 'Trucks', href: '/fleet' },
    { key: 'trailers', label: 'Trailers', href: '/fleet/trailers' },
  ]},
  { key: 'dispatch', label: 'Dispatch', icon: Package, href: '/dispatch' },
  { key: 'drivers', label: 'Drivers', icon: Users, href: '/drivers' },
  { key: 'clients', label: 'Clients', icon: Building2, href: '/clients' },
  { key: 'vendors', label: 'Vendors', icon: Building2, href: '/vendors' },
  { key: 'invoices', label: 'Invoices', icon: FileText, href: '/invoices' },
  { key: 'payroll', label: 'Payroll', icon: DollarSign, href: '/payroll' },
  { key: 'settings', label: 'Settings', icon: Settings, href: '/settings' },
];

const roleNavigation = {
  Admin: navigation,
  Dispatcher: navigation.filter(n => ['dashboard', 'fleet', 'dispatch', 'drivers', 'clients', 'vendors'].includes(n.key)),
  Accountant: navigation.filter(n => ['dashboard', 'invoices', 'payroll', 'clients', 'vendors', 'settings'].includes(n.key)),
};

const roleOptions = [
  { value: 'Admin', label: 'Admin', icon: Shield, description: 'Full access to all features' },
  { value: 'Dispatcher', label: 'Dispatcher', icon: Truck, description: 'Manage fleet, dispatch, drivers' },
  { value: 'Accountant', label: 'Accountant', icon: Calculator, description: 'Invoices, payroll, vendors' },
];

const MobileNav = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { trucks, trailers, drivers, ui, toggleDarkMode, settings, setRole } = useAppStore();
  const currentRole = ui.currentRole || 'Admin';
  const navItems = roleNavigation[currentRole] || navigation;

  const expiryCounts = getExpiryCounts(trucks, trailers, drivers);
  const hasExpiries = expiryCounts.total > 0;

  const [expandedItems, setExpandedItems] = useState({});
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const toggleItem = (key) => {
    setExpandedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRoleChange = (role) => {
    setRole(role);
    setShowRoleMenu(false);
    toast.success('Role changed', `Switched to ${role} view`);
  };

  const currentRoleObj = roleOptions.find(r => r.value === currentRole) || roleOptions[0];

  if (!isOpen) return null;

  const navContent = (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 left-0 w-72 max-w-full bg-slate-950 dark:bg-slate-950 border-r border-slate-800 flex flex-col animate-slide-in-left">
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800">
          <Link to="/" className="flex items-center gap-2" aria-label="HaulFlow Home" onClick={onClose}>
            <div className="w-8 h-8 rounded-lg bg-brand-amber flex items-center justify-center">
              <Truck className="w-5 h-5 text-slate-950" />
            </div>
            <span className="text-xl font-bold text-white">HaulFlow</span>
          </Link>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            aria-label="Close menu"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Role Switcher */}
        <div className="px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50">
            <currentRoleObj.icon className="w-5 h-5 text-brand-amber" />
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{currentRoleObj.label}</p>
              <p className="text-xs text-slate-400">{currentRoleObj.description}</p>
            </div>
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="p-1 rounded text-slate-400 hover:text-white"
            >
              <ChevronDown className={`w-5 h-5 transition-transform ${showRoleMenu ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {showRoleMenu && (
            <div className="mt-2 space-y-1 animate-fade-in">
              {roleOptions.map(role => (
                <button
                  key={role.value}
                  onClick={() => handleRoleChange(role.value)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left
                    transition-colors
                    ${currentRole === role.value
                      ? 'bg-brand-amber/20 text-brand-amber'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }
                  `}
                >
                  <role.icon className="w-4 h-4" />
                  <div className="flex-1 text-left">
                    <p className="font-medium">{role.label}</p>
                    <p className="text-xs text-slate-500">{role.description}</p>
                  </div>
                  {currentRole === role.value && <span className="text-brand-amber">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
            const hasChildren = item.children && item.children.length > 0;
            const isExpanded = expandedItems[item.key];

            if (hasChildren) {
              return (
                <div key={item.key}>
                  <button
                    onClick={() => toggleItem(item.key)}
                    className={`
                      w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium
                      transition-colors duration-150
                      ${isActive
                        ? 'bg-brand-amber/20 text-brand-amber'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }
                    `}
                    aria-expanded={isExpanded}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="w-5 h-5 flex-shrink-0" />
                      {item.label}
                    </span>
                    <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''} text-slate-400`} />
                  </button>
                  {isExpanded && (
                    <div className="space-y-1 mt-1 ml-2 border-l border-slate-800 pl-2 animate-fade-in">
                      {item.children.map(child => (
                        <NavLink
                          key={child.key}
                          to={child.href}
                          onClick={onClose}
                          className={({ isActive }) => `
                            flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                            transition-colors duration-150
                            ${isActive
                              ? 'bg-brand-amber/20 text-brand-amber'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }
                          `}
                        >
                          {child.icon ? <child.icon className="w-4 h-4" /> : <Package className="w-4 h-4" />}
                          {child.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.key}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Expiry Alerts */}
        {hasExpiries && (
          <div className="mx-3 mb-4 p-3 rounded-lg bg-red-900/20 border border-red-900/50 animate-fade-in">
            <div className="flex items-center gap-2 text-red-400 mb-2">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">Expiry Alerts</span>
              <Badge variant="danger" size="xs">{expiryCounts.total}</Badge>
            </div>
            <p className="text-xs text-slate-400">
              {expiryCounts.expired} expired, {expiryCounts.expiring} expiring soon
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <button
            onClick={toggleDarkMode}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {settings.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {settings.darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          <Link
            to="/settings"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </div>
      </div>
    </div>
  );

  return createPortal(navContent, document.body);
};

export default MobileNav;