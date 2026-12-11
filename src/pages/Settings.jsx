import { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Truck,
  Users,
  DollarSign,
  Palette,
  Moon,
  Sun,
  Bell,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Save,
  Loader2,
  FileText,
  X,
  Mail,
  Minimize2,
  LayoutDashboard,
  Package,
  Menu,
} from 'lucide-react';
import { useAppStore } from '../store';
import {
  formatCurrency,
  formatDate,
} from '../lib/format.js';
import {
  generateId,
  generateInvoiceNumber,
  generateLoadNumber,
  generateUnitNumber,
} from '../lib/id.js';
import { validateForm, validateRequired, validateMin, validateMax, validateEmail, validatePhone, validatePositiveNumber } from '../lib/validators.js';
import { exportAllData, importAllData, clearAllData } from '../services/persistence.js';
import {
  Button,
  Input,
  Select,
  Modal,
  Card,
  Badge,
  Tabs,
  Toast,
  EmptyState,
  Avatar,
  StatCard,
} from '../components/ui';

const initialCompanyInfo = {
  name: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
  phone: '',
  email: '',
  website: '',
  gstNumber: '',
  logo: null, // base64 data URL
};

const initialTaxDefaults = {
  gstRate: 5, // percentage
  hstRate: 13, // Ontario, NB, NL, NS, PEI
  pstRate: 7, // BC, MB, SK, QC (QST)
  defaultTaxType: 'gst', // gst, hst, pst, gst+pst
};

const initialPayrollDefaults = {
  defaultHourlyRate: 2500, // cents
  defaultMileageRate: 150, // cents per km
  defaultPerLoadRate: 5000, // cents
  overtimeMultiplier: 1.5,
  overtimeThreshold: 40, // hours per week
};

const initialUserPreferences = {
  darkMode: 'system', // light, dark, system
  notifications: true,
  emailNotifications: false,
  compactMode: false,
  sidebarCollapsed: false,
};

const provinces = [
  { value: 'AB', label: 'Alberta' },
  { value: 'BC', label: 'British Columbia' },
  { value: 'MB', label: 'Manitoba' },
  { value: 'NB', label: 'New Brunswick' },
  { value: 'NL', label: 'Newfoundland and Labrador' },
  { value: 'NS', label: 'Nova Scotia' },
  { value: 'NT', label: 'Northwest Territories' },
  { value: 'NU', label: 'Nunavut' },
  { value: 'ON', label: 'Ontario' },
  { value: 'PE', label: 'Prince Edward Island' },
  { value: 'QC', label: 'Quebec' },
  { value: 'SK', label: 'Saskatchewan' },
  { value: 'YT', label: 'Yukon' },
];

const taxTypes = [
  { value: 'gst', label: 'GST Only (5%)' },
  { value: 'hst', label: 'HST (13-15%)' },
  { value: 'pst', label: 'PST/QST Only' },
  { value: 'gst+pst', label: 'GST + PST' },
];

const darkModeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Palette },
];

