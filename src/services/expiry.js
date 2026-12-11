/**
 * Expiry tracking and alerts
 */

import { addDays, differenceInDays, isBefore, parseISO } from 'date-fns';

export const EXPIRY_WINDOW_DAYS = 30;

/**
 * Get expiry status for a date
 * @returns {'valid' | 'expiring' | 'expired'}
 */
export function getExpiryStatus(expiryDate) {
  if (!expiryDate) return 'valid';

  const date = expiryDate instanceof Date ? expiryDate : parseISO(expiryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (isBefore(date, today)) return 'expired';

  const daysUntil = differenceInDays(date, today);
  if (daysUntil <= EXPIRY_WINDOW_DAYS) return 'expiring';

  return 'valid';
}

/**
 * Get expiry badge variant for UI
 */
export function getExpiryBadgeVariant(expiryDate) {
  const status = getExpiryStatus(expiryDate);
  switch (status) {
    case 'expired': return 'danger';
    case 'expiring': return 'warning';
    default: return 'success';
  }
}

/**
 * Get expiry label for UI
 */
export function getExpiryLabel(expiryDate) {
  if (!expiryDate) return 'Not set';

  const date = expiryDate instanceof Date ? expiryDate : parseISO(expiryDate);
  const status = getExpiryStatus(expiryDate);
  const formatted = date.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (status) {
    case 'expired': return `Expired ${formatted}`;
    case 'expiring': {
      const days = differenceInDays(date, today);
      return `Expires in ${days} day${days !== 1 ? 's' : ''} (${formatted})`;
    }
    default: return `Valid until ${formatted}`;
  }
}

/**
 * Get all expiring items across fleet, drivers, etc.
 */
export function getAllExpiringItems(trucks, trailers, drivers) {
  const items = [];

  // Truck expiries
  for (const truck of trucks) {
    if (truck.archived) continue;
    if (truck.insuranceExpiry) {
      const status = getExpiryStatus(truck.insuranceExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'truck',
          id: truck.id,
          name: `Truck ${truck.unitNo} (${truck.plate})`,
          field: 'Insurance',
          expiryDate: truck.insuranceExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
    if (truck.inspectionExpiry) {
      const status = getExpiryStatus(truck.inspectionExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'truck',
          id: truck.id,
          name: `Truck ${truck.unitNo} (${truck.plate})`,
          field: 'Inspection',
          expiryDate: truck.inspectionExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
  }

  // Trailer expiries
  for (const trailer of trailers) {
    if (trailer.archived) continue;
    if (trailer.inspectionExpiry) {
      const status = getExpiryStatus(trailer.inspectionExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'trailer',
          id: trailer.id,
          name: `Trailer ${trailer.unitNo} (${trailer.plate})`,
          field: 'Inspection',
          expiryDate: trailer.inspectionExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
  }

  // Driver expiries
  for (const driver of drivers) {
    if (driver.archived) continue;
    if (driver.licenseExpiry) {
      const status = getExpiryStatus(driver.licenseExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'driver',
          id: driver.id,
          name: driver.name,
          field: 'License',
          expiryDate: driver.licenseExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
    if (driver.medicalExpiry) {
      const status = getExpiryStatus(driver.medicalExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'driver',
          id: driver.id,
          name: driver.name,
          field: 'Medical',
          expiryDate: driver.medicalExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
  }

  // Sort by severity (expired first) then by date
  return items.sort((a, b) => {
    if (a.status === 'expired' && b.status !== 'expired') return -1;
    if (b.status === 'expired' && a.status !== 'expired') return 1;
    return new Date(a.expiryDate) - new Date(b.expiryDate);
  });
}

/**
 * Get counts for dashboard alerts
 */
export function getExpiryCounts(trucks, trailers, drivers) {
  const items = getAllExpiringItems(trucks, trailers, drivers);
  return {
    expired: items.filter(i => i.status === 'expired').length,
    expiring: items.filter(i => i.status === 'expiring').length,
    total: items.length,
  };
}

/**
 * Get expiring items for a specific driver or array of drivers
 */
export function getExpiringDriverItems(driverOrDrivers) {
  const drivers = Array.isArray(driverOrDrivers) ? driverOrDrivers : [driverOrDrivers];
  const items = [];

  drivers.forEach(driver => {
    if (!driver || driver.archived) return;

    if (driver.licenseExpiry) {
      const status = getExpiryStatus(driver.licenseExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'driver',
          field: 'License',
          expiryDate: driver.licenseExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }

    if (driver.medicalExpiry) {
      const status = getExpiryStatus(driver.medicalExpiry);
      if (status !== 'valid') {
        items.push({
          type: 'driver',
          field: 'Medical',
          expiryDate: driver.medicalExpiry,
          status,
          severity: status === 'expired' ? 'high' : 'medium',
        });
      }
    }
  });

  return items.sort((a, b) => {
    if (a.status === 'expired' && b.status !== 'expired') return -1;
    if (b.status === 'expired' && a.status !== 'expired') return 1;
    return new Date(a.expiryDate) - new Date(b.expiryDate);
  });
}