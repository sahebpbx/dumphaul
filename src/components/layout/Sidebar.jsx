import { useState } from 'react';
import { Link, useLocation, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Package,
  Users,
  Building2,
  FileText,
  DollarSign,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bell,
  AlertTriangle,
  Menu,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store';
import { Badge } from '../ui';
import { getExpiryCounts } from '../../services/expiry.js';

const navigation = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { key: 'fleet', label: 'Fleet', icon: Truck, href: '/fleet' },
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

const Sidebar = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const { trucks, trailers, drivers, ui } = useAppStore();
  const currentRole = ui.currentRole || 'Admin';
  const navItems = roleNavigation[currentRole] || navigation;

  const expiryCounts = getExpiryCounts(trucks, trailers, drivers);
  const hasExpiries = expiryCounts.total > 0;

  const [expandedGroups, setExpandedGroups] = useState({
    fleet: true,
    operations: true,
    business: true,
    finance: true,
  });

  const toggleGroup = (group) => {
    setExpandedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  if (collapsed) {
    return (
      <aside
        className="fixed left-0 top-0 z-40 w-16 h-screen bg-slate-950 dark:bg-slate-950 border-r border-slate-800 flex flex-col transition-all duration-300"
        role="navigation"
        aria-label="Main navigation (collapsed)"
      >
        <div className="flex items-center justify-center h-16 border-b border-slate-800">
          <Link to="/" className="text-brand-amber" aria-label="HaulFlow Home">
            <span className="text-2xl font-bold">HF</span>
          </Link>
        </div>
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto" aria-label="Navigation">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to={item.href}
                className={`
                  flex items-center justify-center w-12 h-12 rounded-xl
                  transition-all duration-200
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                  }
                `}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-6 h-6" />
              </Link>
            );
          })}
        </nav>
        <div className="p-2 border-t border-slate-800">
          <button
            onClick={onToggle}
            className="w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="fixed left-0 top-0 z-40 w-64 h-screen bg-slate-950 dark:bg-slate-950 border-r border-slate-800 flex flex-col transition-all duration-300"
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800">
        <Link to="/" className="flex items-center gap-2" aria-label="HaulFlow Home">
          <div className="w-8 h-8 rounded-lg bg-brand-amber flex items-center justify-center">
            <Truck className="w-5 h-5 text-slate-950" />
          </div>
          <span className="text-xl font-bold text-white">HaulFlow</span>
        </Link>
        <button
          onClick={onToggle}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors lg:hidden"
          aria-label="Collapse sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation">
        {/* Fleet Group */}
        <div>
          <button
            onClick={() => toggleGroup('fleet')}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors"
            aria-expanded={expandedGroups.fleet ? 'true' : 'false'}
          >
            <span>Fleet</span>
            <ChevronRight className={`w-4 h-4 transition-transform ${expandedGroups.fleet ? 'rotate-90' : ''}`} />
          </button>
          {expandedGroups.fleet && (
            <div className="space-y-1 mt-1 ml-2 border-l border-slate-800 pl-2">
              <NavLink
                to="/fleet"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
                aria-current={location.pathname === '/fleet' ? 'page' : undefined}
              >
                <Truck className="w-5 h-5 flex-shrink-0" />
                Trucks
              </NavLink>
              <NavLink
                to="/fleet/trailers"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Package className="w-5 h-5 flex-shrink-0" />
                Trailers
              </NavLink>
            </div>
          )}
        </div>

        {/* Operations Group */}
        <div>
          <button
            onClick={() => toggleGroup('operations')}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors mt-4"
            aria-expanded={expandedGroups.operations ? 'true' : 'false'}
          >
            <span>Operations</span>
            <ChevronRight className={`w-4 h-4 transition-transform ${expandedGroups.operations ? 'rotate-90' : ''}`} />
          </button>
          {expandedGroups.operations && (
            <div className="space-y-1 mt-1 ml-2 border-l border-slate-800 pl-2">
              <NavLink
                to="/dispatch"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Package className="w-5 h-5 flex-shrink-0" />
                Dispatch
              </NavLink>
              <NavLink
                to="/drivers"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Users className="w-5 h-5 flex-shrink-0" />
                Drivers
              </NavLink>
            </div>
          )}
        </div>

        {/* Business Group */}
        <div>
          <button
            onClick={() => toggleGroup('business')}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors mt-4"
            aria-expanded={expandedGroups.business.toString()}
          >
            <span>Business</span>
            <ChevronRight className={`w-4 h-4 transition-transform ${expandedGroups.business ? 'rotate-90' : ''}`} />
          </button>
          {expandedGroups.business && (
            <div className="space-y-1 mt-1 ml-2 border-l border-slate-800 pl-2">
              <NavLink
                to="/clients"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Building2 className="w-5 h-5 flex-shrink-0" />
                Clients
              </NavLink>
              <NavLink
                to="/vendors"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Building2 className="w-5 h-5 flex-shrink-0" />
                Vendors
              </NavLink>
            </div>
          )}
        </div>

        {/* Finance Group */}
        <div>
          <button
            onClick={() => toggleGroup('finance')}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors mt-4"
            aria-expanded={expandedGroups.finance.toString()}
          >
            <span>Finance</span>
            <ChevronRight className={`w-4 h-4 transition-transform ${expandedGroups.finance ? 'rotate-90' : ''}`} />
          </button>
          {expandedGroups.finance && (
            <div className="space-y-1 mt-1 ml-2 border-l border-slate-800 pl-2">
              <NavLink
                to="/invoices"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <FileText className="w-5 h-5 flex-shrink-0" />
                Invoices
              </NavLink>
              <NavLink
                to="/payroll"
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors duration-150
                  ${isActive
                    ? 'bg-brand-amber/20 text-brand-amber'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <DollarSign className="w-5 h-5 flex-shrink-0" />
                Payroll
              </NavLink>
            </div>
          )}
        </div>

        {/* Dashboard & Settings */}
        <NavLink
          to="/"
          className={({ isActive }) => `
            flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
            transition-colors duration-150 mt-4
            ${isActive
              ? 'bg-brand-amber/20 text-brand-amber'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }
          `}
        >
          <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
          Dashboard
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) => `
            flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
            transition-colors duration-150
            ${isActive
              ? 'bg-brand-amber/20 text-brand-amber'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }
          `}
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          Settings
        </NavLink>
      </nav>

      {/* Expiry Alerts */}
      {hasExpiries && (
        <div className="mx-3 mb-4 p-3 rounded-lg bg-red-900/20 border border-red-900/50">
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

      <div className="p-3 border-t border-slate-800">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Collapse</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;