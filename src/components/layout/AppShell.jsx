import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileNav from './MobileNav';
import { ToastProvider } from '../ui/Toast';
import { useAppStore } from '../../store';

const AppShell = () => {
  const { ui, toggleSidebar } = useAppStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mounted, setMounted] = useState(true); // Start as true for SSR compatibility

  // Sync local state with store
  useEffect(() => {
    // Could sync sidebar collapsed state here if needed
  }, [ui.sidebarCollapsed]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-amber animate-pulse" />
            <span className="text-xl font-bold text-slate-900 dark:text-white">HaulFlow</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        {/* Mobile Nav Overlay */}
        <MobileNav isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

        {/* Sidebar */}
        <Sidebar
          collapsed={ui.sidebarCollapsed}
          onToggle={toggleSidebar}
        />

        {/* Main Content */}
        <div className={`
          transition-all duration-300
          ${ui.sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'}
        `}>
          {/* Topbar */}
          <Topbar onMenuClick={() => setMobileNavOpen(true)} />

          {/* Page Content */}
          <main
            className="pt-16 pb-8 px-4 md:px-6 lg:px-8"
            role="main"
            id="main-content"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
};

export default AppShell;