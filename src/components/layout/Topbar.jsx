import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  Bell,
  Moon,
  Sun,
  User,
  LogOut,
  ChevronDown,
  ChevronUp,
  Building2,
  Shield,
  Calculator,
  Palette,
  Truck,
} from 'lucide-react';
import { useAppStore } from '../../store';
import { Button, Badge, Avatar } from '../ui';
import { toast } from '../ui/Toast';

const roleOptions = [
  { value: 'Admin', label: 'Admin', icon: Shield, description: 'Full access to all features' },
  { value: 'Dispatcher', label: 'Dispatcher', icon: Truck, description: 'Manage fleet, dispatch, drivers' },
  { value: 'Accountant', label: 'Accountant', icon: Calculator, description: 'Invoices, payroll, vendors' },
];

const Topbar = ({ onMenuClick }) => {
  const { settings, ui, toggleDarkMode, setRole } = useAppStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const userMenuRef = useRef(null);
  const roleMenuRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) {
        setShowRoleMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRoleChange = (role) => {
    setRole(role);
    setShowRoleMenu(false);
    toast.success('Role changed', `Switched to ${role} view`);
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const currentRole = roleOptions.find(r => r.value === ui.currentRole) || roleOptions[0];

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-16 bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800"
      role="banner"
    >
      <div className="h-full px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Left: Mobile menu + Page title */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="hidden md:block">
            <Link to="/" className="flex items-center gap-2 text-brand-amber hover:opacity-80 transition-opacity">
              <span className="text-xl font-bold">HaulFlow</span>
            </Link>
          </div>
        </div>

        {/* Center: Role switcher (desktop) */}
        <div className="hidden md:flex items-center gap-2 flex-1 justify-center">
          <div ref={roleMenuRef} className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={`
                flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium
                transition-colors duration-150
                ${settings.darkMode
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }
              `}
              aria-haspopup="true"
              aria-expanded={showRoleMenu}
              aria-label="Switch role"
            >
              <currentRole.icon className="w-4 h-4" />
              <span>{currentRole.label}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showRoleMenu ? 'rotate-180' : ''}`} />
            </button>
            {showRoleMenu && (
              <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-2 animate-fade-in z-20">
                {roleOptions.map(role => (
                  <button
                    key={role.value}
                    onClick={() => handleRoleChange(role.value)}
                    className={`
                      w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left
                      transition-colors
                      ${ui.currentRole === role.value
                        ? 'bg-brand-amber/10 text-brand-amber dark:bg-brand-amber/20'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }
                    `}
                  >
                    <role.icon className="w-4 h-4" />
                    <div className="flex-1 text-left">
                      <p className="font-medium">{role.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{role.description}</p>
                    </div>
                    {ui.currentRole === role.value && (
                      <span className="text-brand-amber">✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
              aria-label="Notifications"
              aria-expanded={showNotifications}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            {showNotifications && (
              <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 animate-fade-in z-20">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                  <h3 className="font-medium text-slate-900 dark:text-slate-100">Notifications</h3>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  <div className="p-4 text-center text-slate-500 dark:text-slate-400 text-sm">
                    No new notifications
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={settings.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {settings.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* User menu */}
          <div ref={userMenuRef} className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-haspopup="true"
              aria-expanded={showUserMenu}
              aria-label="User menu"
            >
              <div className="w-8 h-8 rounded-full bg-brand-amber/20 flex items-center justify-center">
                <span className="text-sm font-medium text-brand-amber">
                  {getInitials('Demo User')}
                </span>
              </div>
              <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-300">
                Demo User
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
            </button>
            {showUserMenu && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-2 animate-fade-in z-20">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Demo User</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">admin@haulflow.demo</p>
                </div>
                <div className="py-1">
                  <Link
                    to="/settings"
                    className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <Palette className="w-4 h-4" />
                    Appearance
                  </Link>
                  <button
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => {
                      setShowUserMenu(false);
                      toast.info('Demo Mode', 'Sign out not available in demo');
                    }}
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;