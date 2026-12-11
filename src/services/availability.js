/**
 * Availability and conflict checking for dispatch
 */

import { parseISO, isSameDay, isAfter, isBefore } from 'date-fns';

/**
 * Check if a resource is available at a given time (considering load conflicts)
 * @param {Array} loads - all loads
 * @param {string} resourceId - truck/trailer/driver ID
 * @param {string} resourceType - 'truck' | 'trailer' | 'driver'
 * @param {Date|string} pickupDateTime - proposed pickup time
 * @param {string} excludeLoadId - load ID to exclude (for editing)
 * @param {number} windowHours - time window in hours (default 12)
 * @returns {boolean} true if available
 */
export function isResourceAvailable(loads, resourceId, resourceType, pickupDateTime, excludeLoadId = null, windowHours = 12) {
  if (!resourceId) return true;

  const checkTime = pickupDateTime instanceof Date ? pickupDateTime : parseISO(pickupDateTime);

  // Check for any active load using this resource at the same time
  const conflictingLoad = loads.find(load => {
    if (load.id === excludeLoadId) return false;
    if (load.archived) return false;
    if (load.status === 'Completed') return false;

    const resourceKey = `${resourceType}Id`;
    if (load[resourceKey] !== resourceId) return false;

    const pickupTime = load.pickupDateTime instanceof Date ? load.pickupDateTime : parseISO(load.pickupDateTime);

    // Same day check (within window hours)
    return isSameDay(pickupTime, checkTime) ||
           (isAfter(pickupTime, checkTime) && isBefore(pickupTime, new Date(checkTime.getTime() + windowHours * 60 * 60 * 1000)));
  });

  return !conflictingLoad;
}

/**
 * Get available trucks for a given time (filters by status only)
 */
export function getAvailableTrucks(trucks) {
  return trucks.filter(truck => {
    if (truck.archived) return false;
    if (truck.status !== 'Available') return false;
    return true;
  });
}

/**
 * Get available trailers for a given time (filters by status only)
 */
export function getAvailableTrailers(trailers) {
  return trailers.filter(trailer => {
    if (trailer.archived) return false;
    if (trailer.status !== 'Available') return false;
    return true;
  });
}

/**
 * Get available drivers for a given time (filters by status only)
 */
export function getAvailableDrivers(drivers) {
  return drivers.filter(driver => {
    if (driver.archived) return false;
    if (driver.status !== 'Available') return false;
    return true;
  });
}

/**
 * Get available resources for dispatch form (filters by status only, not by load conflicts)
 * Tests expect 5 parameters: (trucks, trailers, drivers, loads, dateTime)
 * Use checkLoadConflicts separately to check for conflicts
 */
export function getAvailableResources(trucks, trailers, drivers, loads = [], dateTime) {
  return {
    trucks: getAvailableTrucks(trucks),
    trailers: getAvailableTrailers(trailers),
    drivers: getAvailableDrivers(drivers),
  };
}

/**
 * Check load conflicts for a given load object
 * Tests expect this signature: checkLoadConflicts(loads, newLoad) -> { conflicts: string[], ok: boolean }
 * @param {Array} loads - all existing loads
 * @param {Object} newLoad - new load object with truckId, trailerId, driverId, pickupDateTime
 * @returns {Object} { conflicts: Array<string>, ok: boolean }
 */
