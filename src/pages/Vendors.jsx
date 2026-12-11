import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  Filter,
  MapPin,
  Phone,
  Mail,
  DollarSign,
  FileText,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  Loader2,
  Package,
  AlertTriangle,
  CheckCircle,
  Receipt,
  CreditCard,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActiveVendors, selectActivePurchases, selectPurchasesByVendor } from '../store';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/format.js';
import { validateVendor, validatePurchase } from '../lib/validators.js';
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
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const vendorStatuses = ['Active', 'Inactive', 'On Hold'];
const vendorStatusColors = {
  Active: 'success',
  Inactive: 'gray',
  'On Hold': 'warning',
};

const purchaseCategories = [
  'Fuel',
  'Maintenance',
  'Repairs',
  'Insurance',
  'Permits/Licenses',
  'Tires',
  'Parts',
  'Shop Supplies',
  'Tolls',
  'Other',
];

const paymentMethods = ['Cash', 'Cheque', 'Credit Card', 'E-Transfer', 'Account', 'Other'];
const purchaseStatuses = ['Pending', 'Paid', 'Reconciled'];

const Vendors = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    vendors,
    purchases,
    addVendor,
    updateVendor,
    deleteVendor,
    addPurchase,
    updatePurchase,
    deletePurchase,
  } = useAppStore();

  const activeVendors = useMemo(() => selectActiveVendors({ vendors }), [vendors]);
  const vendor = id ? activeVendors.find(v => v.id === id) : null;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [deletingVendor, setDeletingVendor] = useState(null);
  const [viewingVendor, setViewingVendor] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useState('list');

  // Vendor purchases
  const vendorPurchases = useMemo(() => {
    if (!vendor) return [];
    return selectPurchasesByVendor({ purchases }, vendor.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [purchases, vendor]);

  // Filtered vendors
  const filteredVendors = useMemo(() => {
    return activeVendors.filter(vendor => {
      const matchesSearch = search === '' ||
        vendor.name.toLowerCase().includes(search.toLowerCase()) ||
        vendor.contactName?.toLowerCase().includes(search.toLowerCase()) ||
        vendor.email?.toLowerCase().includes(search.toLowerCase()) ||
        vendor.phone.includes(search);
      const matchesStatus = statusFilter === 'all' || vendor.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [activeVendors, search, statusFilter]);

  // Vendor stats
  const totalSpent = vendorPurchases
    .filter(p => p.status === 'Paid' || p.status === 'Reconciled')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const pendingAmount = vendorPurchases
    .filter(p => p.status === 'Pending')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const thisYear = new Date().getFullYear();
  const ytdAmount = vendorPurchases
    .filter(p => new Date(p.date).getFullYear() === thisYear && (p.status === 'Paid' || p.status === 'Reconciled'))
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const breakdown = {};
    vendorPurchases
      .filter(p => p.status === 'Paid' || p.status === 'Reconciled')
      .forEach(p => {
        breakdown[p.category] = (breakdown[p.category] || 0) + (p.amount || 0);
      });
    return Object.entries(breakdown)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [vendorPurchases]);

  const handleVendorSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    const errors = validateVendor(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingVendor) {
        updateVendor(editingVendor.id, data);
        toast.success('Updated', 'Vendor updated successfully');
      } else {
        addVendor(data);
        toast.success('Created', 'Vendor created successfully');
      }
      setShowCreateModal(false);
      setEditingVendor(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handlePurchaseSubmit = (e, isEdit = false, editingPurchase = null) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert numeric fields
    if (data.amount) data.amount = parseFloat(data.amount);
    if (data.quantity) data.quantity = parseFloat(data.quantity);
    if (data.unitPrice) data.unitPrice = parseFloat(data.unitPrice);
    if (data.taxAmount) data.taxAmount = parseFloat(data.taxAmount);

    // Convert date
    if (data.date) data.date = new Date(data.date).toISOString().split('T')[0];

    const errors = validatePurchase(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      data.vendorId = vendor.id;
      if (isEdit && editingPurchase) {
        updatePurchase(editingPurchase.id, data);
        toast.success('Updated', 'Purchase updated successfully');
      } else {
        addPurchase(data);
        toast.success('Created', 'Purchase recorded successfully');
      }
      setShowCreateModal(false);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleVendorDelete = () => {
    if (!deletingVendor) return;
    try {
      deleteVendor(deletingVendor.id);
      toast.success('Archived', 'Vendor archived');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingVendor(null);
  };

  const handlePurchaseDelete = (purchaseId) => {
    try {
      deletePurchase(purchaseId);
      toast.success('Deleted', 'Purchase deleted');
    } catch (err) {
      toast.error('Error', err.message);
    }
  };

  const openEditVendorModal = (vendor) => {
    setEditingVendor(vendor);
    setShowCreateModal(true);
  };

  const openViewVendorModal = (vendor) => {
    setViewingVendor(vendor);
  };

  const openEditPurchaseModal = (purchase) => {
    setShowCreateModal(true);
    // We'll use a separate state for purchase editing
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingVendor(null);
    setFormErrors({});
  };

  if (id && vendor) {
    // Vendor detail view with tabs
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link to="/vendors" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Vendors</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{vendor.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{vendor.contactName} • {vendor.category}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditVendorModal(vendor)}>Edit</Button>
            <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingVendor(vendor)} className="text-red-600 hover:bg-red-50">Archive</Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabList>
            <TabTrigger value="overview">Overview</TabTrigger>
            <TabTrigger value="purchases">Purchases ({vendorPurchases.length})</TabTrigger>
          </TabList>

          <TabContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Profile</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Status</p>
                        <Badge variant={vendorStatusColors[vendor.status] || 'default'}>{vendor.status}</Badge>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Category</p>
                        <p className="font-medium">{vendor.category}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Contact</p>
                        <p className="font-medium">{vendor.contactName || '—'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Phone</p>
                        <p className="font-medium"><a href={`tel:${vendor.phone}`} className="hover:underline">{vendor.phone}</a></p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Email</p>
                        <p className="font-medium"><a href={`mailto:${vendor.email}`} className="hover:underline">{vendor.email || '—'}</a></p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-slate-500 dark:text-slate-400">Address</p>
                        <p className="font-medium whitespace-pre-wrap">{vendor.address || '—'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Payment Terms</p>
                        <p className="font-medium">{vendor.paymentTerms || 30} days</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Tax ID</p>
                        <p className="font-medium">{vendor.taxId || '—'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Purchases</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {vendorPurchases.length === 0 ? (
                      <div className="p-8 text-center">
                        <Receipt className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">No purchases recorded yet</p>
                        <Button onClick={() => setShowCreateModal(true)} leftIcon={<Plus className="w-4 h-4" />} className="mt-4">Record Purchase</Button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-700">
                        {vendorPurchases.slice(0, 10).map(purchase => (
                          <div key={purchase.id} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-brand-amber/10 flex items-center justify-center flex-shrink-0">
                                <Package className="w-5 h-5 text-brand-amber" />
                              </div>
                              <div>
                                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {purchase.description || purchase.category}
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                  {formatDate(purchase.date)} · {purchase.category}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-right">
                              <Badge variant={purchase.status === 'Paid' ? 'success' : purchase.status === 'Reconciled' ? 'info' : 'warning'} size="sm">
                                {purchase.status}
                              </Badge>
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {formatCurrency(purchase.amount)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Spending Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <StatCard
                      title="Total Spent"
                      value={formatCurrency(totalSpent)}
                      icon={DollarSign}
                      iconColor="emerald"
                    />
                    <StatCard
                      title="YTD ({thisYear})"
                      value={formatCurrency(ytdAmount)}
                      icon={DollarSign}
                      iconColor="blue"
                    />
                    <StatCard
                      title="Pending"
                      value={formatCurrency(pendingAmount)}
                      icon={DollarSign}
                      iconColor="amber"
                    />
                    <StatCard
                      title="Transactions"
                      value={vendorPurchases.length}
                      icon={Receipt}
                      iconColor="purple"
                    />
                  </CardContent>
                </Card>

                {categoryBreakdown.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Top Categories</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {categoryBreakdown.map(([category, amount]) => (
                        <div key={category} className="flex items-center justify-between">
                          <span className="text-sm text-slate-600 dark:text-slate-400">{category}</span>
                          <span className="font-medium text-slate-900 dark:text-white">{formatCurrency(amount)}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button variant="outline" className="w-full justify-start" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
                      Record Purchase
                    </Button>
                    <Button variant="outline" className="w-full justify-start" leftIcon={<Phone className="w-4 h-4" />} onClick={() => window.open(`tel:${vendor.phone}`)}>
                      Call Vendor
                    </Button>
                    <Button variant="outline" className="w-full justify-start" leftIcon={<Mail className="w-4 h-4" />} onClick={() => vendor.email && window.open(`mailto:${vendor.email}`)}>
                      Email Vendor
                    </Button>
                    <Button variant="outline" className="w-full justify-start" leftIcon={<MapPin className="w-4 h-4" />} onClick={() => vendor.address && window.open(`https://maps.google.com/?q=${encodeURIComponent(vendor.address)}`, '_blank')}>
                      View Location
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabContent>

          <TabContent value="purchases">
            <div className="mt-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">All Purchases</h3>
                <Button onClick={() => setShowCreateModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                  Record Purchase
                </Button>
              </div>

              <Card>
                <CardContent className="p-0">
                  {vendorPurchases.length === 0 ? (
                    <EmptyState
                      icon={Receipt}
                      title="No purchases recorded"
                      description="Record your first purchase to start tracking expenses"
                      action={<Button onClick={() => setShowCreateModal(true)} leftIcon={<Plus className="w-4 h-4" />}>Record Purchase</Button>}
                      className="py-12"
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <Table
                        columns={[
                          { key: 'date', label: 'Date', sortable: true },
                          { key: 'category', label: 'Category', sortable: true },
                          { key: 'description', label: 'Description', sortable: false },
                          { key: 'quantity', label: 'Qty', sortable: true },
                          { key: 'unitPrice', label: 'Unit Price', sortable: true },
                          { key: 'amount', label: 'Amount', sortable: true },
                          { key: 'taxAmount', label: 'Tax', sortable: true },
                          { key: 'paymentMethod', label: 'Payment', sortable: true },
                          { key: 'status', label: 'Status', sortable: true },
                          { key: 'actions', label: 'Actions', sortable: false },
                        ]}
                        data={vendorPurchases}
                        renderCell={(purchase, column) => {
                          switch (column.key) {
                            case 'date':
                              return formatDate(purchase.date);
                            case 'amount':
                              return formatCurrency(purchase.amount);
                            case 'unitPrice':
                              return formatCurrency(purchase.unitPrice || 0);
                            case 'taxAmount':
                              return formatCurrency(purchase.taxAmount || 0);
                            case 'status':
                              return (
                                <Badge
                                  variant={
                                    purchase.status === 'Paid' ? 'success' :
                                    purchase.status === 'Reconciled' ? 'info' :
                                    'warning'
                                  }
                                >
                                  {purchase.status}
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
                                    <DropdownItem onClick={() => handlePurchaseDelete(purchase.id)} className="text-red-600 dark:text-red-400">
                                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                                    </DropdownItem>
                                  </DropdownContent>
                                </DropdownMenu>
                              );
                            default:
                              return purchase[column.key] || '—';
                          }
                        }}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabContent>
        </Tabs>

        {/* Vendor Create/Edit Modal */}
        <Modal
          isOpen={showCreateModal && !editingVendor && activeTab === 'overview'}
          onClose={closeModals}
          title={editingVendor ? 'Edit Vendor' : 'Add Vendor'}
          size="lg"
        >
          <form onSubmit={(e) => handleVendorSubmit(e, !!editingVendor)} className="space-y-0">
            <div className="p-6 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Vendor Name *</label>
                  <Input
                    name="name"
                    defaultValue={editingVendor?.name || ''}
                    placeholder="Petro Canada"
                    error={formErrors.name}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <Select
                    name="category"
                    defaultValue={editingVendor?.category || 'Fuel'}
                    options={[
                      { value: 'Fuel', label: 'Fuel' },
                      { value: 'Maintenance', label: 'Maintenance' },
                      { value: 'Repairs', label: 'Repairs' },
                      { value: 'Insurance', label: 'Insurance' },
                      { value: 'Permits/Licenses', label: 'Permits/Licenses' },
                      { value: 'Tires', label: 'Tires' },
                      { value: 'Parts', label: 'Parts' },
                      { value: 'Shop Supplies', label: 'Shop Supplies' },
                      { value: 'Tolls', label: 'Tolls' },
                      { value: 'Other', label: 'Other' },
                    ]}
                    error={formErrors.category}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contact Name</label>
                  <Input
                    name="contactName"
                    defaultValue={editingVendor?.contactName || ''}
                    placeholder="John Smith"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone *</label>
                  <Input
                    name="phone"
                    type="tel"
                    defaultValue={editingVendor?.phone || ''}
                    placeholder="(416) 555-0123"
                    error={formErrors.phone}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <Input
                    name="email"
                    type="email"
                    defaultValue={editingVendor?.email || ''}
                    placeholder="billing@vendor.com"
                    error={formErrors.email}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
                  <Select
                    name="status"
                    defaultValue={editingVendor?.status || 'Active'}
                    options={vendorStatuses.map(s => ({ value: s, label: s }))}
                    error={formErrors.status}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Terms (days)</label>
                  <Input
                    name="paymentTerms"
                    type="number"
                    min="0"
                    max="365"
                    defaultValue={editingVendor?.paymentTerms || 30}
                    placeholder="30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tax ID</label>
                  <Input
                    name="taxId"
                    defaultValue={editingVendor?.taxId || ''}
                    placeholder="123456789RT0001"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
                <Input
                  name="address"
                  defaultValue={editingVendor?.address || ''}
                  placeholder="123 Supplier Ave, Toronto, ON"
                  className="min-h-[80px]"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editingVendor?.notes || ''}
                  placeholder="Account numbers, special terms, etc."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={closeModals}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
                {editingVendor ? 'Save Changes' : 'Add Vendor'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Purchase Create/Edit Modal */}
        <Modal
          isOpen={showCreateModal && activeTab === 'purchases'}
          onClose={closeModals}
          title="Record Purchase"
          size="lg"
        >
          <form onSubmit={(e) => handlePurchaseSubmit(e)} className="space-y-0">
            <div className="p-6 overflow-y-auto max-h-[80vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                  <Input
                    name="date"
                    type="date"
                    defaultValue={new Date().toISOString().split('T')[0]}
                    error={formErrors.date}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <Select
                    name="category"
                    defaultValue="Fuel"
                    options={purchaseCategories.map(c => ({ value: c, label: c }))}
                    error={formErrors.category}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description *</label>
                  <Input
                    name="description"
                    placeholder="Diesel fuel - 500L"
                    error={formErrors.description}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Quantity</label>
                  <Input
                    name="quantity"
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit Price</label>
                  <Input
                    name="unitPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="1.45"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Total Amount *</label>
                  <Input
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="725.00"
                    error={formErrors.amount}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tax Amount</label>
                  <Input
                    name="taxAmount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="94.25"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
                  <Select
                    name="paymentMethod"
                    defaultValue="Credit Card"
                    options={paymentMethods.map(m => ({ value: m, label: m }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <Select
                    name="status"
                    defaultValue="Paid"
                    options={purchaseStatuses.map(s => ({ value: s, label: s }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reference / Invoice #</label>
                  <Input
                    name="reference"
                    placeholder="INV-2024-001234"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <Input
                  name="notes"
                  placeholder="Truck #, mileage, etc."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={closeModals}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<Receipt className="w-4 h-4" />}>
                Record Purchase
              </Button>
            </div>
          </form>
        </Modal>

        {/* Vendor View Modal */}
        <Modal
          isOpen={!!viewingVendor}
          onClose={() => setViewingVendor(null)}
          title="Vendor Details"
          size="md"
        >
          {viewingVendor && (
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Name</p>
                  <p className="font-medium">{viewingVendor.name}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Status</p>
                  <Badge variant={vendorStatusColors[viewingVendor.status] || 'default'}>{viewingVendor.status}</Badge>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Category</p>
                  <p className="font-medium">{viewingVendor.category}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Contact</p>
                  <p className="font-medium">{viewingVendor.contactName || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Phone</p>
                  <p className="font-medium">{viewingVendor.phone}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Email</p>
                  <p className="font-medium">{viewingVendor.email || '—'}</p>
                </div>
              </div>
              {viewingVendor.address && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Address</p>
                  <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewingVendor.address}</p>
                </div>
              )}
            </div>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={!!deletingVendor}
          onClose={() => setDeletingVendor(null)}
          onConfirm={handleVendorDelete}
          title="Archive Vendor"
          message="Are you sure you want to archive this vendor? This will hide them from the active list but preserve all history."
          confirmText="Archive"
          variant="danger"
        />
      </div>
    );
  }

  // Main vendors list view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Vendors</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage vendors and track purchases</p>
        </div>
        <Button onClick={() => { setEditingVendor(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Add Vendor
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search name, contact, category..."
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
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
                { value: 'On Hold', label: 'On Hold' },
              ]}
              className="w-full sm:w-48"
            />
          </div>
        </CardContent>
      </Card>

      {/* Vendors List */}
      <Card>
        <CardContent className="p-0">
          {filteredVendors.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No vendors found"
              description={search || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Add your first vendor to start tracking purchases'}
              action={<Button onClick={() => { setEditingVendor(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Add Vendor</Button>}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table
                columns={[
                  { key: 'name', label: 'Name', sortable: true },
                  { key: 'category', label: 'Category', sortable: true },
                  { key: 'contactName', label: 'Contact', sortable: true },
                  { key: 'phone', label: 'Phone', sortable: false },
                  { key: 'email', label: 'Email', sortable: true },
                  { key: 'status', label: 'Status', sortable: true },
                  { key: 'actions', label: 'Actions', sortable: false },
                ]}
                data={filteredVendors}
                renderCell={(vendor, column) => {
                  switch (column.key) {
                    case 'status':
                      return <Badge variant={vendorStatusColors[vendor.status] || 'default'}>{vendor.status}</Badge>;
                    case 'actions':
                      return (
                        <DropdownMenu>
                          <DropdownTrigger asChild>
                            <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                              <MoreVertical className="w-4 h-4 text-slate-500" />
                            </button>
                          </DropdownTrigger>
                          <DropdownContent align="end">
                            <DropdownItem asChild onClick={() => openViewVendorModal(vendor)}>
                              <Eye className="w-4 h-4 mr-2" /> View
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => openEditVendorModal(vendor)}>
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => navigate(`/vendors/${vendor.id}?tab=purchases`)}>
                              <Receipt className="w-4 h-4 mr-2" /> View Purchases
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => setDeletingVendor(vendor)} className="text-red-600 dark:text-red-400">
                              <Trash2 className="w-4 h-4 mr-2" /> Archive
                            </DropdownItem>
                          </DropdownContent>
                        </DropdownMenu>
                      );
                    default:
                      return vendor[column.key] || '—';
                  }
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Vendor Modal */}
      <Modal
        isOpen={showCreateModal && activeTab === 'list'}
        onClose={closeModals}
        title={editingVendor ? 'Edit Vendor' : 'Add Vendor'}
        size="lg"
      >
        <form onSubmit={(e) => handleVendorSubmit(e, !!editingVendor)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Vendor Name *</label>
                <Input
                  name="name"
                  defaultValue={editingVendor?.name || ''}
                  placeholder="Petro Canada"
                  error={formErrors.name}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                <Select
                  name="category"
                  defaultValue={editingVendor?.category || 'Fuel'}
                  options={[
                    { value: 'Fuel', label: 'Fuel' },
                    { value: 'Maintenance', label: 'Maintenance' },
                    { value: 'Repairs', label: 'Repairs' },
                    { value: 'Insurance', label: 'Insurance' },
                    { value: 'Permits/Licenses', label: 'Permits/Licenses' },
                    { value: 'Tires', label: 'Tires' },
                    { value: 'Parts', label: 'Parts' },
                    { value: 'Shop Supplies', label: 'Shop Supplies' },
                    { value: 'Tolls', label: 'Tolls' },
                    { value: 'Other', label: 'Other' },
                  ]}
                  error={formErrors.category}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contact Name</label>
                <Input
                  name="contactName"
                  defaultValue={editingVendor?.contactName || ''}
                  placeholder="John Smith"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone *</label>
                <Input
                  name="phone"
                  type="tel"
                  defaultValue={editingVendor?.phone || ''}
                  placeholder="(416) 555-0123"
                  error={formErrors.phone}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <Input
                  name="email"
                  type="email"
                  defaultValue={editingVendor?.email || ''}
                  placeholder="billing@vendor.com"
                  error={formErrors.email}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
                <Select
                  name="status"
                  defaultValue={editingVendor?.status || 'Active'}
                  options={vendorStatuses.map(s => ({ value: s, label: s }))}
                  error={formErrors.status}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Terms (days)</label>
                <Input
                  name="paymentTerms"
                  type="number"
                  min="0"
                  max="365"
                  defaultValue={editingVendor?.paymentTerms || 30}
                  placeholder="30"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tax ID</label>
                <Input
                  name="taxId"
                  defaultValue={editingVendor?.taxId || ''}
                  placeholder="123456789RT0001"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
              <Input
                name="address"
                defaultValue={editingVendor?.address || ''}
                placeholder="123 Supplier Ave, Toronto, ON"
                className="min-h-[80px]"
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingVendor?.notes || ''}
                placeholder="Account numbers, special terms, etc."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
              {editingVendor ? 'Save Changes' : 'Add Vendor'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewingVendor}
        onClose={() => setViewingVendor(null)}
        title="Vendor Details"
        size="md"
      >
        {viewingVendor && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Name</p>
                <p className="font-medium">{viewingVendor.name}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={vendorStatusColors[viewingVendor.status] || 'default'}>{viewingVendor.status}</Badge>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Category</p>
                <p className="font-medium">{viewingVendor.category}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Contact</p>
                <p className="font-medium">{viewingVendor.contactName || '—'}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Phone</p>
                <p className="font-medium">{viewingVendor.phone}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-medium">{viewingVendor.email || '—'}</p>
              </div>
            </div>
            {viewingVendor.address && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Address</p>
                <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewingVendor.address}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deletingVendor}
        onClose={() => setDeletingVendor(null)}
        onConfirm={handleVendorDelete}
        title="Archive Vendor"
        message="Are you sure you want to archive this vendor? This will hide them from the active list but preserve all history."
        confirmText="Archive"
        variant="danger"
      />
    </div>
  );
};

export default Vendors;