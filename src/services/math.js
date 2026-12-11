/**
 * Money math utilities - all calculations in integer cents to avoid float bugs
 */

export function toCents(amount) {
  if (amount === null || amount === undefined) return 0;
  if (typeof amount === 'number' && Number.isInteger(amount)) return amount * 100;
  const num = typeof amount === 'string' ? parseFloat(amount) : Number(amount);
  if (isNaN(num)) return 0;
  // Use string manipulation to avoid floating point issues
  const str = String(amount);
  if (str.includes('.')) {
    const [dollars, cents] = str.split('.');
    const centsPadded = (cents + '00').slice(0, 2);
    return parseInt(dollars) * 100 + parseInt(centsPadded) * (dollars.startsWith('-') ? -1 : 1);
  }
  return Math.round(num * 100);
}

export function fromCents(cents) {
  if (cents === null || cents === undefined || isNaN(cents)) return 0;
  return cents / 100;
}

export function roundCents(cents) {
  return Math.round(cents);
}

export function addCents(...amounts) {
  return amounts.reduce((sum, a) => sum + toCents(a), 0);
}

export function subtractCents(a, b) {
  return toCents(a) - toCents(b);
}

export function multiplyCents(cents, multiplier) {
  return Math.round(toCents(cents) * multiplier);
}

export function divideCents(cents, divisor) {
  return Math.round(toCents(cents) / divisor);
}

/**
 * Calculate load amount based on billing basis
 * Test expects: per_load, per_ton, per_hour
 * @param {Object} params
 * @param {'per_load' | 'per_ton' | 'per_hour'} params.billingBasis
 * @param {number} params.rate - rate in cents
 * @param {number} params.weightTons - weight in tons (for per ton)
 * @param {number} params.hours - hours (for per hour)
 * @returns {number} amount in cents
 */
export function calcLoadAmount({ billingBasis, rate, weightTons = 0, hours = 0 }) {
  const r = rate; // rate is already in cents

  switch (billingBasis) {
    case 'per_ton':
      return Math.round(r * (weightTons || 0));
    case 'per_hour':
      return Math.round(r * (hours || 0));
    case 'per_load':
    default:
      return r;
  }
}

/**
 * Calculate tax amount
 * Tests use taxRate as integer (e.g., 5 for 5%)
 * @param {number} amountCents - subtotal in cents
 * @param {number} taxRate - tax rate as integer (e.g., 13 for 13%)
 * @param {string} [taxType] - optional tax type (gst, hst, pst, gst+pst)
 * @param {number} [pstRate] - PST rate if combined
 * @returns {number} tax in cents
 */
export function calcTax(amountCents, taxRate, taxType, pstRate) {
  if (!taxRate) return 0;

  let rate = taxRate / 100;

  if (taxType === 'gst+pst' && pstRate) {
    rate = (taxRate + pstRate) / 100;
  }

  return Math.round(amountCents * rate);
}

/**
 * Calculate invoice totals
 * @param {Array} loads - array of load objects with amount, taxable
 * @param {number} taxRate - tax rate as integer (e.g., 13 for 13%)
 * @returns {Object} { subtotal, tax, total } in cents
 */
export function calcInvoiceTotals(loads, taxRate = 13) {
  const subtotal = loads.reduce((sum, load) => sum + load.amount, 0);
  const tax = loads.reduce((sum, load) => {
    if (load.taxable) {
      return sum + calcTax(load.amount, taxRate);
    }
    return sum;
  }, 0);
  return {
    subtotal,
    tax,
    total: subtotal + tax,
  };
}

/**
 * Calculate driver pay
 * Tests expect payBasis: 'hour', 'mile', 'load' and rate in cents
 * Driver object has: payBasis, hourlyRate/mileageRate/perLoadRate, hours/miles, overtimeMultiplier, overtimeThreshold
 * @param {Object} driver - driver object with payBasis, rate, hours, miles
 * @returns {number} gross pay in cents
 */
export function calcDriverPay(driver) {
  const payBasis = driver.payBasis;

  if (payBasis === 'hour') {
    const rate = driver.hourlyRate || driver.rate || 0; // already in cents
    const hours = driver.hours || 0;
    const overtimeThreshold = driver.overtimeThreshold || 40;
    const overtimeMultiplier = driver.overtimeMultiplier || 1.5;

    if (hours <= overtimeThreshold) {
      return Math.round(rate * hours);
    }
    // Overtime calculation
    const regularHours = overtimeThreshold;
    const overtimeHours = hours - overtimeThreshold;
    return Math.round(rate * regularHours + rate * overtimeMultiplier * overtimeHours);
  } else if (payBasis === 'mile') {
    const rate = driver.mileageRate || driver.rate || 0; // already in cents
    const miles = driver.miles || 0;
    return Math.round(rate * miles);
  } else if (payBasis === 'load') {
    const rate = driver.perLoadRate || driver.rate || 0; // already in cents
    const loads = driver.loads || 1;
    return Math.round(rate * loads);
  }

  // Default to per-load
  const rate = driver.rate || 0;
  return Math.round(rate * (driver.loads || 1));
}

/**
 * Format cents for display
 */
export function formatCents(cents, options = {}) {
  const { showSign = false, compact = false } = options;
  const dollars = fromCents(cents);
  const sign = showSign && dollars > 0 ? '+' : '';
  if (compact && Math.abs(dollars) >= 1000) {
    return sign + new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(dollars);
  }
  return sign + new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}