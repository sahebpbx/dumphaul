import { useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Filter,
  IdCard,
  AlertTriangle,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Shield,
  Clock,
  Link,
  Package,
  CheckCircle,
  DollarSign,
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActiveDrivers } from '../store';
import { getExpiryStatus, getExpiringDriverItems } from '../services/expiry.js';
import { formatDate, formatRelativeTime, formatCurrency } from '../lib/format.js';
import { validateDriver } from '../lib/validators.js';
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
  Tabs,
  TabList,
  TabTrigger,
  TabContent,
  EmptyState,
  Skeleton,
  SkeletonCard,
  ConfirmDialog,
  DropdownMenu,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  Avatar,
  StatCard,
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const driverStatuses = ['Available', 'On Load', 'Off Duty', 'Unavailable'];
const driverStatusColors = {
  Available: 'success',
  'On Load': 'warning',
  'Off Duty': 'gray',
  Unavailable: 'danger',
};

const loadStatuses = ['Assigned', 'In Progress', 'Completed'];
const loadStatusColors = {
  Assigned: 'info',
  'In Progress': 'warning',
  Completed: 'success',
  Cancelled: 'gray',
};

const licenseClasses = ['AZ', 'DZ', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'G1', 'G2', 'M'];

const expiryFields = [
  { key: 'licenseExpiry', label: 'IdCard', icon: IdCard },
  { key: 'medicalExpiry', label: 'Medical', icon: Shield },
  { key: 'abstractExpiry', label: 'Abstract', icon: Clock },
];