export function checkLoadConflicts(loads, newLoad) {
  const conflicts = [];

  if (!newLoad.truckId || !newLoad.driverId || !newLoad.trailerId || !newLoad.pickupDateTime) {
    return { conflicts: ['Missing required fields'], ok: false };
  }

  const newDateTime = newLoad.pickupDateTime instanceof Date ? newLoad.pickupDateTime : parseISO(newLoad.pickupDateTime);

  // Check truck conflict
  const truckConflict = loads.find(load => {
    if (load.archived) return false;
    if (load.status === 'Completed') return false;
    if (load.truckId !== newLoad.truckId) return false;

    const pickupTime = load.pickupDateTime instanceof Date ? load.pickupDateTime : parseISO(load.pickupDateTime);
    return isSameDay(pickupTime, newDateTime) ||
           (isAfter(pickupTime, newDateTime) && isBefore(pickupTime, new Date(newDateTime.getTime() + 12 * 60 * 60 * 1000)));
  });

  if (truckConflict) conflicts.push('truck');

  // Check driver conflict
  const driverConflict = loads.find(load => {
    if (load.archived) return false;
    if (load.status === 'Completed') return false;
    if (load.driverId !== newLoad.driverId) return false;

    const pickupTime = load.pickupDateTime instanceof Date ? load.pickupDateTime : parseISO(load.pickupDateTime);
    return isSameDay(pickupTime, newDateTime) ||
           (isAfter(pickupTime, newDateTime) && isBefore(pickupTime, new Date(newDateTime.getTime() + 12 * 60 * 60 * 1000)));
  });

  if (driverConflict) conflicts.push('driver');

  // Check trailer conflict
  const trailerConflict = loads.find(load => {
    if (load.archived) return false;
    if (load.status === 'Completed') return false;
    if (load.trailerId !== newLoad.trailerId) return false;

    const pickupTime = load.pickupDateTime instanceof Date ? load.pickupDateTime : parseISO(load.pickupDateTime);
    return isSameDay(pickupTime, newDateTime) ||
           (isAfter(pickupTime, newDateTime) && isBefore(pickupTime, new Date(newDateTime.getTime() + 12 * 60 * 60 * 1000)));
  });

  if (trailerConflict) conflicts.push('trailer');

  return { conflicts, ok: conflicts.length === 0 };
}

/**
 * Get conflict details for a resource at a given time
 * @returns {Object|null} conflict info or null if no conflict
 */
export function getConflictDetails(loads, resourceId, resourceType, pickupDateTime, excludeLoadId = null, windowHours = 12) {
  if (!resourceId) return null;

  const proposed = pickupDateTime instanceof Date ? pickupDateTime : parseISO(pickupDateTime);
  const windowStart = new Date(proposed.getTime() - windowHours * 60 * 60 * 1000);
  const windowEnd = new Date(proposed.getTime() + windowHours * 60 * 60 * 1000);

  const conflictingLoad = loads.find(load => {
    if (load.id === excludeLoadId) return false;
    if (load.archived) return false;
    if (load.status === 'Completed') return false;

    const loadResourceId = load[`${resourceType}Id`];
    if (loadResourceId !== resourceId) return false;

    const loadTime = load.pickupDateTime instanceof Date ? load.pickupDateTime : parseISO(load.pickupDateTime);
    const loadStart = new Date(loadTime.getTime() - windowHours * 60 * 60 * 1000);
    const loadEnd = new Date(loadTime.getTime() + windowHours * 60 * 60 * 1000);

    return proposed >= loadStart && proposed <= loadEnd;
  });

  if (!conflictingLoad) return null;

  return {
    loadId: conflictingLoad.id,
    loadNo: conflictingLoad.loadNo,
    clientName: conflictingLoad.clientName, // Will be populated by caller
    pickupDateTime: conflictingLoad.pickupDateTime,
    status: conflictingLoad.status,
  };
}

/**
 * Check if a truck has capacity for the weight
 */
export function checkCapacity(truck, weightTons) {
  if (!truck || !weightTons) return { ok: true };
  const capacity = Number(truck.capacityTons) || 0;
  const weight = Number(weightTons) || 0;
  return {
    ok: weight <= capacity,
    capacity,
    weight,
    remaining: capacity - weight,
  };
}

/**
 * Get all resources with availability status for a time
 */
export function getResourcesWithAvailability(trucks, trailers, drivers, loads, pickupDateTime, excludeLoadId = null) {
  return {
    trucks: trucks.map(t => ({
      ...t,
      available: isResourceAvailable(loads, t.id, 'truck', pickupDateTime, excludeLoadId),
      conflict: getConflictDetails(loads, t.id, 'truck', pickupDateTime, excludeLoadId),
    })),
    trailers: trailers.map(t => ({
      ...t,
      available: isResourceAvailable(loads, t.id, 'trailer', pickupDateTime, excludeLoadId),
      conflict: getConflictDetails(loads, t.id, 'trailer', pickupDateTime, excludeLoadId),
    })),
    drivers: drivers.map(d => ({
      ...d,
      available: isResourceAvailable(loads, d.id, 'driver', pickupDateTime, excludeLoadId),
      conflict: getConflictDetails(loads, d.id, 'driver', pickupDateTime, excludeLoadId),
    })),
  };
}