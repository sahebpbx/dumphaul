/**
 * Payroll business logic
 */

import { calcDriverPay, toCents } from './math.js';
import { generateId } from '../lib/id.js';

/**
 * Get loads that can be included in payroll for a date range
 * Must be Completed and not already in a finalized payroll run
 */
export function getPayableLoads(loads, payrollRuns, dateRange) {
  const { start, end } = dateRange;
  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);
  endDate.setHours(23, 59, 59, 999);

  // Get load IDs already in finalized payroll runs
  const paidLoadIds = new Set();
  payrollRuns
    .filter(run => run.status === 'Finalized')
    .forEach(run => {
      run.lines.forEach(line => {
        line.loads.forEach(loadId => paidLoadIds.add(loadId));
      });
    });

  return loads.filter(load => {
    if (load.archived) return false;
    if (load.status !== 'Completed') return false;
    if (paidLoadIds.has(load.id)) return false;

    // Use pickupDateTime or date property, default to start of date range if not set
    const pickupDateStr = load.pickupDateTime || load.date || start;
    const pickupDate = pickupDateStr instanceof Date ? pickupDateStr : new Date(pickupDateStr);
    return pickupDate >= startDate && pickupDate <= endDate;
  });
}

/**
 * Calculate payroll lines for all drivers
 * Tests expect grossPay to be a number (from calcDriverPay returning number)
 */
export function calculatePayrollLines(drivers, loads) {
  const driverLoads = {};

  // Group loads by driver
  for (const load of loads) {
    if (!driverLoads[load.driverId]) {
      driverLoads[load.driverId] = [];
    }
    driverLoads[load.driverId].push(load);
  }

  return drivers
    .filter(d => !d.archived && driverLoads[d.id]?.length > 0)
    .map(driver => {
      const driverLoadsList = driverLoads[driver.id] || [];

      // Calculate total hours and miles from loads
      // Check load.hours, load.miles, or load.driver.hours, load.driver.miles
      const hours = driverLoadsList.reduce((sum, l) => {
        const h = l.hours || (l.driver?.hours || 0);
        return sum + h;
      }, 0);
      const miles = driverLoadsList.reduce((sum, l) => {
        const m = l.miles || (l.driver?.miles || 0);
        return sum + m;
      }, 0);
      const loadCount = driverLoadsList.length;

      // Create driver object with computed totals for calcDriverPay
      const driverForPay = {
        ...driver,
        hours,
        miles,
        loads: loadCount,
      };

      // calcDriverPay now returns just a number (grossPay in cents)
      const grossPay = calcDriverPay(driverForPay);

      return {
        driverId: driver.id,
        driverName: driver.name,
        payType: driver.payBasis,
        payRate: driver.rate,
        loads: driverLoadsList.map(l => l.id),
        loadCount,
        hours,
        miles,
        grossPay,
      };
    });
}

/**
 * Create a draft payroll run
 */
export function createPayrollRun({ dateRange, lines }) {
  const now = new Date();
  return {
    id: generateId('PR'),
    dateRange: {
      start: dateRange.start instanceof Date ? dateRange.start.toISOString() : dateRange.start,
      end: dateRange.end instanceof Date ? dateRange.end.toISOString() : dateRange.end,
    },
    lines,
    status: 'Draft',
    totalGross: lines.reduce((sum, l) => sum + l.grossPay, 0),
    driverCount: lines.length,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

/**
 * Finalize a payroll run
 */
export function finalizePayrollRun(run) {
  if (run.status !== 'Draft') {
    throw new Error('Can only finalize Draft payroll runs');
  }

  return {
    ...run,
    status: 'Finalized',
    finalizedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Get payroll statistics
 * Tests expect totalGross to include ALL runs (both finalized and draft)
 * totalDriversPaid counts drivers from ALL runs (uses driverCount per run, falls back to lines.length)
 */
export function getPayrollStats(payrollRuns) {
  // Sum driverCount from all runs (each line is a driver)
  // Fall back to lines.length if driverCount not present (for backward compat)
  const totalDriversPaid = payrollRuns.reduce((sum, r) => sum + (r.driverCount || r.lines?.length || 0), 0);

  return {
    totalRuns: payrollRuns.length,
    finalizedRuns: payrollRuns.filter(r => r.status === 'Finalized').length,
    draftRuns: payrollRuns.filter(r => r.status === 'Draft').length,
    totalGross: payrollRuns.reduce((sum, r) => sum + (r.totalGross || 0), 0),
    totalDriversPaid,
  };
}

/**
 * Check if a load is already paid in a finalized payroll
 */
export function isLoadPaid(loadId, payrollRuns) {
  return payrollRuns.some(run =>
    run.status === 'Finalized' &&
    run.lines.some(line => line.loads.includes(loadId))
  );
}