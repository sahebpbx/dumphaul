import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  FileText,
  CheckCircle,
  AlertTriangle,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  Printer,
  Download,
  Calendar,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CreditCard,
  Banknote,
  Activity,
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActivePayrollRuns, selectActiveLoads, selectActiveDrivers } from '../store';
import { formatCurrency, formatDate, formatRelativeTime, formatPayrollNumber } from '../lib/format.js';
import { validatePayrollRun } from '../lib/validators.js';
import { getPayableLoads, calculatePayrollLines, createPayrollRun, finalizePayrollRun, getPayrollStats, isLoadPaid } from '../services/payroll.js';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Badge,
  Modal,
  Table,
  EmptyState,
  ConfirmDialog,
  DropdownMenu,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  StatCard,
  Tabs,
  TabList,
  TabTrigger,
  TabContent,
  Toast,
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const payrollStatuses = ['Draft', 'Finalized'];
const payrollStatusColors = {
  Draft: 'warning',
  Finalized: 'success',
};

const payTypes = ['Hourly', 'Per Mile', 'Percentage', 'Per Load'];

const Payroll = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    payrollRuns,
    loads,
    drivers,
    addPayrollRun,
    updatePayrollRun,
    deletePayrollRun,
    updateLoad,
    settings,
    updateSettings,
  } = useAppStore();

  const activePayrollRuns = useMemo(() => selectActivePayrollRuns({ payrollRuns }), [payrollRuns]);
  const activeLoads = useMemo(() => selectActiveLoads({ loads }), [loads]);
  const activeDrivers = useMemo(() => selectActiveDrivers({ drivers }), [drivers]);
  const payrollRun = id ? activePayrollRuns.find(r => r.id === id) : null;

  // Check for new query parameter to open create modal
  const isNew = searchParams.get('new') === 'true';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [driverFilter, setDriverFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(isNew);
  const [editingRun, setEditingRun] = useState(null);
  const [deletingRun, setDeletingRun] = useState(null);
  const [viewingRun, setViewingRun] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useState('list');
  const [printMode, setPrintMode] = useState(false);

  // Handle new query parameter
  useEffect(() => {
    if (isNew && !showCreateModal) {
      setShowCreateModal(true);
    }
  }, [isNew, showCreateModal]);

  // Payable loads (completed, not yet paid) - use activeLoads for date range filter
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const dateRange = { start: now, end: nextMonth };
  const payableLoads = useMemo(() => getPayableLoads(activeLoads, activePayrollRuns, dateRange), [activeLoads, activePayrollRuns, dateRange]);

  // Payroll lines for current run
  const payrollLines = useMemo(() => {
    if (!payrollRun) return [];
    return calculatePayrollLines(activeDrivers, activeLoads);
  }, [payrollRun, activeDrivers, activeLoads]);

  // Filtered runs
  const filteredRuns = useMemo(() => {
    return activePayrollRuns.filter(run => {
      const matchesSearch = search === '' ||
        formatPayrollNumber(run.number).toLowerCase().includes(search.toLowerCase()) ||
        run.name?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || run.status === statusFilter;
      const matchesDriver = driverFilter === 'all' || run.driverId === driverFilter;
      return matchesSearch && matchesStatus && matchesDriver;
    });
  }, [activePayrollRuns, search, statusFilter, driverFilter]);

  // Stats
  const stats = useMemo(() => getPayrollStats(payrollRuns), [payrollRuns]);

  // Payroll run totals
  const runTotals = useMemo(() => {
    if (!payrollRun) return { gross: 0, deductions: 0, net: 0, loadCount: 0 };
    const gross = payrollLines.reduce((sum, line) => sum + line.grossPay, 0);
    const deductions = payrollLines.reduce((sum, line) => sum + (line.deductions || 0), 0);
    const net = gross - deductions;
    return { gross, deductions, net, loadCount: payrollLines.length };
  }, [payrollRun, payrollLines]);

  const handleRunSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert dates
    if (data.startDate) data.startDate = new Date(data.startDate).toISOString().split('T')[0];
    if (data.endDate) data.endDate = new Date(data.endDate).toISOString().split('T')[0];

    // Convert loadIds
    if (data.loadIds) {
      try {
        data.loadIds = JSON.parse(data.loadIds);
      } catch {
        data.loadIds = [];
      }
    }

    const errors = validatePayrollRun(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingRun) {
        updatePayrollRun(editingRun.id, data);
        toast.success('Updated', 'Payroll run updated successfully');
      } else {
        createPayrollRun(data);
        toast.success('Created', 'Payroll run created successfully');
      }
      setShowCreateModal(false);
      setEditingRun(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleFinalize = () => {
    if (!payrollRun) return;
    if (!window.confirm('Finalize this payroll run? This will mark all included loads as paid and prevent further changes.')) return;

    try {
      finalizePayrollRun(payrollRun.id);
      toast.success('Finalized', 'Payroll run finalized and loads marked as paid');
    } catch (err) {
      toast.error('Error', err.message);
    }
  };

  const handleRunDelete = () => {
    if (!deletingRun) return;
    if (deletingRun.status === 'Finalized') {
      toast.error('Error', 'Cannot delete a finalized payroll run');
      setDeletingRun(null);
      return;
    }
    try {
      deletePayrollRun(deletingRun.id);
      toast.success('Deleted', 'Payroll run deleted');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingRun(null);
  };

  const openEditRunModal = (run) => {
    setEditingRun(run);
    setShowCreateModal(true);
  };

  const openViewRunModal = (run) => {
    setViewingRun(run);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingRun(null);
    setFormErrors({});
  };

  const handlePrint = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintMode(false), 100);
    }, 100);
  };

  if (id && payrollRun) {
    // Payroll run detail view
    return (
      <div className="space-y-6 animate-fade-in">
        <style jsx>{`
          @media print {
            .no-print { display: none !important; }
            .print-only { display: block !important; }
            body { background: white; }
            .print-payroll { padding: 0; }
          }
        `}</style>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div>
            <Link to="/payroll" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Payroll</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{payrollRun.name || formatPayrollNumber(payrollRun.number)}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Period: {formatDate(payrollRun.startDate)} - {formatDate(payrollRun.endDate)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Printer className="w-4 h-4" />} onClick={handlePrint}>Print</Button>
            <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={() => handlePrint()}>Download PDF</Button>
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditRunModal(payrollRun)} disabled={payrollRun.status === 'Finalized'}>Edit</Button>
            {payrollRun.status === 'Draft' && (
              <Button leftIcon={<UserCheck className="w-4 h-4" />} onClick={handleFinalize} className="bg-emerald-600 hover:bg-emerald-700">
                Finalize
              </Button>
            )}
            {payrollRun.status === 'Draft' && (
              <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingRun(payrollRun)} className="text-red-600 hover:bg-red-50">Delete</Button>
            )}
          </div>
        </div>

        {/* Payroll Document */}
        <Card className="print-payroll">
          <CardContent className="p-8 print:p-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8 pb-6 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">PAYROLL RUN</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{settings.companyName || 'HaulFlow Transport'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{settings.companyAddress || '123 Main St, Toronto, ON'}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-brand-amber">{formatPayrollNumber(payrollRun.number)}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Period: {formatDate(payrollRun.startDate)} - {formatDate(payrollRun.endDate)}</p>
                <Badge variant={payrollStatusColors[payrollRun.status] || 'default'} className="mt-2 inline-block">
                  {payrollRun.status}
                </Badge>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400">Loads</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{runTotals.loadCount}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400">Gross Pay</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(runTotals.gross)}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400">Deductions</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatCurrency(runTotals.deductions)}</p>
              </div>
              <div className="p-4 bg-brand-amber/10 dark:bg-brand-amber/20 rounded-lg">
                <p className="text-sm text-brand-amber dark:text-brand-amber">Net Pay</p>
                <p className="text-2xl font-bold text-brand-amber dark:text-brand-amber">{formatCurrency(runTotals.net)}</p>
              </div>
            </div>

            {/* Driver Lines */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">DRIVER PAYMENTS</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-300 dark:border-slate-600">
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Driver</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Loads</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Hours</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Miles</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Gross Pay</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Deductions</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Net Pay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {payrollLines.map(line => (
                      <tr key={line.driverId}>
                        <td className="py-2 font-medium text-slate-900 dark:text-white">{line.driverName}</td>
                        <td className="py-2 text-slate-600 dark:text-slate-400">{line.loadCount}</td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{line.totalHours || 0}</td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{line.totalMiles || 0}</td>
                        <td className="py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(line.grossPay)}</td>
                        <td className="py-2 text-right text-red-600 dark:text-red-400">{formatCurrency(line.deductions || 0)}</td>
                        <td className="py-2 text-right font-bold text-slate-900 dark:text-white">{formatCurrency(line.netPay)}</td>
                      </tr>
                    ))}
                    {payrollLines.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">No drivers in this payroll run</td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800">
                      <td className="py-2 font-bold text-slate-900 dark:text-white">TOTAL</td>
                      <td className="py-2 font-bold text-slate-900 dark:text-white">{runTotals.loadCount}</td>
                      <td className="py-2 text-right font-bold text-slate-900 dark:text-white">{payrollLines.reduce((s, l) => s + (l.totalHours || 0), 0)}</td>
                      <td className="py-2 text-right font-bold text-slate-900 dark:text-white">{payrollLines.reduce((s, l) => s + (l.totalMiles || 0), 0)}</td>
                      <td className="py-2 text-right font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(runTotals.gross)}</td>
                      <td className="py-2 text-right font-bold text-red-600 dark:text-red-400">{formatCurrency(runTotals.deductions)}</td>
                      <td className="py-2 text-right font-bold text-brand-amber dark:text-brand-amber">{formatCurrency(runTotals.net)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Load Details */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">LOAD DETAILS</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-300 dark:border-slate-600">
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Date</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Load #</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Driver</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Route</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-24">Qty</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Rate</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Driver Pay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {payrollRun.loadIds.map(loadId => {
                      const load = loads.find(l => l.id === loadId);
                      const driver = drivers.find(d => d.id === load?.driverId);
                      if (!load) return null;
                      const driverPay = load.driverPayRate
                        ? load.driverPayRate * (load.driverPayType === 'hourly' ? (load.hours || 1) : load.driverPayType === 'per_mile' ? (load.miles || 1) : 1)
                        : 0;
                      return (
                        <tr key={load.id}>
                          <td className="py-2 text-slate-600 dark:text-slate-400">{formatDate(load.date)}</td>
                          <td className="py-2 font-medium text-slate-900 dark:text-white">{load.loadNumber}</td>
                          <td className="py-2 text-slate-600 dark:text-slate-400">{driver?.name || '—'}</td>
                          <td className="py-2 text-slate-600 dark:text-slate-400">{load.origin} → {load.destination}</td>
                          <td className="py-2 text-right text-slate-600 dark:text-slate-400">
                            {load.driverPayType === 'hourly' ? `${load.hours || 0} hrs` : load.driverPayType === 'per_mile' ? `${load.miles || 0} mi` : '1 load'}
                          </td>
                          <td className="py-2 text-right text-slate-600 dark:text-slate-400">{load.driverPayRate ? formatCurrency(load.driverPayRate) : '—'}</td>
                          <td className="py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(driverPay)}</td>
                        </tr>
                      );
                    })}
                    {payrollRun.loadIds.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">No loads in this payroll run</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Notes */}
            {payrollRun.notes && (
              <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">NOTES</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{payrollRun.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create/Edit Payroll Run Modal */}
        <Modal
          isOpen={showCreateModal}
          onClose={closeModals}
          title={editingRun ? 'Edit Payroll Run' : 'Create Payroll Run'}
          size="lg"
        >
          <form onSubmit={(e) => handleRunSubmit(e, !!editingRun)} className="space-y-0">
            <div className="p-6 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                  <Input
                    name="name"
                    defaultValue={editingRun?.name || ''}
                    placeholder="Weekly Payroll - Jan 15-21"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
                  <Input
                    name="startDate"
                    type="date"
                    defaultValue={editingRun?.startDate || ''}
                    error={formErrors.startDate}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
                  <Input
                    name="endDate"
                    type="date"
                    defaultValue={editingRun?.endDate || ''}
                    error={formErrors.endDate}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <Select
                    name="status"
                    defaultValue={editingRun?.status || 'Draft'}
                    options={payrollStatuses.map(s => ({ value: s, label: s }))}
                    disabled={editingRun?.status === 'Finalized'}
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Loads *</label>
                <Select
                  name="loadIds"
                  multiple
                  defaultValue={editingRun?.loadIds || []}
                  options={payableLoads.map(l => ({ value: l.id, label: `${l.loadNumber} - ${l.driverName} - ${formatDate(l.date)} - ${formatCurrency(l.driverPayRate * (l.driverPayType === 'hourly' ? (l.hours || 1) : 1))}` }))}
                  error={formErrors.loadIds}
                  required
                  placeholder="Select loads to include"
                />
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Only completed, unpaid loads in the date range are shown ({payableLoads.length} available)</p>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editingRun?.notes || ''}
                  placeholder="Pay period notes, adjustments..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={closeModals}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<DollarSign className="w-4 h-4" />} disabled={editingRun?.status === 'Finalized'}>
                {editingRun ? 'Save Changes' : 'Create Payroll Run'}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={!!deletingRun}
          onClose={() => setDeletingRun(null)}
          onConfirm={handleRunDelete}
          title="Delete Payroll Run"
          message="Are you sure you want to delete this payroll run? This action cannot be undone."
          confirmText="Delete"
          variant="danger"
        />
      </div>
    );
  }

  // Main payroll list view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payroll</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage driver payroll runs and payments</p>
        </div>
        <Button onClick={() => { setEditingRun(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Create Payroll Run
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Gross" value={formatCurrency(stats.totalGross)} icon={DollarSign} iconColor="emerald" />
        <StatCard title="Total Net" value={formatCurrency(stats.totalNet)} icon={Banknote} iconColor="brand-amber" />
        <StatCard title="Draft Runs" value={stats.draftRuns} icon={FileText} iconColor="warning" />
        <StatCard title="Finalized Runs" value={stats.finalizedRuns} icon={CheckCircle} iconColor="success" />
      </div>

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search run #, name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'Draft', label: 'Draft' },
                { value: 'Finalized', label: 'Finalized' },
              ]}
              className="w-full sm:w-48"
            />
            <Select
              value={driverFilter}
              onValueChange={setDriverFilter}
              options={[
                { value: 'all', label: 'All Drivers' },
                ...activeDrivers.map(d => ({ value: d.id, label: d.name })),
              ]}
              className="w-full sm:w-56"
            />
          </div>
        </CardContent>
      </Card>

      {/* Payroll Runs List */}
      <Card>
        <CardContent className="p-0">
          {filteredRuns.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No payroll runs found"
              description={search || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Create your first payroll run to get started'}
              action={<Button onClick={() => { setEditingRun(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Create Payroll Run</Button>}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table
                columns={[
                  { key: 'number', label: 'Run #', sortable: true },
                  { key: 'name', label: 'Name', sortable: true },
                  { key: 'startDate', label: 'Start Date', sortable: true },
                  { key: 'endDate', label: 'End Date', sortable: true },
                  { key: 'driverCount', label: 'Drivers', sortable: true },
                  { key: 'loadCount', label: 'Loads', sortable: true },
                  { key: 'gross', label: 'Gross', sortable: true },
                  { key: 'net', label: 'Net', sortable: true },
                  { key: 'status', label: 'Status', sortable: true },
                  { key: 'actions', label: 'Actions', sortable: false },
                ]}
                data={filteredRuns}
                renderCell={(run, column) => {
                  switch (column.key) {
                    case 'number':
                      return <span className="font-mono font-medium">{formatPayrollNumber(run.number)}</span>;
                    case 'gross':
                      return formatCurrency(run.gross || 0);
                    case 'net':
                      return formatCurrency(run.net || 0);
                    case 'driverCount':
                      return run.driverIds?.length || 0;
                    case 'loadCount':
                      return run.loadIds?.length || 0;
                    case 'status':
                      return (
                        <Badge variant={payrollStatusColors[run.status] || 'default'}>
                          {run.status}
                        </Badge>
                      );
                    case 'actions':
                      return (
                        <DropdownMenu>
                          <DropdownTrigger asChild>
                            <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                              <MoreVertical className="w-4 h-4 text-slate-500" />
                            </button>
                          </DropdownTrigger>
                          <DropdownContent align="end">
                            <DropdownItem asChild onClick={() => openViewRunModal(run)}>
                              <Eye className="w-4 h-4 mr-2" /> View
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => openEditRunModal(run)} disabled={run.status === 'Finalized'}>
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownItem>
                            {run.status === 'Draft' && (
                              <DropdownItem asChild onClick={() => { openViewRunModal(run); setTimeout(() => handleFinalize(), 100); }}>
                                <UserCheck className="w-4 h-4 mr-2" /> Finalize
                              </DropdownItem>
                            )}
                            <DropdownItem asChild onClick={() => { openViewRunModal(run); setTimeout(() => handlePrint(), 100); }}>
                              <Printer className="w-4 h-4 mr-2" /> Print
                            </DropdownItem>
                            {run.status === 'Draft' && (
                              <DropdownItem asChild onClick={() => setDeletingRun(run)} className="text-red-600 dark:text-red-400">
                                <Trash2 className="w-4 h-4 mr-2" /> Delete
                              </DropdownItem>
                            )}
                          </DropdownContent>
                        </DropdownMenu>
                      );
                    default:
                      return run[column.key] || '—';
                  }
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Payroll Run Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingRun ? 'Edit Payroll Run' : 'Create Payroll Run'}
        size="lg"
      >
        <form onSubmit={(e) => handleRunSubmit(e, !!editingRun)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                <Input
                  name="name"
                  defaultValue={editingRun?.name || ''}
                  placeholder="Weekly Payroll - Jan 15-21"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Start Date *</label>
                <Input
                  name="startDate"
                  type="date"
                  defaultValue={editingRun?.startDate || ''}
                  error={formErrors.startDate}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">End Date *</label>
                <Input
                  name="endDate"
                  type="date"
                  defaultValue={editingRun?.endDate || ''}
                  error={formErrors.endDate}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                <Select
                  name="status"
                  defaultValue={editingRun?.status || 'Draft'}
                  options={payrollStatuses.map(s => ({ value: s, label: s }))}
                  disabled={editingRun?.status === 'Finalized'}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Loads *</label>
              <Select
                name="loadIds"
                multiple
                defaultValue={editingRun?.loadIds || []}
                options={payableLoads.map(l => ({ value: l.id, label: `${l.loadNumber} - ${l.driverName} - ${formatDate(l.date)} - ${formatCurrency(l.driverPayRate * (l.driverPayType === 'hourly' ? (l.hours || 1) : 1))}` }))}
                error={formErrors.loadIds}
                required
                placeholder="Select loads to include"
              />
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Only completed, unpaid loads are shown ({payableLoads.length} available)</p>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingRun?.notes || ''}
                placeholder="Pay period notes, adjustments..."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<DollarSign className="w-4 h-4" />} disabled={editingRun?.status === 'Finalized'}>
              {editingRun ? 'Save Changes' : 'Create Payroll Run'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deletingRun}
        onClose={() => setDeletingRun(null)}
        onConfirm={handleRunDelete}
        title="Delete Payroll Run"
        message="Are you sure you want to delete this payroll run? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default Payroll;