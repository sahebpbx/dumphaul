/**
 * Formatting utilities for currency, dates, numbers
 * All money stored as integer cents internally
 */

// Currency formatting
export const CURRENCY_LOCALE = 'en-CA';
export const CURRENCY_CODE = 'CAD';

export function formatCurrency(cents, options = {}) {
  const {
    locale = CURRENCY_LOCALE,
    currency = CURRENCY_CODE,
    showSymbol = true,
    compact = false,
  } = options;

  if (cents === null || cents === undefined || isNaN(cents)) {
    return showSymbol ? '$0.00' : '0.00';
  }

  const dollars = cents / 100;

  if (compact && Math.abs(dollars) >= 1000) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(dollars);
  }

  return new Intl.NumberFormat(locale, {
    style: showSymbol ? 'currency' : 'decimal',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function formatCurrencyShort(cents) {
  return formatCurrency(cents, { compact: true });
}

// Parse currency string to cents
export function parseCurrency(str) {
  if (!str) return 0;
  const cleaned = String(str).replace(/[$,]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.round(num * 100);
}

// Date formatting
export function formatDate(date, options = {}) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';

  const {
    format = 'short', // 'short' | 'long' | 'dateOnly' | 'timeOnly' | 'datetime'
    locale = CURRENCY_LOCALE,
  } = options;

  switch (format) {
    case 'short':
      return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
    case 'long':
      return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', year: 'numeric' }).format(d);
    case 'dateOnly':
      return new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    case 'timeOnly':
      return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
    case 'datetime':
      return new Intl.DateTimeFormat(locale, {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true,
      }).format(d);
    case 'iso':
      return d.toISOString().split('T')[0];
    default:
      return d.toLocaleDateString(locale);
  }
}

export function formatDateTime(date, options = {}) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';

  const {
    locale = CURRENCY_LOCALE,
  } = options;

  return new Intl.DateTimeFormat(locale, {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(d);
}

export function formatRelativeTime(date) {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diffMs = d - now;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 0 && diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays < 0 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
  return formatDate(d, { format: 'short' });
}

// Number formatting
export function formatNumber(num, decimals = 0) {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return new Intl.NumberFormat(CURRENCY_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatWeight(tons) {
  return formatNumber(tons, 2) + ' t';
}

export function formatVolume(yd3) {
  return formatNumber(yd3, 1) + ' yd³';
}

// Phone formatting
export function formatPhone(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  if (cleaned.length === 11 && cleaned[0] === '1') {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}

// Initials for avatars
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Load number formatting
export function formatLoadNumber(prefix, number) {
  return `${prefix}${String(number).padStart(6, '0')}`;
}

// Invoice number formatting
export function formatInvoiceNumber(prefix, number) {
  return `${prefix}${String(number).padStart(5, '0')}`;
}

// Payroll number formatting
export function formatPayrollNumber(prefix, number) {
  return `${prefix}${String(number).padStart(4, '0')}`;
}