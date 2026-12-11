import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Filter,
  DollarSign,
  CheckCircle,
  AlertTriangle,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  Printer,
  Download,
  Mail,
  Calendar,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActiveInvoices, selectActiveLoads, selectActiveClients } from '../store';
import { formatCurrency, formatDate, formatRelativeTime, formatInvoiceNumber } from '../lib/format.js';
import { validateInvoice } from '../lib/validators.js';
import { getInvoicableLoads, generateInvoice, recordPayment, getOverdueInvoices, getInvoiceStats } from '../services/invoicing.js';
import { calcInvoiceTotals } from '../services/math.js';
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

const invoiceStatuses = ['Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'];
const invoiceStatusColors = {
  Draft: 'gray',
  Sent: 'info',
  Paid: 'success',
  Overdue: 'danger',
  Cancelled: 'gray',
};

const paymentMethods = ['Cheque', 'E-Transfer', 'Credit Card', 'Cash', 'Wire Transfer', 'Other'];

const Invoices = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    invoices,
    loads,
    clients,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    addLoad,
    updateLoad,
    settings,
    updateSettings,
  } = useAppStore();

  const activeInvoices = useMemo(() => selectActiveInvoices({ invoices: invoices || [] }), [invoices]);
  const activeLoads = useMemo(() => selectActiveLoads({ loads: loads || [] }), [loads]);
  const activeClients = useMemo(() => selectActiveClients({ clients: clients || [] }), [clients]);
  const invoice = id ? activeInvoices.find(i => i.id === id) : null;

  // Check for new query parameter to open create modal
  const isNew = searchParams.get('new') === 'true';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(isNew);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [deletingInvoice, setDeletingInvoice] = useState(null);
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useState('list');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [paymentForm, setPaymentForm] = useState({});
  const [printMode, setPrintMode] = useState(false);

  // Handle new query parameter
  useEffect(() => {
    if (isNew && !showCreateModal) {
      setShowCreateModal(true);
    }
  }, [isNew, showCreateModal]);

  // Invoicable loads
  const invoicableLoads = useMemo(() => getInvoicableLoads(loads, activeClients, null), [loads, activeClients]);

  // Invoice loads
  const invoiceLoads = useMemo(() => {
    if (!invoice) return [];
    return activeLoads.filter(l => invoice.loadIds.includes(l.id));
  }, [activeLoads, invoice]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return activeInvoices.filter(inv => {
      const matchesSearch = search === '' ||
        formatInvoiceNumber(inv.number).toLowerCase().includes(search.toLowerCase()) ||
        inv.clientName?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
      const matchesClient = clientFilter === 'all' || inv.clientId === clientFilter;
      return matchesSearch && matchesStatus && matchesClient;
    });
  }, [activeInvoices, search, statusFilter, clientFilter]);

  // Stats
  const stats = useMemo(() => getInvoiceStats(invoices), [invoices]);

  // Overdue count
  const overdueCount = useMemo(() => getOverdueInvoices(invoices).length, [invoices]);

  const handleInvoiceSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert numeric fields
    if (data.taxRate) data.taxRate = parseFloat(data.taxRate);
    if (data.discount) data.discount = parseFloat(data.discount);
    if (data.loadIds) {
      try {
        data.loadIds = JSON.parse(data.loadIds);
      } catch {
        data.loadIds = [];
      }
    }

    const errors = validateInvoice(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingInvoice) {
        updateInvoice(editingInvoice.id, data);
        toast.success('Updated', 'Invoice updated successfully');
      } else {
        addInvoice(data);
        toast.success('Created', 'Invoice created successfully');
      }
      setShowCreateModal(false);
      setEditingInvoice(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    if (data.amount) data.amount = parseFloat(data.amount);
    if (data.date) data.date = new Date(data.date).toISOString().split('T')[0];

    if (!data.amount || data.amount <= 0) {
      toast.error('Error', 'Please enter a valid amount');
      return;
    }
    if (!data.paymentMethod) {
      toast.error('Error', 'Please select a payment method');
      return;
    }
    if (data.paymentMethod === 'Cheque' && !data.chequeNumber) {
      toast.error('Error', 'Cheque number is required for cheque payments');
      return;
    }

    try {
      recordPayment(payingInvoice.id, data);
      toast.success('Recorded', 'Payment recorded successfully');
      setShowPaymentModal(false);
      setPayingInvoice(null);
      setPaymentForm({});
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
  };

  const handleInvoiceDelete = () => {
    if (!deletingInvoice) return;
    try {
      deleteInvoice(deletingInvoice.id);
      toast.success('Deleted', 'Invoice deleted');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingInvoice(null);
  };

  const openEditInvoiceModal = (inv) => {
    setEditingInvoice(inv);
    setShowCreateModal(true);
  };

  const openViewInvoiceModal = (inv) => {
    setViewingInvoice(inv);
  };

  const openPaymentModal = (inv) => {
    setPayingInvoice(inv);
    setPaymentForm({
      amount: inv.balance || inv.total,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cheque',
      chequeNumber: '',
      reference: '',
      notes: '',
    });
    setShowPaymentModal(true);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingInvoice(null);
    setShowPaymentModal(false);
    setPayingInvoice(null);
    setFormErrors({});
  };

  // Print invoice
  const handlePrint = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintMode(false), 100);
    }, 100);
  };

  if (id && invoice) {
    // Invoice detail view
    const totals = calcInvoiceTotals(invoiceLoads, invoice.taxRate || settings.defaultTaxRate || 13, invoice.discount || 0);

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Print Styles */}
        <style jsx>{`
          @media print {
            .no-print { display: none !important; }
            .print-only { display: block !important; }
            body { background: white; }
            .print-invoice { padding: 0; }
          }
        `}</style>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div>
            <Link to="/invoices" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Invoices</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{formatInvoiceNumber(invoice.number)}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{invoice.clientName} • {formatDate(invoice.date)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Printer className="w-4 h-4" />} onClick={handlePrint}>Print</Button>
            <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={() => handlePrint()}>Download PDF</Button>
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditInvoiceModal(invoice)}>Edit</Button>
            {invoice.status !== 'Paid' && invoice.status !== 'Cancelled' && (
              <Button leftIcon={<DollarSign className="w-4 h-4" />} onClick={() => openPaymentModal(invoice)}>Record Payment</Button>
            )}
            <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingInvoice(invoice)} className="text-red-600 hover:bg-red-50">Delete</Button>
          </div>
        </div>

        {/* Invoice Document */}
        <Card className="print-invoice">
          <CardContent className="p-8 print:p-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8 pb-6 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">INVOICE</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{settings.companyName || 'HaulFlow Transport'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{settings.companyAddress || '123 Main St, Toronto, ON'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{settings.companyPhone || '(416) 555-0123'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{settings.companyEmail || 'billing@haulflow.com'}</p>
              </div>
              <div className="text-right md:text-right">
                <p className="text-lg font-bold text-brand-amber">{formatInvoiceNumber(invoice.number)}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Date: {formatDate(invoice.date)}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Due: {formatDate(invoice.dueDate)}</p>
                <Badge variant={invoiceStatusColors[invoice.status] || 'default'} className="mt-2 inline-block">
                  {invoice.status}
                </Badge>
              </div>
            </div>

            {/* Bill To / Ship To */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">BILL TO</h3>
                <p className="font-medium text-slate-900 dark:text-white">{invoice.clientName}</p>
                {invoice.clientAddress && <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{invoice.clientAddress}</p>}
                {invoice.clientContact && <p className="text-sm text-slate-600 dark:text-slate-400">Attn: {invoice.clientContact}</p>}
                {invoice.clientEmail && <p className="text-sm text-slate-600 dark:text-slate-400">{invoice.clientEmail}</p>}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">FROM</h3>
                <p className="font-medium text-slate-900 dark:text-white">{settings.companyName || 'HaulFlow Transport'}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{settings.companyAddress || '123 Main St, Toronto, ON'}</p>
              </div>
            </div>

            {/* Line Items */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">LINE ITEMS</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-300 dark:border-slate-600">
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Date</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Load #</th>
                      <th className="text-left pb-2 font-medium text-slate-500 dark:text-slate-400">Description</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-24">Qty</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Rate</th>
                      <th className="text-right pb-2 font-medium text-slate-500 dark:text-slate-400 w-28">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {invoiceLoads.map(load => (
                      <tr key={load.id}>
                        <td className="py-2 text-slate-600 dark:text-slate-400">{formatDate(load.date)}</td>
                        <td className="py-2 font-medium text-slate-900 dark:text-white">{load.loadNumber}</td>
                        <td className="py-2 text-slate-600 dark:text-slate-400">
                          {load.origin} → {load.destination}
                          {load.material && <span className="ml-2 text-xs text-slate-400">({load.material})</span>}
                        </td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">
                          {load.rateType === 'per_ton' ? `${load.weight} tons` : load.rateType === 'per_hour' ? `${load.hours} hrs` : '1 load'}
                        </td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{formatCurrency(load.rate)}</td>
                        <td className="py-2 text-right font-medium text-slate-900 dark:text-white">{formatCurrency(load.rate * (load.rateType === 'per_ton' ? load.weight : load.rateType === 'per_hour' ? load.hours : 1))}</td>
                      </tr>
                    ))}
                    {invoiceLoads.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">No loads on this invoice</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-full md:w-80 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatCurrency(totals.subtotal)}</span>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                    <span>Discount</span>
                    <span className="font-medium">-{formatCurrency(invoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Tax ({settings.defaultTaxRate || 13}%)</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatCurrency(totals.tax)}</span>
                </div>
                <div className="border-t border-slate-300 dark:border-slate-600 pt-2">
                  <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white">
                    <span>TOTAL</span>
                    <span>{formatCurrency(totals.total)}</span>
                  </div>
                </div>
                {(invoice.paidAmount || 0) > 0 && (
                  <div className="flex justify-between text-sm text-green-600 dark:text-green-400 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span>Paid</span>
                    <span className="font-medium">-{formatCurrency(invoice.paidAmount)}</span>
                  </div>
                )}
                {(invoice.balance || totals.total) > 0 && (
                  <div className="flex justify-between text-lg font-bold text-brand-amber pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span>BALANCE DUE</span>
                    <span>{formatCurrency(invoice.balance || totals.total)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Terms & Notes */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">PAYMENT TERMS</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Net {settings.defaultPaymentTerms || 30} days</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Due by {formatDate(invoice.dueDate)}</p>
                {settings.paymentInstructions && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">{settings.paymentInstructions}</p>
                )}
              </div>
              {invoice.notes && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">NOTES</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{invoice.notes}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Payments History */}
        {invoice.payments && invoice.payments.length > 0 && (
          <Card className="no-print">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {invoice.payments.map(payment => (
                  <div key={payment.id} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{payment.paymentMethod}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{formatDate(payment.date)} • {payment.reference || 'Payment'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(payment.amount)}</p>
                      {payment.chequeNumber && <p className="text-xs text-slate-500 dark:text-slate-400">Cheque: {payment.chequeNumber}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create/Edit Invoice Modal */}
        <Modal
          isOpen={showCreateModal}
          onClose={closeModals}
          title={editingInvoice ? 'Edit Invoice' : 'Create Invoice'}
          size="lg"
        >
          <form onSubmit={(e) => handleInvoiceSubmit(e, !!editingInvoice)} className="space-y-0">
            <div className="p-6 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Client *</label>
                  <Select
                    name="clientId"
                    defaultValue={editingInvoice?.clientId || ''}
                    options={activeClients.map(c => ({ value: c.id, label: c.name }))}
                    error={formErrors.clientId}
                    required
                    placeholder="Select client"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                  <Input
                    name="date"
                    type="date"
                    defaultValue={editingInvoice?.date || new Date().toISOString().split('T')[0]}
                    error={formErrors.date}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date *</label>
                  <Input
                    name="dueDate"
                    type="date"
                    defaultValue={editingInvoice?.dueDate || ''}
                    error={formErrors.dueDate}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <Select
                    name="status"
                    defaultValue={editingInvoice?.status || 'Draft'}
                    options={invoiceStatuses.map(s => ({ value: s, label: s }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tax Rate %</label>
                  <Input
                    name="taxRate"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    defaultValue={editingInvoice?.taxRate || settings.defaultTaxRate || 13}
                    placeholder="13.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Discount</label>
                  <Input
                    name="discount"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={editingInvoice?.discount || 0}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Loads *</label>
                <Select
                  name="loadIds"
                  multiple
                  defaultValue={editingInvoice?.loadIds || []}
                  options={invoicableLoads.map(l => ({ value: l.id, label: `${l.loadNumber} - ${l.origin} → ${l.destination} (${formatCurrency(l.rate * (l.rateType === 'per_ton' ? l.weight : 1))})` }))}
                  error={formErrors.loadIds}
                  required
                  placeholder="Select loads to invoice"
                />
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Only completed loads not yet invoiced are shown</p>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editingInvoice?.notes || ''}
                  placeholder="Payment terms, special instructions..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={closeModals}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<FileText className="w-4 h-4" />}>
                {editingInvoice ? 'Save Changes' : 'Create Invoice'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Payment Modal */}
        <Modal
          isOpen={showPaymentModal}
          onClose={() => { setShowPaymentModal(false); setPayingInvoice(null); }}
          title="Record Payment"
          size="md"
        >
          <form onSubmit={handlePaymentSubmit} className="space-y-0">
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Invoice</label>
                <p className="font-medium">{formatInvoiceNumber(payingInvoice?.number)} - {payingInvoice?.clientName}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Balance Due</label>
                <p className="font-bold text-brand-amber">{formatCurrency(payingInvoice?.balance || payingInvoice?.total)}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount *</label>
                <Input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={payingInvoice?.balance || payingInvoice?.total}
                  defaultValue={paymentForm.amount}
                  onChange={(e) => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value) || 0})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                <Input
                  name="date"
                  type="date"
                  defaultValue={paymentForm.date}
                  onChange={(e) => setPaymentForm({...paymentForm, date: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method *</label>
                <Select
                  name="paymentMethod"
                  defaultValue={paymentForm.paymentMethod}
                  options={paymentMethods.map(m => ({ value: m, label: m }))}
                  onValueChange={(v) => setPaymentForm({...paymentForm, paymentMethod: v})}
                  required
                />
              </div>
              {paymentForm.paymentMethod === 'Cheque' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Cheque Number *</label>
                  <Input
                    name="chequeNumber"
                    defaultValue={paymentForm.chequeNumber}
                    onChange={(e) => setPaymentForm({...paymentForm, chequeNumber: e.target.value})}
                    placeholder="CHQ-123456"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reference</label>
                <Input
                  name="reference"
                  defaultValue={paymentForm.reference}
                  onChange={(e) => setPaymentForm({...paymentForm, reference: e.target.value})}
                  placeholder="Invoice payment, deposit, etc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <Input
                  name="notes"
                  defaultValue={paymentForm.notes}
                  onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  placeholder="Additional notes"
                  className="min-h-[60px]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => { setShowPaymentModal(false); setPayingInvoice(null); }}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<DollarSign className="w-4 h-4" />}>
                Record Payment
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={!!deletingInvoice}
          onClose={() => setDeletingInvoice(null)}
          onConfirm={handleInvoiceDelete}
          title="Delete Invoice"
          message="Are you sure you want to delete this invoice? This will also remove any recorded payments."
          confirmText="Delete"
          variant="danger"
        />
      </div>
    );
  }

  // Main invoices list view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Invoices</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage invoices and track payments</p>
        </div>
        <Button onClick={() => { setEditingInvoice(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Create Invoice
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Invoiced" value={formatCurrency(stats.totalInvoiced)} icon={DollarSign} iconColor="emerald" />
        <StatCard title="Paid" value={formatCurrency(stats.totalPaid)} icon={CheckCircle} iconColor="blue" />
        <StatCard title="Outstanding" value={formatCurrency(stats.totalOutstanding)} icon={DollarSign} iconColor="brand-amber" />
        <StatCard title="Overdue" value={formatCurrency(stats.totalOverdue)} icon={AlertTriangle} iconColor="red" />
        <StatCard title="Overdue Count" value={overdueCount} icon={AlertTriangle} iconColor="orange" />
      </div>

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search invoice #, client..."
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
                { value: 'Sent', label: 'Sent' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Overdue', label: 'Overdue' },
                { value: 'Cancelled', label: 'Cancelled' },
              ]}
              className="w-full sm:w-48"
            />
            <Select
              value={clientFilter}
              onValueChange={setClientFilter}
              options={[
                { value: 'all', label: 'All Clients' },
                ...activeClients.map(c => ({ value: c.id, label: c.name })),
              ]}
              className="w-full sm:w-56"
            />
          </div>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <Card>
        <CardContent className="p-0">
          {filteredInvoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No invoices found"
              description={search || statusFilter !== 'all' || clientFilter !== 'all' ? 'Try adjusting your search or filter' : 'Create your first invoice to get started'}
              action={<Button onClick={() => { setEditingInvoice(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Create Invoice</Button>}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table
                columns={[
                  { key: 'number', label: 'Invoice #', sortable: true },
                  { key: 'clientName', label: 'Client', sortable: true },
                  { key: 'date', label: 'Date', sortable: true },
                  { key: 'dueDate', label: 'Due Date', sortable: true },
                  { key: 'total', label: 'Total', sortable: true },
                  { key: 'paidAmount', label: 'Paid', sortable: true },
                  { key: 'balance', label: 'Balance', sortable: true },
                  { key: 'status', label: 'Status', sortable: true },
                  { key: 'actions', label: 'Actions', sortable: false },
                ]}
                data={filteredInvoices}
                renderCell={(invoice, column) => {
                  switch (column.key) {
                    case 'number':
                      return <span className="font-mono font-medium">{formatInvoiceNumber(invoice.number)}</span>;
                    case 'total':
                      return formatCurrency(invoice.total);
                    case 'paidAmount':
                      return formatCurrency(invoice.paidAmount || 0);
                    case 'balance':
                      return (
                        <span className={invoice.balance > 0 ? 'text-brand-amber font-medium' : 'text-emerald-600 font-medium'}>
                          {formatCurrency(invoice.balance || 0)}
                        </span>
                      );
                    case 'status':
                      return (
                        <Badge variant={invoiceStatusColors[invoice.status] || 'default'}>
                          {invoice.status}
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
                            <DropdownItem asChild onClick={() => openViewInvoiceModal(invoice)}>
                              <Eye className="w-4 h-4 mr-2" /> View
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => openEditInvoiceModal(invoice)}>
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownItem>
                            {invoice.status !== 'Paid' && invoice.status !== 'Cancelled' && (
                              <DropdownItem asChild onClick={() => openPaymentModal(invoice)}>
                                <DollarSign className="w-4 h-4 mr-2" /> Record Payment
                              </DropdownItem>
                            )}
                            <DropdownItem asChild onClick={() => { openViewInvoiceModal(invoice); setTimeout(() => handlePrint(), 100); }}>
                              <Printer className="w-4 h-4 mr-2" /> Print
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => setDeletingInvoice(invoice)} className="text-red-600 dark:text-red-400">
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownItem>
                          </DropdownContent>
                        </DropdownMenu>
                      );
                    default:
                      return invoice[column.key] || '—';
                  }
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Invoice Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingInvoice ? 'Edit Invoice' : 'Create Invoice'}
        size="lg"
      >
        <form onSubmit={(e) => handleInvoiceSubmit(e, !!editingInvoice)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Client *</label>
                <Select
                  name="clientId"
                  defaultValue={editingInvoice?.clientId || ''}
                  options={activeClients.map(c => ({ value: c.id, label: c.name }))}
                  error={formErrors.clientId}
                  required
                  placeholder="Select client"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                <Input
                  name="date"
                  type="date"
                  defaultValue={editingInvoice?.date || new Date().toISOString().split('T')[0]}
                  error={formErrors.date}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Due Date *</label>
                <Input
                  name="dueDate"
                  type="date"
                  defaultValue={editingInvoice?.dueDate || ''}
                  error={formErrors.dueDate}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                <Select
                  name="status"
                  defaultValue={editingInvoice?.status || 'Draft'}
                  options={invoiceStatuses.map(s => ({ value: s, label: s }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tax Rate %</label>
                <Input
                  name="taxRate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  defaultValue={editingInvoice?.taxRate || settings.defaultTaxRate || 13}
                  placeholder="13.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Discount</label>
                <Input
                  name="discount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={editingInvoice?.discount || 0}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Loads *</label>
              <Select
                name="loadIds"
                multiple
                defaultValue={editingInvoice?.loadIds || []}
                options={invoicableLoads.map(l => ({ value: l.id, label: `${l.loadNumber} - ${l.origin} → ${l.destination} (${formatCurrency(l.rate * (l.rateType === 'per_ton' ? l.weight : 1))})` }))}
                error={formErrors.loadIds}
                required
                placeholder="Select loads to invoice"
              />
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Only completed loads not yet invoiced are shown ({invoicableLoads.length} available)</p>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingInvoice?.notes || ''}
                placeholder="Payment terms, special instructions..."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<FileText className="w-4 h-4" />}>
              {editingInvoice ? 'Save Changes' : 'Create Invoice'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => { setShowPaymentModal(false); setPayingInvoice(null); }}
        title="Record Payment"
        size="md"
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-0">
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Invoice</label>
              <p className="font-medium">{formatInvoiceNumber(payingInvoice?.number)} - {payingInvoice?.clientName}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Balance Due</label>
              <p className="font-bold text-brand-amber">{formatCurrency(payingInvoice?.balance || payingInvoice?.total)}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount *</label>
              <Input
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                max={payingInvoice?.balance || payingInvoice?.total}
                defaultValue={paymentForm.amount}
                onChange={(e) => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value) || 0})}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
              <Input
                name="date"
                type="date"
                defaultValue={paymentForm.date}
                onChange={(e) => setPaymentForm({...paymentForm, date: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method *</label>
              <Select
                name="paymentMethod"
                defaultValue={paymentForm.paymentMethod}
                options={paymentMethods.map(m => ({ value: m, label: m }))}
                onValueChange={(v) => setPaymentForm({...paymentForm, paymentMethod: v})}
                required
              />
            </div>
            {paymentForm.paymentMethod === 'Cheque' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Cheque Number *</label>
                <Input
                  name="chequeNumber"
                  defaultValue={paymentForm.chequeNumber}
                  onChange={(e) => setPaymentForm({...paymentForm, chequeNumber: e.target.value})}
                  placeholder="CHQ-123456"
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reference</label>
              <Input
                name="reference"
                defaultValue={paymentForm.reference}
                onChange={(e) => setPaymentForm({...paymentForm, reference: e.target.value})}
                placeholder="Invoice payment, deposit, etc."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={paymentForm.notes}
                onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                placeholder="Additional notes"
                className="min-h-[60px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => { setShowPaymentModal(false); setPayingInvoice(null); }}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<DollarSign className="w-4 h-4" />}>
              Record Payment
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deletingInvoice}
        onClose={() => setDeletingInvoice(null)}
        onConfirm={handleInvoiceDelete}
        title="Delete Invoice"
        message="Are you sure you want to delete this invoice? This will also remove any recorded payments."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default Invoices;