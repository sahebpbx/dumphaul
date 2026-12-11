import { useState, useMemo, useCallback } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  Filter,
  Loader2,
  Truck,
  User,
  MapPin,
  Calendar,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  GripVertical,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { useAppStore } from '../store';
import { selectActiveLoads, selectLoadById } from '../store';
import { getAvailableResources, checkLoadConflicts } from '../services/availability.js';
import { canTransitionLoad, transitionLoad } from '../services/status.js';
import { formatCurrency, formatDate, formatDateTime, formatWeight } from '../lib/format.js';
import { validateLoad } from '../lib/validators.js';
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
} from '../components/ui';
import { toast } from '../components/ui/Toast';

const loadStatuses = ['Assigned', 'In Progress', 'Completed'];
const loadStatusColors = {
  Assigned: 'info',
  'In Progress': 'warning',
  Completed: 'success',
  Cancelled: 'danger',
};

const SortableLoadCard = ({ load, trucks, trailers, drivers, onClick }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: load.id });

  const truck = trucks.find(t => t.id === load.truckId);
  const trailer = trailers.find(t => t.id === load.trailerId);
  const driver = drivers.find(d => d.id === load.driverId);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-4 cursor-pointer hover:border-brand-amber/50 transition-colors relative ${isDragging ? 'shadow-lg ring-2 ring-brand-amber' : ''}`}
      onClick={() => onClick(load)}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold text-slate-900 dark:text-white truncate">{load.loadNo}</span>
            <Badge variant={loadStatusColors[load.status] || 'default'} size="sm">{load.status}</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 truncate mb-1">{load.clientName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-500 mb-2">{load.material} • {formatWeight(load.quantity, load.unit)}</p>
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-500">
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(load.pickupDateTime)}</span>
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {load.pickupLocation} → {load.deliveryLocation}</span>
          </div>
        </div>
        <button
          {...attributes}
          {...listeners}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 flex-shrink-0"
          aria-label="Drag handle"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-500">
          {truck && <span className="flex items-center gap-1"><Truck className="w-3 h-3" />{truck.unitNo}</span>}
          {trailer && <span className="flex items-center gap-1"><Package className="w-3 h-3" />{trailer.unitNo}</span>}
          {driver && <span className="flex items-center gap-1"><User className="w-3 h-3" />{driver.name}</span>}
        </div>
        <span className="font-medium text-slate-900 dark:text-white">{formatCurrency(load.amount)}</span>
      </div>
    </div>
  );
};

const KanbanColumn = ({ status, loads, trucks, trailers, drivers, onLoadClick }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    isOver,
  } = useDroppable({ id: status });

  return (
    <div className="flex flex-col min-h-[500px]">
      <div className="flex items-center justify-between mb-4 px-2">
        <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Badge variant={loadStatusColors[status] || 'default'} size="sm">{status}</Badge>
          <span className="text-slate-500 dark:text-slate-400 text-lg font-normal">({loads.length})</span>
        </h3>
      </div>
      <SortableContext
        items={loads.map(l => l.id)}
        strategy={verticalListSortingStrategy}
        collisionDetection={closestCenter}
      >
        <div
          ref={setNodeRef}
          {...attributes}
          {...listeners}
          className={`flex-1 flex flex-col gap-3 min-h-[400px] p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed transition-colors ${
            isOver ? 'border-brand-amber bg-brand-amber/10' : 'border-transparent hover:border-brand-amber/30'
          }`}
          role="list"
          aria-label={`${status} loads`}
        >
          {loads.map((load, index) => (
            <SortableLoadCard
              key={load.id}
              load={load}
              trucks={trucks}
              trailers={trailers}
              drivers={drivers}
              onClick={onLoadClick}
            />
          ))}
          {loads.length === 0 && (
            <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm p-4">
              Drop loads here or create new
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
};

const Dispatch = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    loads,
    trucks,
    trailers,
    drivers,
    clients,
    addLoad,
    updateLoad,
    deleteLoad,
  } = useAppStore();

  const activeLoads = useMemo(() => selectActiveLoads({ loads }), [loads]);
  const load = id ? selectLoadById({ loads }, id) : null;

  // Check for new query parameter to open create modal
  const isNew = searchParams.get('new') === 'true';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(isNew);
  const [editingLoad, setEditingLoad] = useState(null);
  const [deletingLoad, setDeletingLoad] = useState(null);
  const [viewingLoad, setViewingLoad] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [activeTab, setActiveTab] = useState('board');

  // Available resources
  const availableTrucks = trucks.filter(t => !t.archived && t.status === 'Available');
  const availableTrailers = trailers.filter(t => !t.archived && t.status === 'Available');
  const availableDrivers = drivers.filter(d => !d.archived && d.status === 'Available');
  const activeClients = clients.filter(c => !c.archived);

  // Kanban columns
  const columnsData = useMemo(() => {
    const cols = {};
    loadStatuses.forEach(s => cols[s] = activeLoads.filter(l => l.status === s));
    return cols;
  }, [activeLoads]);

  // Filtered loads for list view
  const filteredLoads = useMemo(() => {
    return activeLoads.filter(load => {
      const matchesSearch = search === '' ||
        load.loadNo.toLowerCase().includes(search.toLowerCase()) ||
        load.clientName.toLowerCase().includes(search.toLowerCase()) ||
        load.material.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || load.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [activeLoads, search, statusFilter]);

  // Sensors for dnd-kit (must be called unconditionally)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (e) => {
    // Could add visual feedback
  };

  const handleDragEnd = (e) => {
    const { active, over } = e;
    if (over && active.id !== over.id) {
      // The over.id should be the column status (droppable area)
      const newStatus = over.id;
      const activeLoad = activeLoads.find(l => l.id === active.id);

      if (activeLoad && activeLoad.status !== newStatus) {
        // Check if transition is valid
        if (canTransitionLoad(activeLoad.status, newStatus)) {
          updateLoad(activeLoad.id, { status: newStatus });
          toast.success('Status Updated', `Load moved to ${newStatus}`);
        } else {
          toast.error('Invalid Move', `Cannot move from ${activeLoad.status} to ${newStatus}`);
        }
      }
    }
  };

  const handleSubmit = (e, isEdit = false) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Convert numeric fields
    if (data.quantity) data.quantity = parseFloat(data.quantity);
    if (data.rate) data.rate = parseFloat(data.rate);

    // Validate
    const errors = validateLoad(data);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return false;
    }
    setFormErrors({});

    try {
      if (isEdit && editingLoad) {
        updateLoad(editingLoad.id, data);
        toast.success('Updated', 'Load updated successfully');
      } else {
        addLoad(data);
        toast.success('Created', 'Load created successfully');
      }
      setShowCreateModal(false);
      setEditingLoad(null);
      e.target.reset();
    } catch (err) {
      toast.error('Error', err.message);
    }
    return true;
  };

  const handleDelete = () => {
    if (!deletingLoad) return;
    try {
      deleteLoad(deletingLoad.id);
      toast.success('Deleted', 'Load archived');
    } catch (err) {
      toast.error('Error', err.message);
    }
    setDeletingLoad(null);
  };

  const openEditModal = (load) => {
    setEditingLoad(load);
    setShowCreateModal(true);
  };

  const openViewModal = (load) => {
    setViewingLoad(load);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setEditingLoad(null);
    setFormErrors({});
  };

  if (id && load) {
    // Load detail view
    const truck = trucks.find(t => t.id === load.truckId);
    const trailer = trailers.find(t => t.id === load.trailerId);
    const driver = drivers.find(d => d.id === load.driverId);
    const client = clients.find(c => c.id === load.clientId);

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link to="/dispatch" className="text-sm text-brand-amber hover:underline mb-2 inline-block">← Back to Dispatch</Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{load.loadNo}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{load.clientName} • {load.material}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<Edit className="w-4 h-4" />} onClick={() => openEditModal(load)}>Edit</Button>
            <Button variant="outline" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDeletingLoad(load)} className="text-red-600 hover:bg-red-50">Archive</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Load Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Status</p>
                    <Badge variant={loadStatusColors[load.status] || 'default'}>{load.status}</Badge>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Rate Type</p>
                    <p className="font-medium">{load.rateType}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Quantity</p>
                    <p className="font-medium">{formatWeight(load.quantity, load.unit)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Rate</p>
                    <p className="font-medium">{formatCurrency(load.rate)}/{load.unit === 'tons' ? 'ton' : 'hr'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Amount</p>
                    <p className="font-medium text-lg text-brand-amber">{formatCurrency(load.amount)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Pickup</p>
                    <p className="font-medium">{formatDateTime(load.pickupDateTime)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Pickup Location</p>
                    <p className="font-medium">{load.pickupLocation}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Delivery Location</p>
                    <p className="font-medium">{load.deliveryLocation}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Assigned Resources</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {truck && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Truck</p>
                    <p className="font-medium">{truck.unitNo} - {truck.make} {truck.model}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{truck.plate}</p>
                  </div>
                )}
                {trailer && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Trailer</p>
                    <p className="font-medium">{trailer.unitNo} - {trailer.type}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{trailer.plate}</p>
                  </div>
                )}
                {driver && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Driver</p>
                    <p className="font-medium">{driver.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{driver.licenseClass} • {driver.phone}</p>
                  </div>
                )}
                {!truck && <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800"><p className="text-amber-700 dark:text-amber-400">No truck assigned</p></div>}
                {!trailer && <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800"><p className="text-amber-700 dark:text-amber-400">No trailer assigned</p></div>}
                {!driver && <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800"><p className="text-amber-700 dark:text-amber-400">No driver assigned</p></div>}
              </CardContent>
            </Card>

            {load.notes && (
              <Card>
                <CardHeader>
                  <CardTitle>Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{load.notes}</p>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Status Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {loadStatuses
                    .filter(s => canTransitionLoad(load.status, s))
                    .map(s => (
                      <Button
                        key={s}
                        variant={load.status === s ? 'default' : 'outline'}
                        onClick={() => {
                          updateLoad(load.id, { status: s });
                          toast.success('Status Updated', `Load moved to ${s}`);
                        }}
                      >
                        Move to {s}
                      </Button>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to={`/invoices/new?loadId=${load.id}`}>
                  <Button variant="outline" leftIcon={<FileText className="w-4 h-4" />} className="w-full justify-start">
                    Create Invoice
                  </Button>
                </Link>
                <Button variant="outline" leftIcon={<Loader2 className="w-4 h-4" />} className="w-full justify-start" onClick={() => navigate(`/dispatch/${load.id}/slip`)}>
                  Upload Slip
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Load Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Created</span>
                  <span className="font-medium">{formatDateTime(load.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Updated</span>
                  <span className="font-medium">{formatDateTime(load.updatedAt)}</span>
                </div>
                {load.completedAt && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Completed</span>
                    <span className="font-medium">{formatDateTime(load.completedAt)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Modals */}
        <Modal isOpen={!!viewingLoad} onClose={() => setViewingLoad(null)} title="Load Details" size="md">
          {viewingLoad && <div className="p-6">View modal content here</div>}
        </Modal>

        <ConfirmDialog
          isOpen={!!deletingLoad}
          onClose={() => setDeletingLoad(null)}
          onConfirm={handleDelete}
          title="Archive Load"
          message="Are you sure you want to archive this load?"
          confirmText="Archive"
          variant="danger"
        />
      </div>
    );
  }

  // Main dispatch board/list view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dispatch</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage loads - drag and drop to update status</p>
        </div>
        <Button onClick={() => { setEditingLoad(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>
          Create Load
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
        <TabList>
          <TabTrigger value="board">
            <Package className="w-4 h-4 mr-2" />
            Kanban Board
          </TabTrigger>
          <TabTrigger value="list">
            <Package className="w-4 h-4 mr-2" />
            List View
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
                placeholder="Search load #, client, material..."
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
                { value: 'Assigned', label: 'Assigned' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Completed', label: 'Completed' },
              ]}
              className="w-full sm:w-48"
            />
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board */}
      {activeTab === 'board' && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loadStatuses.map(status => (
              <KanbanColumn
                key={status}
                status={status}
                loads={columnsData[status] || []}
                trucks={trucks}
                trailers={trailers}
                drivers={drivers}
                onLoadClick={openViewModal}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* List View */}
      {activeTab === 'list' && (
        <Card>
          <CardContent className="p-0">
            {filteredLoads.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No loads found"
                description={search || statusFilter !== 'all' ? 'Try adjusting your search or filter' : 'Create your first load to get started'}
                action={<Button onClick={() => { setEditingLoad(null); setShowCreateModal(true); }} leftIcon={<Plus className="w-4 h-4" />}>Create Load</Button>}
                className="py-12"
              />
            ) : (
              <div className="overflow-x-auto">
                <Table
                  columns={[
                    { key: 'loadNo', label: 'Load #', sortable: true },
                    { key: 'clientName', label: 'Client', sortable: true },
                    { key: 'material', label: 'Material', sortable: true },
                    { key: 'quantity', label: 'Qty', sortable: true },
                    { key: 'rateType', label: 'Rate Type', sortable: true },
                    { key: 'rate', label: 'Rate', sortable: true },
                    { key: 'amount', label: 'Amount', sortable: true },
                    { key: 'pickupDateTime', label: 'Pickup', sortable: true },
                    { key: 'status', label: 'Status', sortable: true },
                    { key: 'actions', label: 'Actions', sortable: false },
                  ]}
                  data={filteredLoads}
                  renderCell={(load, column) => {
                    switch (column.key) {
                      case 'quantity':
                        return formatWeight(load.quantity, load.unit);
                      case 'rate':
                        return formatCurrency(load.rate);
                      case 'amount':
                        return formatCurrency(load.amount);
                      case 'pickupDateTime':
                        return formatDateTime(load.pickupDateTime);
                      case 'status':
                        return <Badge variant={loadStatusColors[load.status] || 'default'}>{load.status}</Badge>;
                      case 'actions':
                        return (
                          <DropdownMenu>
                            <DropdownTrigger asChild>
                              <button className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="More options">
                                <MoreVertical className="w-4 h-4 text-slate-500" />
                              </button>
                            </DropdownTrigger>
                            <DropdownContent align="end">
                              <DropdownItem asChild onClick={() => openViewModal(load)}>
                                <Eye className="w-4 h-4 mr-2" /> View
                              </DropdownItem>
                              <DropdownItem asChild onClick={() => openEditModal(load)}>
                                <Edit className="w-4 h-4 mr-2" /> Edit
                              </DropdownItem>
                              <DropdownItem asChild onClick={() => setDeletingLoad(load)} className="text-red-600 dark:text-red-400">
                                <Trash2 className="w-4 h-4 mr-2" /> Archive
                              </DropdownItem>
                            </DropdownContent>
                          </DropdownMenu>
                        );
                      default:
                        return load[column.key] || '—';
                    }
                  }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeModals}
        title={editingLoad ? 'Edit Load' : 'Create Load'}
        size="lg"
      >
        <form onSubmit={(e) => handleSubmit(e, !!editingLoad)} className="space-y-0">
          <div className="p-6 overflow-y-auto max-h-[80vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Client *</label>
                <Select
                  name="clientId"
                  defaultValue={editingLoad?.clientId || ''}
                  options={activeClients.map(c => ({ value: c.id, label: c.name }))}
                  placeholder="Select client"
                  error={formErrors.clientId}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Material *</label>
                <Select
                  name="material"
                  defaultValue={editingLoad?.material || ''}
                  options={[
                    { value: 'Gravel', label: 'Gravel' },
                    { value: 'Sand', label: 'Sand' },
                    { value: 'Topsoil', label: 'Topsoil' },
                    { value: 'Fill Dirt', label: 'Fill Dirt' },
                    { value: 'Asphalt', label: 'Asphalt' },
                    { value: 'Concrete', label: 'Concrete' },
                    { value: 'Rip Rap', label: 'Rip Rap' },
                    { value: 'Other', label: 'Other' },
                  ]}
                  error={formErrors.material}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Quantity *</label>
                <Input
                  name="quantity"
                  type="number"
                  step="0.5"
                  min="0.5"
                  defaultValue={editingLoad?.quantity || ''}
                  placeholder="25"
                  error={formErrors.quantity}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit *</label>
                <Select
                  name="unit"
                  defaultValue={editingLoad?.unit || 'tons'}
                  options={[
                    { value: 'tons', label: 'Tons' },
                    { value: 'hours', label: 'Hours' },
                  ]}
                  error={formErrors.unit}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rate Type *</label>
                <Select
                  name="rateType"
                  defaultValue={editingLoad?.rateType || 'Per Load'}
                  options={[
                    { value: 'Per Load', label: 'Per Load' },
                    { value: 'Per Ton', label: 'Per Ton' },
                    { value: 'Per Hour', label: 'Per Hour' },
                  ]}
                  error={formErrors.rateType}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rate *</label>
                <Input
                  name="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={editingLoad?.rate || ''}
                  placeholder="500.00"
                  error={formErrors.rate}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Truck</label>
                <Select
                  name="truckId"
                  defaultValue={editingLoad?.truckId || ''}
                  options={availableTrucks.map(t => ({ value: t.id, label: `${t.unitNo} - ${t.make} ${t.model}` }))}
                  placeholder="Select truck (optional)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Trailer</label>
                <Select
                  name="trailerId"
                  defaultValue={editingLoad?.trailerId || ''}
                  options={availableTrailers.map(t => ({ value: t.id, label: `${t.unitNo} - ${t.type}` }))}
                  placeholder="Select trailer (optional)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Driver</label>
                <Select
                  name="driverId"
                  defaultValue={editingLoad?.driverId || ''}
                  options={availableDrivers.map(d => ({ value: d.id, label: `${d.name} (${d.licenseClass})` }))}
                  placeholder="Select driver (optional)"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pickup Date/Time *</label>
                <Input
                  name="pickupDateTime"
                  type="datetime-local"
                  defaultValue={editingLoad?.pickupDateTime ? new Date(editingLoad.pickupDateTime).toISOString().slice(0, 16) : ''}
                  error={formErrors.pickupDateTime}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Delivery Date/Time</label>
                <Input
                  name="deliveryDateTime"
                  type="datetime-local"
                  defaultValue={editingLoad?.deliveryDateTime ? new Date(editingLoad.deliveryDateTime).toISOString().slice(0, 16) : ''}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pickup Location *</label>
                <Input
                  name="pickupLocation"
                  defaultValue={editingLoad?.pickupLocation || ''}
                  placeholder="123 Quarry Rd, Toronto, ON"
                  error={formErrors.pickupLocation}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Delivery Location *</label>
                <Input
                  name="deliveryLocation"
                  defaultValue={editingLoad?.deliveryLocation || ''}
                  placeholder="456 Job Site, Mississauga, ON"
                  error={formErrors.deliveryLocation}
                  required
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <Input
                name="notes"
                defaultValue={editingLoad?.notes || ''}
                placeholder="Special instructions, contact info, etc."
                className="min-h-[80px]"
              />
            </div>
          </div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeModals}>
              Cancel
            </Button>
            <Button type="submit" leftIcon={<Loader2 className="w-4 h-4" />}>
              {editingLoad ? 'Save Changes' : 'Create Load'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewingLoad}
        onClose={() => setViewingLoad(null)}
        title="Load Details"
        size="md"
      >
        {viewingLoad && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Load #</p>
                <p className="font-medium">{viewingLoad.loadNo}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Status</p>
                <Badge variant={loadStatusColors[viewingLoad.status] || 'default'}>{viewingLoad.status}</Badge>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Client</p>
                <p className="font-medium">{viewingLoad.clientName}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Material</p>
                <p className="font-medium">{viewingLoad.material}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Quantity</p>
                <p className="font-medium">{formatWeight(viewingLoad.quantity, viewingLoad.unit)}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Rate</p>
                <p className="font-medium">{formatCurrency(viewingLoad.rate)}/{viewingLoad.unit === 'tons' ? 'ton' : 'hr'}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Amount</p>
                <p className="font-medium text-lg text-brand-amber">{formatCurrency(viewingLoad.amount)}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Pickup</p>
                <p className="font-medium">{formatDateTime(viewingLoad.pickupDateTime)}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Delivery</p>
                <p className="font-medium">{viewingLoad.deliveryDateTime ? formatDateTime(viewingLoad.deliveryDateTime) : 'TBD'}</p>
              </div>
            </div>
            {viewingLoad.notes && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-1">Notes</p>
                <p className="text-slate-900 dark:text-white whitespace-pre-wrap">{viewingLoad.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deletingLoad}
        onClose={() => setDeletingLoad(null)}
        onConfirm={handleDelete}
        title="Archive Load"
        message="Are you sure you want to archive this load? This will hide it from the active list but preserve all history."
        confirmText="Archive"
        variant="danger"
      />
    </div>
  );
};

export default Dispatch;