const Drivers = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    drivers,
    loads,
    addDriver,
    updateDriver,
    archiveDriver,
  } = useAppStore();

  const activeDrivers = useMemo(() => selectActiveDrivers({ drivers }), [drivers]);
  const driver = id ? activeDrivers.find(d => d.id === id) : null;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [deletingDriver, setDeletingDriver] = useState(null);
  const [viewingDriver, setViewingDriver] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useState('list');

  // Filtered drivers
  const filteredDrivers = useMemo(() => {
    return activeDrivers.filter(driver => {
      const name = driver.name || '';
      const licenseNumber = driver.licenseNumber || '';
      const matchesSearch = search === '' ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        licenseNumber.toLowerCase().includes(search.toLowerCase()) ||
        (driver.phone || '').includes(search);
      const matchesStatus = statusFilter === 'all' || driver.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [activeDrivers, search, statusFilter]);

  // Expiry stats — count expiring/expired across active drivers
  const expiringItems = useMemo(() => getExpiringDriverItems(activeDrivers), [activeDrivers]);
  const expiredCount = expiringItems.filter(i => i.status === 'expired').length;
  const expiringCount = expiringItems.filter(i => i.status === 'expiring').length;

  const handleSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert date fields to ISO strings if they exist
    ['licenseExpiry', 'medicalExpiry', 'abstractExpiry', 'hireDate'].forEach(field => {
      if (data[field]) {
        data[field] = new Date(data[field]).toISOString().split('T')[0];
      }
    });

    // Validate
    const errors = validateDriver(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingDriver) {
        updateDriver(editingDriver.id, data);
        toast.success('Updated', 'Driver updated successfully');
      } else {
        addDriver(data);
        toast.success('Created', 'Driver created successfully');
      }
      setShowCreateModal(false);
      setEditingDriver(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleDelete = () => {
    if (!deletingDriver) return;
    try {
      archiveDriver(deletingDriver.id);
      toast.success('Archived', 'Driver archived');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingDriver(null);
  };

  const openEditModal = (driver) => {
    setEditingDriver(driver);
    setShowCreateModal(true);
  };

  const openViewModal = (driver) => {
    setViewingDriver(driver);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingDriver(null);
    setFormErrors({});
  };

  if (id && driver) {
    // Driver detail view
    const assignedLoads = loads.filter(l => l.driverId === driver.id && !l.archived);
    const activeAssignedLoads = assignedLoads.filter(l => l.status !== 'Completed');
    const completedLoads = assignedLoads.filter(l => l.status === 'Completed');

    const driverExpiryItems = getExpiringDriverItems([driver]);

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link to="/drivers" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Drivers</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{driver.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{driver.licenseClass} • {driver.licenseNumber}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditModal(driver)}>Edit</Button>
            <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingDriver(driver)} className="text-red-600 hover:bg-red-50">Archive</Button>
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
                    <Badge variant={driverStatusColors[driver.status] || 'default'}>{driver.status}</Badge>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">IdCard Class</p>
                    <p className="font-medium">{driver.licenseClass}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">IdCard #</p>
                    <p className="font-medium">{driver.licenseNumber}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Phone</p>
                    <p className="font-medium"><a href={`tel:${driver.phone}`} className="hover:underline">{driver.phone}</a></p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Email</p>
                    <p className="font-medium"><a href={`mailto:${driver.email}`} className="hover:underline">{driver.email || '—'}</a></p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Hire Date</p>
                    <p className="font-medium">{driver.hireDate ? formatDate(driver.hireDate) : '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Address</p>
                    <p className="font-medium">{driver.address || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Emergency Contact</p>
                    <p className="font-medium">{driver.emergencyContact || '—'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Expiry Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {expiryFields.map(field => {
                    const expiryItem = driverExpiryItems.find(i => i.field === field.label);
                    const status = expiryItem?.status || 'valid';
                    const expiryDate = driver[field.key];
                    const daysLeft = expiryDate ? Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
                    const variant = status === 'expired' ? 'danger' : status === 'expiring' ? 'warning' : 'success';

                    return (
                      <div key={field.key} className={`p-4 rounded-lg border ${
                        status === 'expired' ? 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-900/30' :
                        status === 'expiring' ? 'border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-900/30' :
                        'border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-900/30'
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                          <field.icon className={`w-5 h-5 ${variant === 'danger' ? 'text-red-600' : variant === 'warning' ? 'text-amber-600' : 'text-emerald-600'}`} />
                          <span className="font-medium text-slate-900 dark:text-white">{field.label}</span>
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                          {expiryDate ? formatDate(expiryDate) : 'Not Set'}
                        </p>
                        {daysLeft !== null && (
                          <Badge variant={variant} size="sm">
                            {status === 'expired' ? 'Expired' : status === 'expiring' ? `${daysLeft} days` : 'Valid'}
                          </Badge>
                        )}
                        {!expiryDate && (
                          <Badge variant="gray" size="sm">Not Set</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Load History</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {assignedLoads.length === 0 ? (
                  <div className="p-8 text-center">
                    <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-slate-500 dark:text-slate-400">No loads assigned yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-700">
                    {assignedLoads
                      .sort((a, b) => new Date(b.pickupDateTime) - new Date(a.pickupDateTime))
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
                                {load.loadNo} - {load.clientName}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                {formatDate(load.pickupDateTime)} · {load.material}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-right">
                            <Badge variant={loadStatusColors[load.status] || 'default'} size="sm">
                              {load.status}
                            </Badge>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {formatCurrency(load.amount)}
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
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <StatCard
                  title="Active Loads"
                  value={activeAssignedLoads.length}
                  icon={Package}
                  iconColor="blue"
                />
                <StatCard
                  title="Completed Loads"
                  value={completedLoads.length}
                  icon={CheckCircle}
                  iconColor="emerald"
                />
                <StatCard
                  title="Total Revenue"
                  value={formatCurrency(completedLoads.reduce((sum, l) => sum + (l.amount || 0), 0))}
                  icon={DollarSign}
                  iconColor="amber"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Expiry Alerts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {driverExpiryItems.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400 text-sm">All documents up to date</p>
                ) : (
                  driverExpiryItems.map(item => (
                    <div key={`${driver.id}-${item.field}`} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          item.status === 'expired' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'
                        }`}>
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-sm text-slate-900 dark:text-white">{item.field}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.expiryDate ? formatDate(item.expiryDate) : 'Not set'}
                          </p>
                        </div>
                      </div>
                      <Badge variant={item.status === 'expired' ? 'danger' : 'warning'} size="sm">
                        {item.status === 'expired' ? 'Expired' : 'Expiring'}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" leftIcon={<Phone className="w-4 h-4" />} className="w-full justify-start" onClick={() => window.open(`tel:${driver.phone}`)}>
                  Call Driver
                </Button>
                <Button variant="outline" leftIcon={<Mail className="w-4 h-4" />} className="w-full justify-start" onClick={() => driver.email && window.open(`mailto:${driver.email}`)}>
                  Email Driver
                </Button>
                <Button variant="outline" leftIcon={<IdCard className="w-4 h-4" />} className="w-full justify-start" onClick={() => openEditModal(driver)}>
                  Update Documents
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Modals */}
        <ConfirmDialog
          isOpen={!!deletingDriver}
          onClose={() => setDeletingDriver(null)}
          onConfirm={handleDelete}
          title="Archive Driver"
          message="Are you sure you want to archive this driver? This will hide them from the active list but preserve all history."
          confirmText="Archive"
          variant="danger"
        />
      </div>
    );
  }

  // Main drivers list view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Drivers</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage drivers, licenses, and expiries</p>
        </div>
        <Button onClick={() => { setEditingDriver(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Add Driver
        </Button>
      </div>

      {/* Expiry Summary Cards */}
      {(expiredCount > 0 || expiringCount > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          {expiredCount > 0 && (
            <Card className="border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="font-medium text-red-700 dark:text-red-300">{expiredCount} Expired</p>
                  <p className="text-sm text-red-600 dark:text-red-400">Driver documents have expired</p>
                </div>
                <Link to="/drivers?filter=expired" className="ml-auto text-sm font-medium text-red-700 dark:text-red-300 hover:underline">View</Link>
              </CardContent>
            </Card>
          )}
          {expiringCount > 0 && (
            <Card className="border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-900/20">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-medium text-amber-700 dark:text-amber-300">{expiringCount} Expiring Soon</p>
                  <p className="text-sm text-amber-600 dark:text-amber-400">Driver documents expiring within 30 days</p>
                </div>
                <Link to="/drivers?filter=expiring" className="ml-auto text-sm font-medium text-amber-700 dark:text-amber-300 hover:underline">View</Link>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
        <TabList>
          <TabTrigger value="list">
            <Users className="w-4 h-4 mr-2" />
            List View
          </TabTrigger>
          <TabTrigger value="expiry">
            <IdCard className="w-4 h-4 mr-2" />
            Expiry Tracker
          </TabTrigger>
        </TabList>
      </Tabs>

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search name, license #, phone..."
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
                { value: 'Available', label: 'Available' },
                { value: 'On Load', label: 'On Load' },
                { value: 'Off Duty', label: 'Off Duty' },
                { value: 'Unavailable', label: 'Unavailable' },
              ]}
              className="w-full sm:w-48"
            />
          </div>
        </CardContent>
      </Card>

      {/* List View */}
      {activeTab === 'list' && (
        <Card>
          <CardContent className="p-0">
            {filteredDrivers.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No drivers found"
                description={search || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Add your first driver to get started'}
                action={<Button onClick={() => { setEditingDriver(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Add Driver</Button>}
                className="py-12"
              />
            ) : (
              <div className="overflow-x-auto">
                <Table
                  columns={[
                    { key: 'name', label: 'Name', sortable: true },
                    { key: 'licenseClass', label: 'Class', sortable: true },
                    { key: 'licenseNumber', label: 'IdCard #', sortable: true },
                    { key: 'licenseExpiry', label: 'IdCard Expires', sortable: true },
                    { key: 'medicalExpiry', label: 'Medical Expires', sortable: true },
                    { key: 'abstractExpiry', label: 'Abstract Expires', sortable: true },
                    { key: 'status', label: 'Status', sortable: true },
                    { key: 'phone', label: 'Phone', sortable: false },
                    { key: 'actions', label: 'Actions', sortable: false },
                  ]}
                  data={filteredDrivers}
                  renderCell={(driver, column) => {
                    switch (column.key) {
                      case 'licenseExpiry':
                      case 'medicalExpiry':
                      case 'abstractExpiry': {
                        const value = driver[column.key];
                        if (!value) return <span className="text-slate-400 dark:text-slate-500">Not set</span>;
                        const status = getExpiryStatus(value);
                        return (
                          <span className={`font-medium ${status === 'expired' ? 'text-red-600' : status === 'expiring' ? 'text-amber-600' : ''}`}>
                            {formatDate(value)}
                            <Badge variant={status === 'expired' ? 'danger' : status === 'expiring' ? 'warning' : 'success'} className="ml-1" size="xs">
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </Badge>
                          </span>
                        );
                      }
                      case 'status':
                        return <Badge variant={driverStatusColors[driver.status] || 'default'}>{driver.status}</Badge>;
                      case 'actions':
                        return (
                          <DropdownMenu>
                            <DropdownTrigger asChild>
                              <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                                <MoreVertical className="w-4 h-4 text-slate-500" />
                              </button>
                            </DropdownTrigger>
                            <DropdownContent align="end">
                              <DropdownItem asChild onClick={() => openViewModal(driver)}>
                                <Eye className="w-4 h-4 mr-2" /> View
                              </DropdownItem>
                              <DropdownItem asChild onClick={() => openEditModal(driver)}>
                                <Edit className="w-4 h-4 mr-2" /> Edit
                              </DropdownItem>
                              <DropdownItem asChild onClick={() => setDeletingDriver(driver)} className="text-red-600 dark:text-red-400">
                                <Trash2 className="w-4 h-4 mr-2" /> Archive
                              </DropdownItem>
                            </DropdownContent>
                          </DropdownMenu>
                        );
                      default:
                        return driver[column.key] || '—';
                    }
                  }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Expiry Tracker View */}
      {activeTab === 'expiry' && (
        <Card>
          <CardHeader>
            <CardTitle>Driver Expiry Tracker</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {expiringItems.length === 0 ? (
              <div className="p-12 text-center">
                <Shield className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
                <p className="text-slate-500 dark:text-slate-400">All driver documents are current</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {expiringItems.map(item => (
                  <div key={`${item.id}-${item.field}`} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          item.status === 'expired' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'
                        }`}>
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{item.name}</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {item.field} • {item.licenseClass} • {formatDate(item.expiryDate)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={item.status === 'expired' ? 'danger' : 'warning'} size="sm">
                          {item.status === 'expired' ? 'Expired' : `Expires in ${item.daysLeft} days`}
                        </Badge>
                        <Button variant="ghost" size="sm" onClick={() => openViewModal({ id: item.id })}>View</Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingDriver ? 'Edit Driver' : 'Add Driver'}
        size="lg"
      >
        <form onSubmit={(e) => handleSubmit(e, !!editingDriver)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <Input
                  name="name"
                  defaultValue={editingDriver?.name || ''}
                  placeholder="John Smith"
                  error={formErrors.name}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">IdCard Class *</label>
                <Select
                  name="licenseClass"
                  defaultValue={editingDriver?.licenseClass || 'AZ'}
                  options={licenseClasses.map(c => ({ value: c, label: c }))}
                  error={formErrors.licenseClass}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">IdCard Number *</label>
                <Input
                  name="licenseNumber"
                  defaultValue={editingDriver?.licenseNumber || ''}
                  placeholder="A1234-56789-12345"
                  error={formErrors.licenseNumber}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone *</label>
                <Input
                  name="phone"
                  type="tel"
                  defaultValue={editingDriver?.phone || ''}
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
                  defaultValue={editingDriver?.email || ''}
                  placeholder="john@company.com"
                  error={formErrors.email}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
                <Select
                  name="status"
                  defaultValue={editingDriver?.status || 'Available'}
                  options={driverStatuses.map(s => ({ value: s, label: s }))}
                  error={formErrors.status}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Hire Date</label>
                <Input
                  name="hireDate"
                  type="date"
                  defaultValue={editingDriver?.hireDate ? new Date(editingDriver.hireDate).toISOString().split('T')[0] : ''}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
                <Input
                  name="address"
                  defaultValue={editingDriver?.address || ''}
                  placeholder="123 Main St, Toronto, ON M5V 2A1"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Emergency Contact</label>
                <Input
                  name="emergencyContact"
                  defaultValue={editingDriver?.emergencyContact || ''}
                  placeholder="Jane Smith - (416) 555-0124"
                />
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-4">Document Expiries</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {expiryFields.map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-2">
                      <field.icon className="w-4 h-4 text-slate-400" />
                      {field.label} Expiry
                    </label>
                    <Input
                      name={field.key}
                      type="date"
                      defaultValue={editingDriver?.[field.key] ? new Date(editingDriver[field.key]).toISOString().split('T')[0] : ''}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingDriver?.notes || ''}
                placeholder="Additional notes..."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
              {editingDriver ? 'Save Changes' : 'Add Driver'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewingDriver}
        onClose={() => setViewingDriver(null)}
        title="Driver Details"
        size="md"
      >
        {viewingDriver && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Name</p>
                <p className="font-medium">{viewingDriver.name}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={driverStatusColors[viewingDriver.status] || 'default'}>{viewingDriver.status}</Badge>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">IdCard Class</p>
                <p className="font-medium">{viewingDriver.licenseClass}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">IdCard #</p>
                <p className="font-medium">{viewingDriver.licenseNumber}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Phone</p>
                <p className="font-medium">{viewingDriver.phone}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-medium">{viewingDriver.email || '—'}</p>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <h4 className="font-medium mb-3">Document Expiries</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                {expiryFields.map(field => {
                  const value = viewingDriver[field.key];
                  const status = value ? getExpiryStatus(value) : null;
                  return (
                    <div key={field.key} className={`p-3 rounded-lg ${status === 'expired' ? 'bg-red-50 dark:bg-red-900/20' : status === 'expiring' ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-emerald-50 dark:bg-emerald-900/20'}`}>
                      <p className="text-slate-500 dark:text-slate-400 text-xs mb-1">{field.label}</p>
                      <p className="font-medium">{value ? formatDate(value) : 'Not set'}</p>
                      {status && <Badge variant={status === 'expired' ? 'danger' : status === 'expiring' ? 'warning' : 'success'} className="mt-1" size="xs">{status}</Badge>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingDriver}
        onClose={() => setDeletingDriver(null)}
        onConfirm={handleDelete}
        title="Archive Driver"
        message="Are you sure you want to archive this driver? This will hide them from the active list but preserve all history."
        confirmText="Archive"
        variant="danger"
      />
    </div>
  );
};

export default Drivers;