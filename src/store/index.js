/**
 * Zustand stores with persist middleware
 * Separated by domain for better organization
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { loadState, saveState, initialState, resetState } from '../services/persistence.js';
import { generateSeedData } from '../data/seed.js';
import { generateId } from '../lib/id.js';
import { calcLoadAmount, calcTax, toCents } from '../services/math.js';
import { isResourceAvailable, checkCapacity } from '../services/availability.js';
import { canTransition, advanceStatus, revertStatus } from '../services/status.js';
import { getInvoicableLoads, generateInvoice, recordPayment } from '../services/invoicing.js';
import { getPayableLoads, calculatePayrollLines, createPayrollRun, finalizePayrollRun } from '../services/payroll.js';
import { mockReadSlip, generatePlaceholderSlip } from '../services/slipReader.js';

// ============================================
// Main App Store (combines all domains)
// ============================================

const createAppStore = (set, get) => ({
  // State
  ...initialState,

  // ========== TRUCKS ==========
  addTruck: (truck) => set((state) => {
    const newTruck = {
      ...truck,
      id: truck.id || generateId('TRK'),
      plate: truck.plate?.toUpperCase(),
      archived: false,
    };
    return { trucks: [...state.trucks, newTruck] };
  }),

  updateTruck: (id, data) => set((state) => ({
    trucks: state.trucks.map(t => t.id === id ? { ...t, ...data, plate: data.plate?.toUpperCase() || t.plate } : t)
  })),

  archiveTruck: (id) => set((state) => ({
    trucks: state.trucks.map(t => t.id === id ? { ...t, archived: true, status: 'Out of Service' } : t)
  })),

  restoreTruck: (id) => set((state) => ({
    trucks: state.trucks.map(t => t.id === id ? { ...t, archived: false, status: 'Available' } : t)
  })),

  // ========== TRAILERS ==========
  addTrailer: (trailer) => set((state) => ({
    trailers: [...state.trailers, { ...trailer, id: trailer.id || generateId('TRL'), plate: trailer.plate?.toUpperCase(), archived: false }]
  })),

  updateTrailer: (id, data) => set((state) => ({
    trailers: state.trailers.map(t => t.id === id ? { ...t, ...data, plate: data.plate?.toUpperCase() || t.plate } : t)
  })),

  archiveTrailer: (id) => set((state) => ({
    trailers: state.trailers.map(t => t.id === id ? { ...t, archived: true, status: 'Out of Service' } : t)
  })),

  restoreTrailer: (id) => set((state) => ({
    trailers: state.trailers.map(t => t.id === id ? { ...t, archived: false, status: 'Available' } : t)
  })),

  // ========== CLIENTS ==========
  addClient: (client) => set((state) => ({
    clients: [...state.clients, { ...client, id: client.id || generateId('CLI'), archived: false }]
  })),

  updateClient: (id, data) => set((state) => ({
    clients: state.clients.map(c => c.id === id ? { ...c, ...data } : c)
  })),

  archiveClient: (id) => set((state) => ({
    clients: state.clients.map(c => c.id === id ? { ...c, archived: true } : c)
  })),

  restoreClient: (id) => set((state) => ({
    clients: state.clients.map(c => c.id === id ? { ...c, archived: false } : c)
  })),

  // ========== DRIVERS ==========
  addDriver: (driver) => set((state) => ({
    drivers: [...state.drivers, { ...driver, id: driver.id || generateId('DRV'), archived: false }]
  })),

  updateDriver: (id, data) => set((state) => ({
    drivers: state.drivers.map(d => d.id === id ? { ...d, ...data } : d)
  })),

  archiveDriver: (id) => set((state) => ({
    drivers: state.drivers.map(d => d.id === id ? { ...d, archived: true, status: 'Off Duty' } : d)
  })),

  restoreDriver: (id) => set((state) => ({
    drivers: state.drivers.map(d => d.id === id ? { ...d, archived: false, status: 'Available' } : d)
  })),

  // ========== VENDORS ==========
  addVendor: (vendor) => set((state) => ({
    vendors: [...state.vendors, { ...vendor, id: vendor.id || generateId('VEN'), archived: false }]
  })),

  updateVendor: (id, data) => set((state) => ({
    vendors: state.vendors.map(v => v.id === id ? { ...v, ...data } : v)
  })),

  archiveVendor: (id) => set((state) => ({
    vendors: state.vendors.map(v => v.id === id ? { ...v, archived: true } : v)
  })),

  restoreVendor: (id) => set((state) => ({
    vendors: state.vendors.map(v => v.id === id ? { ...v, archived: false } : v)
  })),

  // ========== PURCHASES ==========
  addPurchase: (purchase) => set((state) => ({
    purchases: [...state.purchases, { ...purchase, id: purchase.id || generateId('PUR'), archived: false }]
  })),

  updatePurchase: (id, data) => set((state) => ({
    purchases: state.purchases.map(p => p.id === id ? { ...p, ...data } : p)
  })),

  archivePurchase: (id) => set((state) => ({
    purchases: state.purchases.map(p => p.id === id ? { ...p, archived: true } : p)
  })),

  // ========== LOADS (DISPATCH) ==========
  addLoad: (loadData) => set((state) => {
    const { settings, clients, trucks, trailers, drivers, loads } = state;
    const client = clients.find(c => c.id === loadData.clientId);
    if (!client) throw new Error('Client not found');

    const truck = trucks.find(t => t.id === loadData.truckId);
    const weightTons = Number(loadData.weightTons) || 0;

    // Calculate amount
    const amount = calcLoadAmount({
      billingBasis: loadData.billingBasis || client.billingBasis,
      rate: loadData.rate || client.defaultRate,
      weightTons,
      hours: Number(loadData.hours) || 0,
    });

    // Validate availability
    if (truck && !isResourceAvailable(loads, truck.id, 'truck', loadData.pickupDateTime)) {
      throw new Error('Truck is not available at that time');
    }

    if (loadData.driverId && !isResourceAvailable(loads, loadData.driverId, 'driver', loadData.pickupDateTime)) {
      throw new Error('Driver is not available at that time');
    }

    if (loadData.trailerId && !isResourceAvailable(loads, loadData.trailerId, 'trailer', loadData.pickupDateTime)) {
      throw new Error('Trailer is not available at that time');
    }

    // Check capacity
    if (truck) {
      const capacity = checkCapacity(truck, weightTons);
      if (!capacity.ok) {
        console.warn(`Weight (${weightTons}t) exceeds truck capacity (${capacity.capacity}t)`);
      }
    }

    const loadNo = `HF-${String(loads.filter(l => !l.archived).length + 1).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newLoad = {
      ...loadData,
      id: generateId('LOD'),
      loadNo,
      amount,
      taxable: loadData.taxable ?? client.taxable,
      status: 'Assigned',
      statusHistory: [{ status: 'Assigned', by: 'Dispatcher', at: now }],
      createdAt: now,
      updatedAt: now,
      archived: false,
    };

    // Update resource statuses
    const updatedTrucks = state.trucks.map(t => {
      if (t.id === loadData.truckId) return { ...t, status: 'On Job' };
      if (t.id === loadData.trailerId) return { ...t, status: 'On Job' };
      return t;
    });
    const updatedTrailers = state.trailers.map(t => {
      if (t.id === loadData.trailerId) return { ...t, status: 'On Job' };
      return t;
    });
    const updatedDrivers = state.drivers.map(d => {
      if (d.id === loadData.driverId) return { ...d, status: 'On Load' };
      return d;
    });

    return {
      loads: [...state.loads, newLoad],
      trucks: updatedTrucks,
      trailers: updatedTrailers,
      drivers: updatedDrivers,
    };
  }),

  updateLoad: (id, data) => set((state) => ({
    loads: state.loads.map(l => l.id === id ? { ...l, ...data, updatedAt: new Date().toISOString() } : l)
  })),

  advanceLoadStatus: (id, newStatus, user = 'Dispatcher', data = {}) => set((state) => {
    const load = state.loads.find(l => l.id === id);
    if (!load) throw new Error('Load not found');

    const isAdmin = user === 'Admin';
    if (!canTransition(load.status, newStatus, isAdmin)) {
      throw new Error(`Invalid transition: ${load.status} -> ${newStatus}`);
    }

    const updatedLoad = advanceStatus(load, newStatus, user);

    // Update resource statuses on completion
    let updatedTrucks = state.trucks;
    let updatedTrailers = state.trailers;
    let updatedDrivers = state.drivers;

    if (newStatus === 'Completed') {
      updatedTrucks = state.trucks.map(t => {
        if (t.id === load.truckId) return { ...t, status: 'Available' };
        return t;
      });
      if (load.trailerId) {
        updatedTrailers = state.trailers.map(t => {
          if (t.id === load.trailerId) return { ...t, status: 'Available' };
          return t;
        });
      }
      updatedDrivers = state.drivers.map(d => {
        if (d.id === load.driverId) return { ...d, status: 'Available' };
        return d;
      });

      // Capture actuals if provided
      if (data.weightTons !== undefined) updatedLoad.weightTons = data.weightTons;
      if (data.hours !== undefined) updatedLoad.hours = data.hours;
      if (data.miles !== undefined) updatedLoad.miles = data.miles;

      // Recalculate amount if needed
      const client = state.clients.find(c => c.id === load.clientId);
      if (client) {
        updatedLoad.amount = calcLoadAmount({
          billingBasis: load.billingBasis,
          rate: load.rate,
          weightTons: updatedLoad.weightTons,
          hours: updatedLoad.hours,
        });
      }
    } else if (newStatus === 'WIP') {
      updatedTrucks = state.trucks.map(t => {
        if (t.id === load.truckId) return { ...t, status: 'On Job' };
        return t;
      });
      if (load.trailerId) {
        updatedTrailers = state.trailers.map(t => {
          if (t.id === load.trailerId) return { ...t, status: 'On Job' };
          return t;
        });
      }
      updatedDrivers = state.drivers.map(d => {
        if (d.id === load.driverId) return { ...d, status: 'On Load' };
        return d;
      });
    } else if (newStatus === 'Assigned' && load.status === 'WIP') {
      // Revert from WIP to Assigned
      updatedTrucks = state.trucks.map(t => {
        if (t.id === load.truckId) return { ...t, status: 'Available' };
        return t;
      });
      if (load.trailerId) {
        updatedTrailers = state.trailers.map(t => {
          if (t.id === load.trailerId) return { ...t, status: 'Available' };
          return t;
        });
      }
      updatedDrivers = state.drivers.map(d => {
        if (d.id === load.driverId) return { ...d, status: 'Available' };
        return d;
      });
    }

    return {
      loads: state.loads.map(l => l.id === id ? updatedLoad : l),
      trucks: updatedTrucks,
      trailers: updatedTrailers,
      drivers: updatedDrivers,
    };
  }),

  revertLoadStatus: (id, user = 'Admin') => set((state) => {
    const load = state.loads.find(l => l.id === id);
    if (!load) throw new Error('Load not found');

    const updatedLoad = revertStatus(load, user);

    // Update resource statuses
    let updatedTrucks = state.trucks;
    let updatedTrailers = state.trailers;
    let updatedDrivers = state.drivers;

    if (load.status === 'Completed' && updatedLoad.status === 'WIP') {
      updatedTrucks = state.trucks.map(t => {
        if (t.id === load.truckId) return { ...t, status: 'On Job' };
        return t;
      });
      if (load.trailerId) {
        updatedTrailers = state.trailers.map(t => {
          if (t.id === load.trailerId) return { ...t, status: 'On Job' };
          return t;
        });
      }
      updatedDrivers = state.drivers.map(d => {
        if (d.id === load.driverId) return { ...d, status: 'On Load' };
        return d;
      });
    } else if (load.status === 'WIP' && updatedLoad.status === 'Assigned') {
      updatedTrucks = state.trucks.map(t => {
        if (t.id === load.truckId) return { ...t, status: 'Available' };
        return t;
      });
      if (load.trailerId) {
        updatedTrailers = state.trailers.map(t => {
          if (t.id === load.trailerId) return { ...t, status: 'Available' };
          return t;
        });
      }
      updatedDrivers = state.drivers.map(d => {
        if (d.id === load.driverId) return { ...d, status: 'Available' };
        return d;
      });
    }

    return {
      loads: state.loads.map(l => l.id === id ? updatedLoad : l),
      trucks: updatedTrucks,
      trailers: updatedTrailers,
      drivers: updatedDrivers,
    };
  }),

  archiveLoad: (id) => set((state) => ({
    loads: state.loads.map(l => l.id === id ? { ...l, archived: true } : l)
  })),

  restoreLoad: (id) => set((state) => ({
    loads: state.loads.map(l => l.id === id ? { ...l, archived: false } : l)
  })),

  // ========== INVOICES ==========
  addInvoice: (invoice) => set((state) => ({
    invoices: [...state.invoices, { ...invoice, id: invoice.id || generateId('INV') }]
  })),

  generateInvoice: (clientId, loadIds, settings) => set((state) => {
    const client = state.clients.find(c => c.id === clientId);
    const loads = state.loads.filter(l => loadIds.includes(l.id));
    if (!client || !loads.length) throw new Error('Invalid client or loads');

    const invoiceNumber = `INV-${String(state.invoices.length + 1).padStart(5, '0')}`;
    const invoice = generateInvoice({ client, loads, settings, invoiceNumber });

    // Mark loads as invoiced
    const updatedLoads = state.loads.map(l =>
      loadIds.includes(l.id) ? { ...l, invoiceId: invoice.id } : l
    );

    return {
      invoices: [...state.invoices, invoice],
      loads: updatedLoads,
    };
  }),

  recordPayment: (invoiceId, paymentData) => set((state) => {
    const invoice = state.invoices.find(i => i.id === invoiceId);
    if (!invoice) throw new Error('Invoice not found');

    const updatedInvoice = recordPayment(invoice, paymentData);

    return {
      invoices: state.invoices.map(i => i.id === invoiceId ? updatedInvoice : i),
    };
  }),

  // ========== PAYROLL ==========
  createPayrollRun: (dateRange) => set((state) => {
    const loads = getPayableLoads(state.loads, state.payrollRuns, dateRange);
    const lines = calculatePayrollLines(state.drivers, loads);
    if (!lines.length) throw new Error('No payable loads in this period');

    const run = createPayrollRun({ dateRange, lines });

    return {
      payrollRuns: [...state.payrollRuns, run],
    };
  }),

  finalizePayrollRun: (runId) => set((state) => {
    const run = state.payrollRuns.find(r => r.id === runId);
    if (!run) throw new Error('Payroll run not found');

    const finalizedRun = finalizePayrollRun(run);

    // Mark loads as in payroll
    const loadIds = run.lines.flatMap(l => l.loads);
    const updatedLoads = state.loads.map(l =>
      loadIds.includes(l.id) ? { ...l, payrollId: runId } : l
    );

    return {
      payrollRuns: state.payrollRuns.map(r => r.id === runId ? finalizedRun : r),
      loads: updatedLoads,
    };
  }),

  // ========== SETTINGS ==========
  updateSettings: (settings) => set((state) => ({
    settings: { ...state.settings, ...settings }
  })),

  toggleDarkMode: () => set((state) => ({
    settings: { ...state.settings, darkMode: !state.settings.darkMode }
  })),

  setRole: (role) => set((state) => ({
    ui: { ...state.ui, currentRole: role }
  })),

  toggleSidebar: () => set((state) => ({
    ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed }
  })),

  // ========== SLIP READER ==========
  readSlip: async (imageDataUrl) => {
    const extracted = await mockReadSlip(imageDataUrl);
    return extracted;
  },

  generateSlipPlaceholder: (data) => generatePlaceholderSlip(data),

  // ========== BULK OPERATIONS ==========
  resetDemoData: () => {
    const seedData = generateSeedData();
    const newState = {
      ...initialState,
      ...seedData,
      version: initialState.version,
    };
    saveState(newState);
    // Force store update by replacing all state
    set(newState);
  },

  loadFreshDemoData: () => {
    const seedData = generateSeedData();
    const newState = {
      ...initialState,
      ...seedData,
      version: initialState.version,
    };
    saveState(newState);
    set(newState);
  },

  resetStore: () => {
    const seedData = generateSeedData();
    const newState = {
      ...initialState,
      ...seedData,
      version: initialState.version,
    };
    resetState();
    set(newState);
  },

  // Persist to localStorage on changes
  persistState: () => {
    const state = get();
    saveState(state);
  },
});

// Create the store with persistence
export const useAppStore = create(
  persist(createAppStore, {
    name: 'haulflow-demo-state',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({
      trucks: state.trucks,
      trailers: state.trailers,
      clients: state.clients,
      drivers: state.drivers,
      vendors: state.vendors,
      purchases: state.purchases,
      loads: state.loads,
      invoices: state.invoices,
      payrollRuns: state.payrollRuns,
      settings: state.settings,
      ui: state.ui,
    }),
    version: 1,
    onRehydrateStorage: () => (state) => {
      // Migration logic here if needed
      console.log('Store rehydrated');
    },
  })
);

// Selectors for derived data
export const selectAvailableTrucks = (state) => state.trucks.filter(t => !t.archived && t.status === 'Available');
export const selectAvailableTrailers = (state) => state.trailers.filter(t => !t.archived && t.status === 'Available');
export const selectAvailableDrivers = (state) => state.drivers.filter(d => !d.archived && d.status === 'Available');
export const selectActiveLoads = (state) => state.loads.filter(l => !l.archived);
export const selectCompletedLoads = (state) => state.loads.filter(l => !l.archived && l.status === 'Completed');
export const selectInvoicedLoads = (state) => state.loads.filter(l => !l.archived && l.invoiceId);
export const selectUninvoicedCompletedLoads = (state) =>
  state.loads.filter(l => !l.archived && l.status === 'Completed' && !l.invoiceId);
export const selectActiveClients = (state) => state.clients.filter(c => !c.archived);
export const selectActiveDrivers = (state) => state.drivers.filter(d => !d.archived);
export const selectActiveVendors = (state) => state.vendors.filter(v => !v.archived);
export const selectLoadById = (state, id) => state.loads.find(l => l.id === id);
export const selectActivePurchases = (state) => state.purchases.filter(p => !p.archived);
export const selectPurchasesByVendor = (state, vendorId) => state.purchases.filter(p => !p.archived && p.vendorId === vendorId);
export const selectActiveInvoices = (state) => state.invoices.filter(i => !i.archived);
export const selectActivePayrollRuns = (state) => state.payrollRuns.filter(r => !r.archived);