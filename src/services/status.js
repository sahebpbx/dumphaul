/**
 * Status transition logic for loads
 */

export const LOAD_STATUSES = ['Assigned', 'WIP', 'Completed'];
export const INVOICE_STATUSES = ['Invoiced', 'Payment Received'];
export const PAYROLL_STATUSES = ['Draft', 'Finalized'];

/**
 * Valid status transitions for loads (non-admin)
 * Assigned -> WIP -> Completed
 */
export const LOAD_TRANSITIONS = {
  Assigned: ['WIP'],
  WIP: ['Completed'],
  Completed: [],
};

/**
 * Admin-only transitions (skip and revert)
 */
export const ADMIN_TRANSITIONS = {
  Assigned: ['Completed'], // Admin can skip to Completed
  Completed: ['WIP'],       // Admin can revert
  WIP: ['Assigned'],        // Admin can revert
};

/**
 * Check if a status transition is valid
 * @param {string} currentStatus
 * @param {string} newStatus
 * @param {boolean} isAdmin - whether user is admin (allows skip/revert)
 * @returns {boolean}
 */
export function canTransition(currentStatus, newStatus, isAdmin = false) {
  if (!currentStatus || !newStatus) return false;
  if (currentStatus === newStatus) return false;

  const allowed = LOAD_TRANSITIONS[currentStatus] || [];
  if (allowed.includes(newStatus)) return true;

  // Admin can skip/revert
  if (isAdmin) {
    const adminAllowed = ADMIN_TRANSITIONS[currentStatus] || [];
    if (adminAllowed.includes(newStatus)) return true;
  }

  return false;
}

/**
 * Advance load status and add to history
 * @param {Object} load - load object
 * @param {string} newStatus - new status
 * @param {string} user - user name/role
 * @returns {Object} updated load
 */
export function advanceStatus(load, newStatus, user = 'System') {
  if (!canTransition(load.status, newStatus)) {
    throw new Error(`Invalid status transition: ${load.status} -> ${newStatus}`);
  }

  const now = new Date().toISOString();
  const history = load.statusHistory || [];

  // Build new history: ensure current status is in history, then add new status
  let newHistory = [...history];

  // If history is empty, add initial entry
  if (newHistory.length === 0) {
    newHistory = [{
      status: load.status,
      by: 'System',
      at: now,
    }];
  }
  // If current status not in history (last entry), add it
  else if (newHistory[newHistory.length - 1].status !== load.status) {
    newHistory = [...newHistory, {
      status: load.status,
      by: 'System',
      at: now,
    }];
  }

  // Add the new status entry
  const historyEntry = {
    status: newStatus,
    previousStatus: load.status,
    by: user,
    at: now,
  };
  newHistory = [...newHistory, historyEntry];

  return {
    ...load,
    status: newStatus,
    statusHistory: newHistory,
    updatedAt: now,
  };
}

/**
 * Revert load status (admin only)
 * For Completed -> WIP: keep Completed in history, just change status
 * For WIP -> Assigned: remove WIP from history
 * @param {Object} load - load object
 * @param {string} user - user name/role
 * @returns {Object} updated load
 */
export function revertStatus(load, user = 'Admin') {
  const history = load.statusHistory || [];
  if (history.length === 0) {
    throw new Error('No history to revert');
  }

  const lastEntry = history[history.length - 1];

  // If reverting from Completed, keep the Completed entry in history (work was done)
  if (load.status === 'Completed' && lastEntry.status === 'Completed') {
    return {
      ...load,
      status: 'WIP',
      updatedAt: new Date().toISOString(),
    };
  }

  // Otherwise remove the last entry and revert to previous status
  const newHistory = history.slice(0, -1);
  const previousStatus = newHistory.length > 0 ? newHistory[newHistory.length - 1].status : 'Assigned';

  return {
    ...load,
    status: previousStatus,
    statusHistory: newHistory,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Get next valid statuses for a load
 */
export function getNextStatuses(currentStatus, isAdmin = false) {
  const next = LOAD_TRANSITIONS[currentStatus] || [];
  if (isAdmin) {
    const adminNext = ADMIN_TRANSITIONS[currentStatus] || [];
    return [...next, ...adminNext].filter(Boolean);
  }
  return next;
}

/**
 * Invoice status transitions
 */
export const INVOICE_TRANSITIONS = {
  Invoiced: ['Payment Received'],
  'Payment Received': [],
};

export function canTransitionInvoice(currentStatus, newStatus) {
  if (!currentStatus || !newStatus) return false;
  if (currentStatus === newStatus) return false;
  const allowed = INVOICE_TRANSITIONS[currentStatus] || [];
  return allowed.includes(newStatus);
}

/**
 * Payroll status transitions
 */
export const PAYROLL_TRANSITIONS = {
  Draft: ['Finalized'],
  Finalized: [],
};

export function canTransitionPayroll(currentStatus, newStatus) {
  if (!currentStatus || !newStatus) return false;
  if (currentStatus === newStatus) return false;
  const allowed = PAYROLL_TRANSITIONS[currentStatus] || [];
  return allowed.includes(newStatus);
}

/**
 * Fleet status helpers
 */
export const FLEET_STATUSES = ['Available', 'On Job', 'In Repair', 'Out of Service'];

export function getFleetStatusColor(status) {
  switch (status) {
    case 'Available': return 'success';
    case 'On Job': return 'warning';
    case 'In Repair': return 'danger';
    case 'Out of Service': return 'neutral';
    default: return 'neutral';
  }
}

/**
 * Driver status helpers
 */
export const DRIVER_STATUSES = ['Available', 'On Load', 'Off Duty'];

export function getDriverStatusColor(status) {
  switch (status) {
    case 'Available': return 'success';
    case 'On Load': return 'warning';
    case 'Off Duty': return 'neutral';
    default: return 'neutral';
  }
}

export function getFleetStatus(truck) {
  if (truck.archived) return 'Archived';
  return truck.status || 'Available';
}

export function getDriverStatus(driver) {
  if (driver.archived) return 'Archived';
  return driver.status || 'Available';
}

/**
 * Alias for canTransition for load-specific usage
 */
export function canTransitionLoad(currentStatus, newStatus, isAdmin = false) {
  return canTransition(currentStatus, newStatus, isAdmin);
}

/**
 * Alias for advanceStatus for load-specific usage
 */
export function transitionLoad(load, newStatus, user = 'System') {
  return advanceStatus(load, newStatus, user);
}