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
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActiveClients } from '../store';
import { getInvoicableLoads, generateInvoice, getInvoiceStats } from '../services/invoicing.js';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/format.js';
import { validateClient } from '../lib/validators.js';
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
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const clientStatuses = ['Active', 'Inactive', 'On Hold'];
const clientStatusColors = {
  Active: 'success',
  Inactive: 'gray',
  'On Hold': 'warning',
};

const Clients = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    clients,
    loads,
    invoices,
    addClient,
    updateClient,
    deleteClient,
  } = useAppStore();

  const activeClients = useMemo(() => selectActiveClients({ clients }), [clients]);
  const client = id ? activeClients.find(c => c.id === id) : null;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [deletingClient, setDeletingClient] = useState(null);
  const [viewingClient, setViewingClient] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Filtered clients
  const filteredClients = useMemo(() => {
    return activeClients.filter(client => {
      const matchesSearch = search === '' ||
        client.name.toLowerCase().includes(search.toLowerCase()) ||
        client.contactName?.toLowerCase().includes(search.toLowerCase()) ||
        client.email?.toLowerCase().includes(search.toLowerCase()) ||
        client.phone.includes(search);
      const matchesStatus = statusFilter === 'all' || client.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [activeClients, search, statusFilter]);

  // Client stats
  const clientLoads = useMemo(() => loads.filter(l => l.clientId === (client?.id || '') && !l.archived), [loads, client]);
  const clientInvoices = useMemo(() => invoices.filter(i => i.clientId === (client?.id || '') && !i.archived), [invoices, client]);
  const completedLoads = clientLoads.filter(l => l.status === 'Completed');
  const uninvoicedLoads = clientLoads.filter(l => l.status === 'Completed' && !l.invoiceId);
  const outstandingAmount = clientInvoices
    .filter(i => i.status !== 'Paid')
    .reduce((sum, i) => sum + (i.balance || 0), 0);
  const totalRevenue = clientInvoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + (i.total || 0), 0);

  const handleSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Validate
    const errors = validateClient(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingClient) {
        updateClient(editingClient.id, data);
        toast.success('Updated', 'Client updated successfully');
      } else {
        addClient(data);
        toast.success('Created', 'Client created successfully');
      }
      setShowCreateModal(false);
      setEditingClient(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleDelete = () => {
    if (!deletingClient) return;
    try {
      deleteClient(deletingClient.id);
      toast.success('Archived', 'Client archived');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingClient(null);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setShowCreateModal(true);
  };

  const openViewModal = (client) => {
    setViewingClient(client);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingClient(null);
    setFormErrors({});
  };

  if (id && client) {
    // Client detail view
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link to="/clients" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Clients</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{client.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{client.contactName} • {client.email || 'No email'}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditModal(client)}>Edit</Button>
            <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingClient(client)} className="text-red-600 hover:bg-red-50">Archive</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Status</p>
                    <Badge variant={clientStatusColors[client.status] || 'default'}>{client.status}</Badge>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Contact</p>
                    <p className="font-medium">{client.contactName || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Phone</p>
                    <p className="font-medium"><a href={`tel:${client.phone}`} className="hover:underline">{client.phone}</a></p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Email</p>
                    <p className="font-medium"><a href={`mailto:${client.email}`} className="hover:underline">{client.email || '—'}</a></p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-slate-500 dark:text-slate-400">Billing Address</p>
                    <p className="font-medium whitespace-pre-wrap">{client.billingAddress || '—'}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-slate-500 dark:text-slate-400">Job Site Address</p>
                    <p className="font-medium whitespace-pre-wrap">{client.jobSiteAddress || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Payment Terms</p>
                    <p className="font-medium">{client.paymentTerms || 30} days</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Tax Exempt</p>
                    <Badge variant={client.taxExempt ? 'success' : 'gray'}>{client.taxExempt ? 'Yes' : 'No'}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                action={
                  <Link to={`/invoices/new?clientId=${client.id}`}>
                    <Button leftIcon={<FileText className="w-4 h-4" />} size="sm">Create Invoice</Button>
                  </Link>
                }
              >
                <CardTitle>Recent Loads</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {clientLoads.length === 0 ? (
                  <div className="p-8 text-center">
                    <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-slate-500 dark:text-slate-400">No loads for this client yet</p>
                    <Link to="/dispatch/new" className="mt-4 inline-block">
                      <Button leftIcon={<Loader2 className="w-4 h-4" />}>Create Load</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-700">
                    {clientLoads
                      .sort((a, b) => new Date(b.pickupDateTime) - new Date(a.pickupDateTime))
                      .slice(0, 10)
                      .map(load => (
                        <Link
                          key={load.id}
                          to={`/dispatch/${load.id}`}
                          className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-brand-amber/10 flex items-center justify-center flex-shrink-0">
                              <Package className="w-5 h-5 text-brand-amber" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {load.loadNo} - {load.material}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                {formatDate(load.pickupDateTime)} · {formatCurrency(load.amount)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-right">
                            <Badge variant={loadStatusColors[load.status] || 'default'} size="sm">
                              {load.status}
                            </Badge>
                          </div>
                        </Link>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Invoices</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {clientInvoices.length === 0 ? (
                  <div className="p-8 text-center">
                    <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-slate-500 dark:text-slate-400">No invoices for this client yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-700">
                    {clientInvoices
                      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                      .map(invoice => (
                        <Link
                          key={invoice.id}
                          to={`/invoices/${invoice.id}`}
                          className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                              <FileText className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {invoice.invoiceNo}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                {formatDate(invoice.invoiceDate)} · {formatCurrency(invoice.total)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-right">
                            <Badge variant={invoice.status === 'Paid' ? 'success' : invoice.status === 'Overdue' ? 'danger' : 'warning'} size="sm">
                              {invoice.status}
                            </Badge>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {formatCurrency(invoice.balance)}
                            </span>
                          </div>
                        </Link>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Financial Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <StatCard
                  title="Total Revenue"
                  value={formatCurrency(totalRevenue)}
                  icon={DollarSign}
                  iconColor="emerald"
                />
                <StatCard
                  title="Outstanding"
                  value={formatCurrency(outstandingAmount)}
                  icon={DollarSign}
                  iconColor="amber"
                />
                <StatCard
                  title="Completed Loads"
                  value={completedLoads.length}
                  icon={CheckCircle}
                  iconColor="blue"
                />
                <StatCard
                  title="To Invoice"
                  value={uninvoicedLoads.length}
                  icon={FileText}
                  iconColor="purple"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to={`/dispatch/new?clientId=${client.id}`}>
                  <Button variant="outline" className="w-full justify-start" leftIcon={<Loader2 className="w-4 h-4" />}>
                    Create Load
                  </Button>
                </Link>
                <Link to={`/invoices/new?clientId=${client.id}`}>
                  <Button variant="outline" className="w-full justify-start" leftIcon={<FileText className="w-4 h-4" />}>
                    Create Invoice
                  </Button>
                </Link>
                <Button variant="outline" className="w-full justify-start" leftIcon={<Phone className="w-4 h-4" />} onClick={() => window.open(`tel:${client.phone}`)}>
                  Call Client
                </Button>
                <Button variant="outline" className="w-full justify-start" leftIcon={<Mail className="w-4 h-4" />} onClick={() => client.email && window.open(`mailto:${client.email}`)}>
                  Email Client
                </Button>
                <Button variant="outline" className="w-full justify-start" leftIcon={<MapPin className="w-4 h-4" />} onClick={() => client.jobSiteAddress && window.open(`https://maps.google.com/?q=${encodeURIComponent(client.jobSiteAddress)}`, '_blank')}>
                  View Job Site
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        <ConfirmDialog
          isOpen={!!deletingClient}
          onClose={() => setDeletingClient(null)}
          onConfirm={handleDelete}
          title="Archive Client"
          message="Are you sure you want to archive this client? This will hide them from the active list but preserve all history."
          confirmText="Archive"
          variant="danger"
        />
      </div>
    );
  }

  // Main clients list view
  const loadStatusColors = {
    Assigned: 'info',
    'In Progress': 'warning',
    Completed: 'success',
    Cancelled: 'gray',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Clients</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage clients, contacts, and billing info</p>
        </div>
        <Button onClick={() => { setEditingClient(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Add Client
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search name, contact, email, phone..."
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

      {/* Clients List */}
      <Card>
        <CardContent className="p-0">
          {filteredClients.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No clients found"
              description={search || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Add your first client to get started'}
              action={<Button onClick={() => { setEditingClient(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Add Client</Button>}
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table
                columns={[
                  { key: 'name', label: 'Name', sortable: true },
                  { key: 'contactName', label: 'Contact', sortable: true },
                  { key: 'phone', label: 'Phone', sortable: false },
                  { key: 'email', label: 'Email', sortable: true },
                  { key: 'status', label: 'Status', sortable: true },
                  { key: 'paymentTerms', label: 'Terms', sortable: false },
                  { key: 'actions', label: 'Actions', sortable: false },
                ]}
                data={filteredClients}
                renderCell={(client, column) => {
                  switch (column.key) {
                    case 'status':
                      return <Badge variant={clientStatusColors[client.status] || 'default'}>{client.status}</Badge>;
                    case 'paymentTerms':
                      return client.paymentTerms ? `${client.paymentTerms} days` : '—';
                    case 'actions':
                      return (
                        <DropdownMenu>
                          <DropdownTrigger asChild>
                            <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                              <MoreVertical className="w-4 h-4 text-slate-500" />
                            </button>
                          </DropdownTrigger>
                          <DropdownContent align="end">
                            <DropdownItem asChild onClick={() => openViewModal(client)}>
                              <Eye className="w-4 h-4 mr-2" /> View
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => openEditModal(client)}>
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => navigate(`/dispatch/new?clientId=${client.id}`)}>
                              <Loader2 className="w-4 h-4 mr-2" /> New Load
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => navigate(`/invoices/new?clientId=${client.id}`)}>
                              <FileText className="w-4 h-4 mr-2" /> New Invoice
                            </DropdownItem>
                            <DropdownItem asChild onClick={() => setDeletingClient(client)} className="text-red-600 dark:text-red-400">
                              <Trash2 className="w-4 h-4 mr-2" /> Archive
                            </DropdownItem>
                          </DropdownContent>
                        </DropdownMenu>
                      );
                    default:
                      return client[column.key] || '—';
                  }
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingClient ? 'Edit Client' : 'Add Client'}
        size="lg"
      >
        <form onSubmit={(e) => handleSubmit(e, !!editingClient)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Company Name *</label>
                <Input
                  name="name"
                  defaultValue={editingClient?.name || ''}
                  placeholder="ABC Construction Ltd."
                  error={formErrors.name}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contact Name</label>
                <Input
                  name="contactName"
                  defaultValue={editingClient?.contactName || ''}
                  placeholder="John Smith"
                  error={formErrors.contactName}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone *</label>
                <Input
                  name="phone"
                  type="tel"
                  defaultValue={editingClient?.phone || ''}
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
                  defaultValue={editingClient?.email || ''}
                  placeholder="billing@abcconstruction.com"
                  error={formErrors.email}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
                <Select
                  name="status"
                  defaultValue={editingClient?.status || 'Active'}
                  options={clientStatuses.map(s => ({ value: s, label: s }))}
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
                  defaultValue={editingClient?.paymentTerms || 30}
                  placeholder="30"
                  error={formErrors.paymentTerms}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Billing Address</label>
              <Input
                name="billingAddress"
                defaultValue={editingClient?.billingAddress || ''}
                placeholder="123 Main St, Toronto, ON M5V 2A1"
                className="min-h-[80px]"
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Job Site Address</label>
              <Input
                name="jobSiteAddress"
                defaultValue={editingClient?.jobSiteAddress || ''}
                placeholder="456 Job Site Rd, Mississauga, ON"
                className="min-h-[80px]"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Input
                name="taxExempt"
                type="checkbox"
                id="taxExempt"
                defaultChecked={editingClient?.taxExempt || false}
                className="w-4 h-4"
              />
              <label htmlFor="taxExempt" className="text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                Tax Exempt
              </label>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingClient?.notes || ''}
                placeholder="Special billing instructions, contacts, etc."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
              {editingClient ? 'Save Changes' : 'Add Client'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewingClient}
        onClose={() => setViewingClient(null)}
        title="Client Details"
        size="md"
      >
        {viewingClient && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Name</p>
                <p className="font-medium">{viewingClient.name}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={clientStatusColors[viewingClient.status] || 'default'}>{viewingClient.status}</Badge>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Contact</p>
                <p className="font-medium">{viewingClient.contactName || '—'}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Phone</p>
                <p className="font-medium">{viewingClient.phone}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-medium">{viewingClient.email || '—'}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Payment Terms</p>
                <p className="font-medium">{viewingClient.paymentTerms || 30} days</p>
              </div>
            </div>
            {viewingClient.billingAddress && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Billing Address</p>
                <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewingClient.billingAddress}</p>
              </div>
            )}
            {viewingClient.jobSiteAddress && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Job Site</p>
                <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewingClient.jobSiteAddress}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deletingClient}
        onClose={() => setDeletingClient(null)}
        onConfirm={handleDelete}
        title="Archive Client"
        message="Are you sure you want to archive this client? This will hide them from the active list but preserve all history."
        confirmText="Archive"
        variant="danger"
      />
    </div>
  );
};

export default Clients;