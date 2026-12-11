import { useState, useMemo, useCallback, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Truck,
  TruckIcon as TrailerIcon,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../store';
import { getExpiryStatus } from '../services/expiry.js';
import { formatCurrency, formatDate, formatWeight } from '../lib/format.js';
import { validateTruck, validateTrailer } from '../lib/validators.js';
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
  SkeletonTable,
  ConfirmDialog,
  DropdownMenu,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const Fleet = () => {
  const {
    trucks,
    trailers,
    addTruck,
    updateTruck,
    deleteTruck,
    addTrailer,
    updateTrailer,
    deleteTrailer,
  } = useAppStore();

  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('new') === 'true';

  const [activeTab, setActiveTab] = useState('trucks');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'unitNo', direction: 'asc' });
  const [showCreateModal, setShowCreateModal] = useState(isNew);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Handle new query parameter
  useEffect(() => {
    if (isNew && !showCreateModal) {
      setShowCreateModal(true);
    }
  }, [isNew, showCreateModal]);

  const currentItems = activeTab === 'trucks' ? trucks : trailers;
  const archivedItems = activeTab === 'trucks' ? trucks.filter(t => t.archived) : trailers.filter(t => t.archived);
  const activeItems = currentItems.filter(t => !t.archived);

  // Filter and sort
  const filteredItems = useMemo(() => {
    let result = activeItems.filter(item => {
      const matchesSearch = search === '' ||
        item.unitNo.toLowerCase().includes(search.toLowerCase()) ||
        item.vin.toLowerCase().includes(search.toLowerCase()) ||
        item.make.toLowerCase().includes(search.toLowerCase()) ||
        item.model.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [activeItems, search, statusFilter, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert numeric fields
    if (data.capacity) data.capacity = parseFloat(data.capacity);
    if (data.gvwr) data.gvwr = parseFloat(data.gvwr);
    if (data.mileage) data.mileage = parseInt(data.mileage);
    if (data.year) data.year = parseInt(data.year);

    // Validate
    const validator = activeTab === 'trucks' ? validateTruck : validateTrailer;
    const errors = validator(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingItem) {
        if (activeTab === 'trucks') {
          updateTruck(editingItem.id, data);
        } else {
          updateTrailer(editingItem.id, data);
        }
        toast.success('Updated', `${activeTab === 'trucks' ? 'Truck' : 'Trailer'} updated successfully`);
      } else {
        if (activeTab === 'trucks') {
          addTruck(data);
        } else {
          addTrailer(data);
        }
        toast.success('Created', `${activeTab === 'trucks' ? 'Truck' : 'Trailer'} created successfully`);
      }
      setShowCreateModal(false);
      setEditingItem(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleDelete = () => {
    if (!deletingItem) return;
    try {
      if (activeTab === 'trucks') {
        deleteTruck(deletingItem.id);
      } else {
        deleteTrailer(deletingItem.id);
      }
      toast.success('Deleted', `${activeTab === 'trucks' ? 'Truck' : 'Trailer'} archived`);
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingItem(null);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setShowCreateModal(true);
  };

  const openViewModal = (item) => {
    setViewingItem(item);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingItem(null);
    setFormErrors({});
  };

  const statusBadges = {
    Available: 'success',
    'On Job': 'warning',
    Maintenance: 'info',
    Retired: 'gray',
  };

  const getExpiryBadges = (item) => {
    const badges = [];
    const fields = activeTab === 'trucks'
      ? ['registrationExpiry', 'inspectionExpiry', 'insuranceExpiry', 'cvorExpiry']
      : ['registrationExpiry', 'inspectionExpiry', 'insuranceExpiry'];
    fields.forEach(field => {
      if (item[field]) {
        const status = getExpiryStatus(item[field]);
        if (status !== 'valid') {
          badges.push({ field, status, label: field.replace('Expiry', '').replace(/([A-Z])/g, ' $1').trim() });
        }
      }
    });
    return badges;
  };

  const truckColumns = [
    { key: 'unitNo', label: 'Unit #', sortable: true },
    { key: 'make', label: 'Make', sortable: true },
    { key: 'model', label: 'Model', sortable: true },
    { key: 'year', label: 'Year', sortable: true },
    { key: 'plate', label: 'Plate', sortable: true },
    { key: 'vin', label: 'VIN', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'capacity', label: 'Capacity (tons)', sortable: true },
    { key: 'actions', label: 'Actions', sortable: false },
  ];

  const trailerColumns = [
    { key: 'unitNo', label: 'Unit #', sortable: true },
    { key: 'type', label: 'Type', sortable: true },
    { key: 'make', label: 'Make', sortable: true },
    { key: 'model', label: 'Model', sortable: true },
    { key: 'year', label: 'Year', sortable: true },
    { key: 'plate', label: 'Plate', sortable: true },
    { key: 'vin', label: 'VIN', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'capacity', label: 'Capacity (tons)', sortable: true },
    { key: 'actions', label: 'Actions', sortable: false },
  ];

  const columns = activeTab === 'trucks' ? truckColumns : trailerColumns;

  const renderCell = (item, column) => {
    switch (column.key) {
      case 'status':
        return (
          <Badge variant={statusBadges[item.status] || 'default'}>
            {item.status}
          </Badge>
        );
      case 'capacity':
        return formatWeight(item.capacity, 'tons');
      case 'vin':
        return <span className="font-mono text-sm">{item.vin.slice(-8)}</span>;
      case 'actions':
        return (
          <DropdownMenu>
            <DropdownTrigger asChild>
              <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                <MoreVertical className="w-4 h-4 text-slate-500" />
              </button>
            </DropdownTrigger>
            <DropdownContent align="end">
              <DropdownItem asChild onClick={() => openViewModal(item)}>
                <Eye className="w-4 h-4 mr-2" />
                View
              </DropdownItem>
              <DropdownItem asChild onClick={() => openEditModal(item)}>
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </DropdownItem>
              <DropdownItem asChild onClick={() => setDeletingItem(item)} className="text-red-600 dark:text-red-400">
                <Trash2 className="w-4 h-4 mr-2" />
                Archive
              </DropdownItem>
            </DropdownContent>
          </DropdownMenu>
        );
      default:
        return item[column.key] || '—';
    }
  };

  const getDefaultFormValues = (isTruck) => ({
    unitNo: '',
    vin: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    plate: '',
    status: 'Available',
    capacity: isTruck ? 25 : 30,
    gvwr: isTruck ? 80000 : 65000,
    mileage: 0,
    registrationExpiry: '',
    inspectionExpiry: '',
    insuranceExpiry: '',
    cvorExpiry: isTruck ? '' : undefined,
    notes: '',
  });

  const formFields = activeTab === 'trucks' ? (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit # *</label>
          <Input
            name="unitNo"
            value={editingItem?.unitNo || ''}
            onChange={e => {}}
            defaultValue={editingItem?.unitNo || ''}
            placeholder="TRK-001"
            error={formErrors.unitNo}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">VIN *</label>
          <Input
            name="vin"
            defaultValue={editingItem?.vin || ''}
            placeholder="1HGBH41JXMN109186"
            error={formErrors.vin}
            required
            maxLength={17}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Make *</label>
          <Input
            name="make"
            defaultValue={editingItem?.make || ''}
            placeholder="Peterbilt"
            error={formErrors.make}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Model *</label>
          <Input
            name="model"
            defaultValue={editingItem?.model || ''}
            placeholder="579"
            error={formErrors.model}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Year *</label>
          <Input
            name="year"
            type="number"
            defaultValue={editingItem?.year || new Date().getFullYear()}
            min={1990}
            max={new Date().getFullYear() + 1}
            error={formErrors.year}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Plate *</label>
          <Input
            name="plate"
            defaultValue={editingItem?.plate || ''}
            placeholder="ABC-1234"
            error={formErrors.plate}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
          <Select
            name="status"
            defaultValue={editingItem?.status || 'Available'}
            options={[
              { value: 'Available', label: 'Available' },
              { value: 'On Job', label: 'On Job' },
              { value: 'Maintenance', label: 'Maintenance' },
              { value: 'Retired', label: 'Retired' },
            ]}
            error={formErrors.status}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Capacity (tons) *</label>
          <Input
            name="capacity"
            type="number"
            step="0.5"
            min="1"
            max="100"
            defaultValue={editingItem?.capacity || 25}
            error={formErrors.capacity}
            required
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">GVWR (lbs)</label>
          <Input
            name="gvwr"
            type="number"
            step="100"
            defaultValue={editingItem?.gvwr || 80000}
            placeholder="80000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mileage</label>
          <Input
            name="mileage"
            type="number"
            defaultValue={editingItem?.mileage || 0}
            placeholder="0"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Registration Expiry</label>
          <Input
            name="registrationExpiry"
            type="date"
            defaultValue={editingItem?.registrationExpiry ? editingItem.registrationExpiry.split('T')[0] : ''}
            error={formErrors.registrationExpiry}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Inspection Expiry</label>
          <Input
            name="inspectionExpiry"
            type="date"
            defaultValue={editingItem?.inspectionExpiry ? editingItem.inspectionExpiry.split('T')[0] : ''}
            error={formErrors.inspectionExpiry}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Insurance Expiry</label>
          <Input
            name="insuranceExpiry"
            type="date"
            defaultValue={editingItem?.insuranceExpiry ? editingItem.insuranceExpiry.split('T')[0] : ''}
            error={formErrors.insuranceExpiry}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CVOR Expiry</label>
          <Input
            name="cvorExpiry"
            type="date"
            defaultValue={editingItem?.cvorExpiry ? editingItem.cvorExpiry.split('T')[0] : ''}
            error={formErrors.cvorExpiry}
          />
        </div>
      </div>
      <div className="mt-4">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
        <Input
          name="notes"
          defaultValue={editingItem?.notes || ''}
          placeholder="Additional notes..."
          className="min-h-[80px]"
        />
      </div>
    </>
  ) : (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit # *</label>
          <Input
            name="unitNo"
            defaultValue={editingItem?.unitNo || ''}
            placeholder="TRL-001"
            error={formErrors.unitNo}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Type *</label>
          <Select
            name="type"
            defaultValue={editingItem?.type || 'End Dump'}
            options={[
              { value: 'End Dump', label: 'End Dump' },
              { value: 'Side Dump', label: 'Side Dump' },
              { value: 'Bottom Dump', label: 'Bottom Dump' },
              { value: 'Live Floor', label: 'Live Floor' },
              { value: 'Flatbed', label: 'Flatbed' },
              { value: 'Other', label: 'Other' },
            ]}
            error={formErrors.type}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Make *</label>
          <Input
            name="make"
            defaultValue={editingItem?.make || ''}
            placeholder="Manac"
            error={formErrors.make}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Model *</label>
          <Input
            name="model"
            defaultValue={editingItem?.model || ''}
            placeholder="D-Series"
            error={formErrors.model}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Year *</label>
          <Input
            name="year"
            type="number"
            defaultValue={editingItem?.year || new Date().getFullYear()}
            min={1990}
            max={new Date().getFullYear() + 1}
            error={formErrors.year}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Plate *</label>
          <Input
            name="plate"
            defaultValue={editingItem?.plate || ''}
            placeholder="XYZ-7890"
            error={formErrors.plate}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">VIN *</label>
          <Input
            name="vin"
            defaultValue={editingItem?.vin || ''}
            placeholder="5MC435421M1234567"
            error={formErrors.vin}
            required
            maxLength={17}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status *</label>
          <Select
            name="status"
            defaultValue={editingItem?.status || 'Available'}
            options={[
              { value: 'Available', label: 'Available' },
              { value: 'On Job', label: 'On Job' },
              { value: 'Maintenance', label: 'Maintenance' },
              { value: 'Retired', label: 'Retired' },
            ]}
            error={formErrors.status}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Capacity (tons) *</label>
          <Input
            name="capacity"
            type="number"
            step="0.5"
            min="1"
            max="100"
            defaultValue={editingItem?.capacity || 30}
            error={formErrors.capacity}
            required
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">GVWR (lbs)</label>
          <Input
            name="gvwr"
            type="number"
            step="100"
            defaultValue={editingItem?.gvwr || 65000}
            placeholder="65000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mileage</label>
          <Input
            name="mileage"
            type="number"
            defaultValue={editingItem?.mileage || 0}
            placeholder="0"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Registration Expiry</label>
          <Input
            name="registrationExpiry"
            type="date"
            defaultValue={editingItem?.registrationExpiry ? editingItem.registrationExpiry.split('T')[0] : ''}
            error={formErrors.registrationExpiry}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Inspection Expiry</label>
          <Input
            name="inspectionExpiry"
            type="date"
            defaultValue={editingItem?.inspectionExpiry ? editingItem.inspectionExpiry.split('T')[0] : ''}
            error={formErrors.inspectionExpiry}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Insurance Expiry</label>
          <Input
            name="insuranceExpiry"
            type="date"
            defaultValue={editingItem?.insuranceExpiry ? editingItem.insuranceExpiry.split('T')[0] : ''}
            error={formErrors.insuranceExpiry}
          />
        </div>
      </div>
      <div className="mt-4">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
        <Input
          name="notes"
          defaultValue={editingItem?.notes || ''}
          placeholder="Additional notes..."
          className="min-h-[80px]"
        />
      </div>
    </>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {activeTab === 'trucks' ? 'Fleet - Trucks' : 'Fleet - Trailers'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your {activeTab === 'trucks' ? 'trucks' : 'trailers'} - view, add, edit, and track expiries
          </p>
        </div>
        <Button
          onClick={() => { setEditingItem(null); setShowCreateModal(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add {activeTab === 'trucks' ? 'Truck' : 'Trailer'}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          {
            value: 'trucks',
            label: (
              <>
                <Truck className="w-4 h-4 mr-2" />
                Trucks <Badge variant="outline" className="ml-2">{trucks.filter(t => !t.archived).length}</Badge>
              </>
            ),
          },
          {
            value: 'trailers',
            label: (
              <>
                <TrailerIcon className="w-4 h-4 mr-2" />
                Trailers <Badge variant="outline" className="ml-2">{trailers.filter(t => !t.archived).length}</Badge>
              </>
            ),
          },
        ]}
        defaultTab={activeTab}
        onChange={setActiveTab}
        className="mb-4"
      />

      {/* Toolbar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search unit #, VIN, make, model..."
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
                { value: 'On Job', label: 'On Job' },
                { value: 'Maintenance', label: 'Maintenance' },
                { value: 'Retired', label: 'Retired' },
              ]}
              className="w-full sm:w-48"
            />
            {archivedItems.length > 0 && (
              <Button variant="outline" leftIcon={<XCircle className="w-4 h-4" />} onClick={() => toast.info('Archived', `${archivedItems.length} archived ${activeTab} (not shown)`)}>
                Show Archived ({archivedItems.length})
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={activeTab === 'trucks' ? Truck : TrailerIcon}
              title={`No ${activeTab} found`}
              description={search || statusFilter !== 'all'
                ? 'Try adjusting your search or filter'
                : `Get started by adding your first ${activeTab === 'trucks' ? 'truck' : 'trailer'}`}
              action={
                <Button onClick={() => { setEditingItem(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
                  Add {activeTab === 'trucks' ? 'Truck' : 'Trailer'}
                </Button>
              }
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table
                columns={columns}
                data={filteredItems}
                renderCell={renderCell}
                sortConfig={sortConfig}
                onSort={handleSort}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingItem ? `Edit ${activeTab === 'trucks' ? 'Truck' : 'Trailer'}` : `Add ${activeTab === 'trucks' ? 'Truck' : 'Trailer'}`}
        size="lg"
      >
        <form onSubmit={(e) => handleSubmit(e, !!editingItem)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[70vh]">
            {formFields}
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<Loader2 className="w-4 h-4" />}>
              {editingItem ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewingItem}
        onClose={() => setViewingItem(null)}
        title={`${activeTab === 'trucks' ? 'Truck' : 'Trailer'} Details`}
        size="md"
      >
        {viewingItem && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Unit #</p>
                <p className="font-medium">{viewingItem.unitNo}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={statusBadges[viewingItem.status] || 'default'}>{viewingItem.status}</Badge>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Make</p>
                <p className="font-medium">{viewingItem.make}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Model</p>
                <p className="font-medium">{viewingItem.model}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Year</p>
                <p className="font-medium">{viewingItem.year}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Plate</p>
                <p className="font-medium">{viewingItem.plate}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">VIN</p>
                <p className="font-mono text-sm">{viewingItem.vin}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Capacity</p>
                <p className="font-medium">{formatWeight(viewingItem.capacity, 'tons')}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">GVWR</p>
                <p className="font-medium">{formatWeight(viewingItem.gvwr, 'lbs')}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Mileage</p>
                <p className="font-medium">{viewingItem.mileage?.toLocaleString() || '0'} mi</p>
              </div>
              {viewingItem.type && (
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Type</p>
                  <p className="font-medium">{viewingItem.type}</p>
                </div>
              )}
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Expiry Status</h4>
              {(() => {
                const badges = getExpiryBadges(viewingItem);
                if (badges.length === 0) {
                  return <p className="text-slate-500 dark:text-slate-400 text-sm">All expiries current ✓</p>;
                }
                return (
                  <div className="flex flex-wrap gap-2">
                    {badges.map(b => (
                      <Badge key={b.field} variant={b.status === 'expired' ? 'danger' : 'warning'}>
                        {b.label}: {b.status === 'expired' ? 'Expired' : 'Expiring Soon'}
                      </Badge>
                    ))}
                  </div>
                );
              })()}
            </div>
            {viewingItem.notes && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Notes</p>
                <p className="text-slate-900 dark:text-slate-100">{viewingItem.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDelete}
        title={`Archive ${activeTab === 'trucks' ? 'Truck' : 'Trailer'}`}
        message={`Are you sure you want to archive ${deletingItem?.unitNo}? This will hide it from the active list but preserve all history.`}
        confirmText="Archive"
        variant="danger"
      />
    </div>
  );
};

export default Fleet;