const Settings = () => {
  const {
    settings,
    ui,
    updateSettings,
    trucks,
    trailers,
    drivers,
    clients,
    vendors,
    purchases,
    loads,
    invoices,
    payrollRuns,
    resetStore,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState('company');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importing, setImporting] = useState(false);

  // Form states
  const [companyInfo, setCompanyInfo] = useState({ ...initialCompanyInfo, ...(settings?.companyInfo || {}) });
  const [taxDefaults, setTaxDefaults] = useState({ ...initialTaxDefaults, ...(settings?.taxDefaults || {}) });
  const [payrollDefaults, setPayrollDefaults] = useState({ ...initialPayrollDefaults, ...(settings?.payrollDefaults || {}) });
  const [userPreferences, setUserPreferences] = useState({ ...initialUserPreferences, ...(settings?.userPreferences || {}) });

  // Validation errors
  const [errors, setErrors] = useState({});

  // Apply dark mode preference
  useEffect(() => {
    const root = document.documentElement;
    if (userPreferences.darkMode === 'dark' || (userPreferences.darkMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userPreferences.darkMode]);

  // Watch for system dark mode changes
  useEffect(() => {
    if (userPreferences.darkMode !== 'system') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const root = document.documentElement;
      if (mediaQuery.matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [userPreferences.darkMode]);

  const handleSave = useCallback(async (tab) => {
    setSaving(true);
    setErrors({});

    try {
      const updates = {};
      let validationErrors = {};

      switch (tab) {
        case 'company':
          validationErrors = validateForm(companyInfo, {
            name: [validateRequired, validateMin(2), validateMax(100)],
            email: [validateEmail],
            phone: [validatePhone],
            gstNumber: [validateMax(20)],
            website: [validateMax(200)],
          });
          if (Object.keys(validationErrors).length === 0) {
            updates.companyInfo = companyInfo;
          }
          break;
        case 'tax':
          validationErrors = validateForm(taxDefaults, {
            gstRate: [validateRequired, validatePositiveNumber],
            hstRate: [validateRequired, validatePositiveNumber],
            pstRate: [validateRequired, validatePositiveNumber],
          });
          if (Object.keys(validationErrors).length === 0) {
            updates.taxDefaults = taxDefaults;
          }
          break;
        case 'payroll':
          validationErrors = validateForm(payrollDefaults, {
            defaultHourlyRate: [validateRequired, validatePositiveNumber],
            defaultMileageRate: [validateRequired, validatePositiveNumber],
            defaultPerLoadRate: [validateRequired, validatePositiveNumber],
            overtimeMultiplier: [validateRequired, validatePositiveNumber],
            overtimeThreshold: [validateRequired, validatePositiveNumber],
          });
          if (Object.keys(validationErrors).length === 0) {
            updates.payrollDefaults = payrollDefaults;
          }
          break;
        case 'preferences':
          updates.userPreferences = userPreferences;
          break;
      }

      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setSaving(false);
        return;
      }

      updateSettings(updates);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  }, [companyInfo, taxDefaults, payrollDefaults, userPreferences, updateSettings]);

  const handleExport = useCallback(() => {
    try {
      const data = exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `haulflow-backup-${formatDate(new Date(), 'yyyy-MM-dd')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      Toast.success('Data exported successfully');
    } catch (err) {
      console.error('Export failed:', err);
      Toast.error('Export failed');
    }
  }, []);

  const handleImportFileChange = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        setImportPreview({
          version: data.version || 'unknown',
          timestamp: data.timestamp ? new Date(data.timestamp).toLocaleString() : 'unknown',
          counts: {
            trucks: data.trucks?.length || 0,
            trailers: data.trailers?.length || 0,
            drivers: data.drivers?.length || 0,
            clients: data.clients?.length || 0,
            vendors: data.vendors?.length || 0,
            loads: data.loads?.length || 0,
            invoices: data.invoices?.length || 0,
            payrollRuns: data.payrollRuns?.length || 0,
          },
        });
      } catch (err) {
        setImportPreview({ error: 'Invalid JSON file' });
      }
    };
    reader.readAsText(file);
  }, []);

  const handleImport = useCallback(async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      const text = await importFile.text();
      const data = JSON.parse(text);
      const result = importAllData(data);
      if (result.success) {
        Toast.success(`Imported successfully: ${result.imported} records`);
        setImportModalOpen(false);
        setImportFile(null);
        setImportPreview(null);
        // Reload page to reflect new data
        window.location.reload();
      } else {
        Toast.error(result.error || 'Import failed');
      }
    } catch (err) {
      console.error('Import failed:', err);
      Toast.error('Import failed: ' + err.message);
    } finally {
      setImporting(false);
    }
  }, [importFile]);

  const handleReset = useCallback(async () => {
    setImporting(true); // reuse loading state
    try {
      clearAllData();
      resetStore();
      Toast.success('All data cleared. Demo data will be restored on reload.');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      console.error('Reset failed:', err);
      Toast.error('Reset failed');
    } finally {
      setImporting(false);
      setResetModalOpen(false);
    }
  }, [resetStore]);

  // Logo upload handler
  const handleLogoChange = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Toast.error('Please select an image file');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      Toast.error('Image must be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setCompanyInfo(prev => ({ ...prev, logo: event.target.result }));
    };
    reader.readAsDataURL(file);
  }, []);

  const stats = [
    { label: 'Trucks', value: (trucks || []).filter(t => !t.archived).length, icon: Truck, color: 'text-blue-500' },
    { label: 'Trailers', value: (trailers || []).filter(t => !t.archived).length, icon: Package, color: 'text-green-500' },
    { label: 'Drivers', value: (drivers || []).filter(d => !d.archived).length, icon: Users, color: 'text-purple-500' },
    { label: 'Clients', value: (clients || []).filter(c => !c.archived).length, icon: Building2, color: 'text-amber-500' },
    { label: 'Vendors', value: (vendors || []).filter(v => !v.archived).length, icon: Building2, color: 'text-teal-500' },
    { label: 'Loads', value: (loads || []).filter(l => !l.archived).length, icon: Truck, color: 'text-indigo-500' },
    { label: 'Invoices', value: (invoices || []).filter(i => !i.archived).length, icon: FileText, color: 'text-pink-500' },
    { label: 'Payroll Runs', value: (payrollRuns || []).filter(p => !p.archived).length, icon: DollarSign, color: 'text-orange-500' },
  ];

  const tabs = [
    { value: 'company', label: 'Company', icon: Building2, content: null },
    { value: 'tax', label: 'Tax', icon: DollarSign, content: null },
    { value: 'payroll', label: 'Payroll', icon: Users, content: null },
    { value: 'preferences', label: 'Preferences', icon: Palette, content: null },
    { value: 'data', label: 'Data', icon: FileText, content: null },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage company information, tax rates, payroll defaults, and data
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saveSuccess && (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm">
              <CheckCircle className="w-4 h-4" />
              <span>Saved successfully</span>
            </div>
          )}
        </div>
      </div>

      {/* Data Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            title={stat.label}
            value={stat.value}
            icon={stat.icon}
          />
        ))}
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={tabs}
        className="border-slate-200 dark:border-slate-700"
      />

      {/* Tab Panels */}
      <div className="space-y-6">
        {/* Company Info Tab */}
        {activeTab === 'company' && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Company Information</h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Logo Upload */}
              <div className="lg:col-span-1">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Company Logo
                </label>
                <div className="relative">
                  <div className="w-full aspect-square max-w-xs bg-slate-100 dark:bg-slate-800 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center overflow-hidden">
                    {companyInfo.logo ? (
                      <img
                        src={companyInfo.logo}
                        alt="Company logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-slate-400 p-4">
                        <Building2 className="w-12 h-12" />
                        <span className="text-sm">No logo uploaded</span>
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Upload company logo"
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Max 2MB. PNG, JPG, or SVG recommended.
                </p>
              </div>

              {/* Company Details */}
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Company Name *"
                    value={companyInfo.name}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, name: e.target.value }))}
                    error={errors.name}
                    placeholder="HaulFlow Transport Inc."
                  />
                  <Input
                    label="GST/HST Number"
                    value={companyInfo.gstNumber}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, gstNumber: e.target.value.toUpperCase() }))}
                    error={errors.gstNumber}
                    placeholder="123456789RT0001"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Email *"
                    type="email"
                    value={companyInfo.email}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, email: e.target.value }))}
                    error={errors.email}
                    placeholder="dispatch@haulflow.com"
                  />
                  <Input
                    label="Phone *"
                    value={companyInfo.phone}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, phone: e.target.value }))}
                    error={errors.phone}
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Website"
                    value={companyInfo.website}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, website: e.target.value }))}
                    error={errors.website}
                    placeholder="https://haulflow.com"
                  />
                </div>

                <Input
                  label="Street Address"
                  value={companyInfo.address}
                  onChange={(e) => setCompanyInfo(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="123 Main Street"
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="City"
                    value={companyInfo.city}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="Toronto"
                  />
                  <Select
                    label="Province"
                    value={companyInfo.province}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, province: e.target.value }))}
                    options={provinces}
                    placeholder="Select province"
                  />
                  <Input
                    label="Postal Code"
                    value={companyInfo.postalCode}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, postalCode: e.target.value.toUpperCase() }))}
                    placeholder="A1B 2C3"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                  <Button
                    onClick={() => handleSave('company')}
                    loading={saving}
                    icon={Save}
                    className="w-full sm:w-auto"
                  >
                    Save Company Info
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Tax Defaults Tab */}
        {activeTab === 'tax' && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Tax Defaults</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Set default tax rates for invoicing. These can be overridden per invoice.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Input
                label="GST Rate (%)"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={taxDefaults.gstRate}
                onChange={(e) => setTaxDefaults(prev => ({ ...prev, gstRate: parseFloat(e.target.value) || 0 }))}
                error={errors.gstRate}
              />
              <Input
                label="HST Rate (%)"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={taxDefaults.hstRate}
                onChange={(e) => setTaxDefaults(prev => ({ ...prev, hstRate: parseFloat(e.target.value) || 0 }))}
                error={errors.hstRate}
              />
              <Input
                label="PST/QST Rate (%)"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={taxDefaults.pstRate}
                onChange={(e) => setTaxDefaults(prev => ({ ...prev, pstRate: parseFloat(e.target.value) || 0 }))}
                error={errors.pstRate}
              />
              <Select
                label="Default Tax Type"
                value={taxDefaults.defaultTaxType}
                onChange={(e) => setTaxDefaults(prev => ({ ...prev, defaultTaxType: e.target.value }))}
                options={taxTypes}
              />
            </div>

            {/* Provincial Quick Set */}
            <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <h3 className="font-medium text-slate-900 dark:text-white mb-3">Provincial Presets</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                Quick-apply standard rates for a province (rates as of 2024, verify current rates)
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { province: 'AB', gst: 5, hst: 0, pst: 0, type: 'gst' },
                  { province: 'BC', gst: 5, hst: 0, pst: 7, type: 'gst+pst' },
                  { province: 'MB', gst: 5, hst: 0, pst: 7, type: 'gst+pst' },
                  { province: 'NB', gst: 0, hst: 15, pst: 0, type: 'hst' },
                  { province: 'NL', gst: 0, hst: 15, pst: 0, type: 'hst' },
                  { province: 'NS', gst: 0, hst: 15, pst: 0, type: 'hst' },
                  { province: 'ON', gst: 0, hst: 13, pst: 0, type: 'hst' },
                  { province: 'PE', gst: 0, hst: 15, pst: 0, type: 'hst' },
                  { province: 'QC', gst: 5, hst: 0, pst: 9.975, type: 'gst+pst' },
                  { province: 'SK', gst: 5, hst: 0, pst: 6, type: 'gst+pst' },
                ].map((preset) => (
                  <Button
                    key={preset.province}
                    variant="outline"
                    size="sm"
                    onClick={() => setTaxDefaults({
                      gstRate: preset.gst,
                      hstRate: preset.hst,
                      pstRate: preset.pst,
                      defaultTaxType: preset.type,
                    })}
                  >
                    {preset.province}
                  </Button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <Button
                onClick={() => handleSave('tax')}
                loading={saving}
                icon={Save}
                className="w-full sm:w-auto"
              >
                Save Tax Defaults
              </Button>
            </div>
          </Card>
        )}

        {/* Payroll Defaults Tab */}
        {activeTab === 'payroll' && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">Payroll Defaults</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Set default pay rates for driver payroll calculations. Individual driver rates can override these.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              <Input
                label="Default Hourly Rate ($/hr)"
                type="number"
                step="0.01"
                min="0"
                value={formatCurrency(payrollDefaults.defaultHourlyRate)}
                onChange={(e) => {
                  const cents = Math.round(parseFloat(e.target.value.replace(/[$,]/g, '')) * 100);
                  setPayrollDefaults(prev => ({ ...prev, defaultHourlyRate: cents }));
                }}
                error={errors.defaultHourlyRate}
                placeholder="25.00"
              />
              <Input
                label="Default Mileage Rate ($/km)"
                type="number"
                step="0.01"
                min="0"
                value={formatCurrency(payrollDefaults.defaultMileageRate)}
                onChange={(e) => {
                  const cents = Math.round(parseFloat(e.target.value.replace(/[$,]/g, '')) * 100);
                  setPayrollDefaults(prev => ({ ...prev, defaultMileageRate: cents }));
                }}
                error={errors.defaultMileageRate}
                placeholder="1.50"
              />
              <Input
                label="Default Per-Load Rate ($)"
                type="number"
                step="0.01"
                min="0"
                value={formatCurrency(payrollDefaults.defaultPerLoadRate)}
                onChange={(e) => {
                  const cents = Math.round(parseFloat(e.target.value.replace(/[$,]/g, '')) * 100);
                  setPayrollDefaults(prev => ({ ...prev, defaultPerLoadRate: cents }));
                }}
                error={errors.defaultPerLoadRate}
                placeholder="50.00"
              />
              <Input
                label="Overtime Multiplier"
                type="number"
                step="0.1"
                min="1"
                max="3"
                value={payrollDefaults.overtimeMultiplier}
                onChange={(e) => setPayrollDefaults(prev => ({ ...prev, overtimeMultiplier: parseFloat(e.target.value) || 1.5 }))}
                error={errors.overtimeMultiplier}
                placeholder="1.5"
              />
              <Input
                label="Overtime Threshold (hrs/week)"
                type="number"
                step="1"
                min="0"
                max="80"
                value={payrollDefaults.overtimeThreshold}
                onChange={(e) => setPayrollDefaults(prev => ({ ...prev, overtimeThreshold: parseInt(e.target.value) || 40 }))}
                error={errors.overtimeThreshold}
                placeholder="40"
              />
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 mb-6">
              <h3 className="font-medium text-slate-900 dark:text-white mb-2">Pay Calculation Methods</h3>
              <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                <li>• <strong>Hourly:</strong> Hours worked × hourly rate (overtime after threshold)</li>
                <li>• <strong>Mileage:</strong> Kilometers driven × mileage rate</li>
                <li>• <strong>Per Load:</strong> Flat rate per completed load</li>
                <li>• Drivers can have individual rates set in the Drivers page</li>
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <Button
                onClick={() => handleSave('payroll')}
                loading={saving}
                icon={Save}
                className="w-full sm:w-auto"
              >
                Save Payroll Defaults
              </Button>
            </div>
          </Card>
        )}

        {/* Preferences Tab */}
        {activeTab === 'preferences' && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6">User Preferences</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Customize your HaulFlow experience. Preferences are stored per browser.
            </p>

            <div className="space-y-6">
              {/* Dark Mode */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Appearance
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {darkModeOptions.map((option) => {
                    const Icon = option.icon;
                    const isActive = userPreferences.darkMode === option.value;
                    return (
                      <button
                        key={option.value}
                        onClick={() => setUserPreferences(prev => ({ ...prev, darkMode: option.value }))}
                        className={`
                          p-4 rounded-xl border-2 transition-all duration-200
                          flex flex-col items-center gap-2
                          ${isActive
                            ? 'border-brand-amber bg-brand-amber/10 dark:bg-brand-amber/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }
                        `}
                      >
                        <Icon className={`
                          w-6 h-6 transition-colors
                          ${isActive ? 'text-brand-amber' : 'text-slate-400'}
                        `} />
                        <span className={`
                          text-sm font-medium
                          ${isActive ? 'text-brand-amber' : 'text-slate-600 dark:text-slate-300'}
                        `}>
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggle Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="flex items-center gap-2">
                        <Bell className="w-5 h-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">In-App Notifications</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 ml-7">
                        Show toast notifications for actions
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={userPreferences.notifications}
                      onChange={(e) => setUserPreferences(prev => ({ ...prev, notifications: e.target.checked }))}
                      className="w-5 h-5 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-5 h-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Email Notifications</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 ml-7">
                        Receive email alerts (requires backend)
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={userPreferences.emailNotifications}
                      onChange={(e) => setUserPreferences(prev => ({ ...prev, emailNotifications: e.target.checked }))}
                      className="w-5 h-5 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="flex items-center gap-2">
                        <Minimize2 className="w-5 h-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Compact Mode</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 ml-7">
                        Reduce spacing for denser tables
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={userPreferences.compactMode}
                      onChange={(e) => setUserPreferences(prev => ({ ...prev, compactMode: e.target.checked }))}
                      className="w-5 h-5 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <div className="flex items-center gap-2">
                        <Menu className="w-5 h-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Collapse Sidebar by Default</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 ml-7">
                        Start with sidebar collapsed on desktop
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={userPreferences.sidebarCollapsed}
                      onChange={(e) => setUserPreferences(prev => ({ ...prev, sidebarCollapsed: e.target.checked }))}
                      className="w-5 h-5 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button
                  onClick={() => handleSave('preferences')}
                  loading={saving}
                  icon={Save}
                  className="w-full sm:w-auto"
                >
                  Save Preferences
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Data Management Tab */}
        {activeTab === 'data' && (
          <div className="space-y-6">
            {/* Export */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Export Data</h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">
                    Download a complete backup of all HaulFlow data as JSON
                  </p>
                </div>
                <Button
                  onClick={handleExport}
                  icon={Download}
                  loading={saving}
                >
                  Export All Data
                </Button>
              </div>
            </Card>

            {/* Import */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Import Data</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-4">
                Restore data from a previously exported JSON backup file
              </p>

              <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-6 text-center">
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600 dark:text-slate-400 mb-2">
                  Drag and drop a JSON backup file here, or click to browse
                </p>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Button variant="outline" onClick={() => document.querySelector('input[type="file"]').click()}>
                  Browse Files
                </Button>
              </div>

              {importPreview && (
                <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <h3 className="font-medium text-slate-900 dark:text-white mb-2">Import Preview</h3>
                  {importPreview.error ? (
                    <p className="text-red-600 dark:text-red-400">{importPreview.error}</p>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                      <div><span className="text-slate-500">Version:</span> <span className="font-mono">{importPreview.version}</span></div>
                      <div><span className="text-slate-500">Exported:</span> <span>{importPreview.timestamp}</span></div>
                      <div className="col-span-2">
                        <span className="text-slate-500">Records:</span>
                        <span className="ml-2 font-mono">
                          {importPreview.counts.trucks}T {importPreview.counts.trailers}TR {importPreview.counts.drivers}D {importPreview.counts.clients}C {importPreview.counts.vendors}V {importPreview.counts.loads}L {importPreview.counts.invoices}I {importPreview.counts.payrollRuns}P
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="mt-4 flex justify-end">
                    <Button
                      onClick={handleImport}
                      loading={importing}
                      disabled={importPreview.error || importing}
                      icon={Upload}
                    >
                      Confirm Import
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Reset */}
            <Card className="p-6 border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10">
              <div className="flex items-start gap-4">
                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-red-900 dark:text-red-100">Danger Zone</h2>
                  <p className="text-red-700 dark:text-red-300 mt-1">
                    Permanently delete all data and reset to factory defaults. This cannot be undone.
                  </p>
                  <Button
                    variant="danger"
                    onClick={() => setResetModalOpen(true)}
                    className="mt-3"
                  >
                    Reset All Data
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Import Modal */}
      {importModalOpen && (
        <Modal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          title="Confirm Import"
          size="md"
        >
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            This will replace all current data with the imported data. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setImportModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              loading={importing}
              disabled={importing}
              icon={Upload}
              variant="danger"
            >
              Import Anyway
            </Button>
          </div>
        </Modal>
      )}

      {/* Reset Modal */}
      {resetModalOpen && (
        <Modal
          isOpen={resetModalOpen}
          onClose={() => setResetModalOpen(false)}
          title="Reset All Data"
          size="md"
        >
          <div className="space-y-4 text-slate-600 dark:text-slate-400">
            <p>This will permanently delete:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>All trucks, trailers, drivers, clients, vendors</li>
              <li>All loads, invoices, payroll runs, purchases</li>
              <li>All settings and preferences</li>
            </ul>
            <p className="font-medium text-red-600 dark:text-red-400">
              Demo seed data will be restored on next page load.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="confirm-reset"
                className="w-4 h-4 text-brand-amber border-slate-300 rounded"
              />
              <label htmlFor="confirm-reset" className="text-sm">
                I understand this cannot be undone
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReset}
              loading={importing}
              disabled={importing || !document.getElementById('confirm-reset')?.checked}
              variant="danger"
              icon={RotateCcw}
            >
              Reset Everything
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Settings;