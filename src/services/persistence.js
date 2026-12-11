/**
 * Persistence layer with versioning and migration support
 * Guards all localStorage access with try/catch
 */

const STATE_VERSION = 1;
const STORAGE_KEY = 'haulflow-demo-state';

const defaultCompanyInfo = {
  name: 'Northline Hauling',
  address: '123 Transport Way',
  city: 'Toronto',
  province: 'ON',
  postalCode: 'M5V 3L9',
  phone: '(416) 555-0123',
  email: 'dispatch@northlinehauling.com',
  website: 'https://northlinehauling.com',
  gstNumber: '123456789RT0001',
  logo: null,
};

const defaultTaxDefaults = {
  gstRate: 5,
  hstRate: 13,
  pstRate: 0,
  defaultTaxType: 'hst',
};

const defaultPayrollDefaults = {
  defaultHourlyRate: 2500, // cents
  defaultMileageRate: 150, // cents per km
  defaultPerLoadRate: 5000, // cents
  overtimeMultiplier: 1.5,
  overtimeThreshold: 40,
};

const defaultUserPreferences = {
  darkMode: 'system',
  notifications: true,
  emailNotifications: false,
  compactMode: false,
  sidebarCollapsed: false,
};

/**
 * Default initial state
 */
export const initialState = {
  version: STATE_VERSION,
  trucks: [],
  trailers: [],
  clients: [],
  drivers: [],
  vendors: [],
  purchases: [],
  loads: [],
  invoices: [],
  payrollRuns: [],
  settings: {
    companyName: 'Northline Hauling',
    currency: 'CAD',
    taxLabel: 'HST',
    taxRate: 0.13,
    loadNumberPrefix: 'HF-',
    demoMode: true,
    darkMode: false,
    companyInfo: defaultCompanyInfo,
    taxDefaults: defaultTaxDefaults,
    payrollDefaults: defaultPayrollDefaults,
    userPreferences: defaultUserPreferences,
  },
  ui: {
    currentRole: 'Admin', // Admin | Dispatcher | Accountant
    sidebarCollapsed: false,
  },
};

/**
 * Safely get item from localStorage
 */
export function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return initialState;

    const parsed = JSON.parse(stored);

    // Version migration
    if (parsed.version !== STATE_VERSION) {
      console.warn(`State version mismatch: stored v${parsed.version}, current v${STATE_VERSION}. Resetting.`);
      return initialState;
    }

    // Validate structure
    if (!parsed.trucks || !parsed.clients || !parsed.settings) {
      console.warn('Invalid state structure. Resetting.');
      return initialState;
    }

    // Ensure all arrays exist
    const defaults = { ...initialState };
    return {
      ...defaults,
      ...parsed,
      trucks: parsed.trucks || [],
      trailers: parsed.trailers || [],
      clients: parsed.clients || [],
      drivers: parsed.drivers || [],
      vendors: parsed.vendors || [],
      purchases: parsed.purchases || [],
      loads: parsed.loads || [],
      invoices: parsed.invoices || [],
      payrollRuns: parsed.payrollRuns || [],
      settings: { ...defaults.settings, ...parsed.settings },
      ui: { ...defaults.ui, ...parsed.ui },
    };
  } catch (error) {
    console.error('Failed to load state:', error);
    return initialState;
  }
}

/**
 * Safely save state to localStorage
 */
export function saveState(state) {
  try {
    const toSave = {
      ...state,
      version: STATE_VERSION,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    return true;
  } catch (error) {
    console.error('Failed to save state:', error);
    // Handle quota exceeded
    if (error.name === 'QuotaExceededError' || error.code === 22) {
      // Could implement cleanup here (remove old images, etc.)
      throw new Error('Storage quota exceeded. Please delete some images or reset demo data.', { cause: error });
    }
    return false;
  }
}

/**
 * Reset state to initial (with fresh seed data)
 */
export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to reset state:', error);
    return false;
  }
}

/**
 * Get storage usage info
 */
export function getStorageInfo() {
  try {
    let total = 0;
    for (const key in localStorage) {
      if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
        total += localStorage[key].length + key.length;
      }
    }
    return {
      usedBytes: total,
      usedMB: (total / (1024 * 1024)).toFixed(2),
      quotaMB: 5, // Approximate localStorage limit
    };
  } catch (error) {
    return { usedBytes: 0, usedMB: '0.00', quotaMB: 5 };
  }
}

/**
 * Subscribe to storage changes (for cross-tab sync)
 */
export function onStorageChange(callback) {
  const handler = (e) => {
    if (e.key === STORAGE_KEY) {
      callback(loadState());
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

/**
 * Export all data as a JSON object
 */
export function exportAllData() {
  try {
    const state = loadState();
    return {
      version: STATE_VERSION,
      timestamp: new Date().toISOString(),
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
    };
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

/**
 * Import data from JSON object
 */
export function importAllData(data) {
  try {
    if (!data || typeof data !== 'object') {
      return { success: false, error: 'Invalid data format' };
    }

    // Validate required arrays exist
    const requiredArrays = ['trucks', 'trailers', 'clients', 'drivers', 'vendors', 'purchases', 'loads', 'invoices', 'payrollRuns'];
    for (const arr of requiredArrays) {
      if (!Array.isArray(data[arr])) {
        return { success: false, error: `Missing or invalid ${arr} array` };
      }
    }

    // Build state object with defaults
    const newState = {
      version: STATE_VERSION,
      trucks: data.trucks || [],
      trailers: data.trailers || [],
      clients: data.clients || [],
      drivers: data.drivers || [],
      vendors: data.vendors || [],
      purchases: data.purchases || [],
      loads: data.loads || [],
      invoices: data.invoices || [],
      payrollRuns: data.payrollRuns || [],
      settings: { ...initialState.settings, ...data.settings },
      ui: { ...initialState.ui, ...data.ui },
    };

    // Save to localStorage
    saveState(newState);

    let totalImported = 0;
    requiredArrays.forEach(arr => { totalImported += (data[arr] || []).length; });

    return { success: true, imported: totalImported };
  } catch (error) {
    console.error('Import failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Clear all data from localStorage
 */
export function clearAllData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Clear failed:', error);
    return false;
  }
}