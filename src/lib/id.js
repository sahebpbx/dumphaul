/**
 * ID generation utilities
 */

let idCounter = 0;

export function generateId(prefix = '') {
  const timestamp = Date.now().toString(36);
  const counter = (++idCounter).toString(36).padStart(4, '0');
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}${timestamp}${counter}${random}`.toUpperCase();
}

export function generateLoadNumber(prefix, existingLoads) {
  const numbers = existingLoads
    .map(l => {
      const match = l.loadNo?.match(new RegExp(`^${prefix}(\\d+)$`));
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(n => n > 0);
  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}${String(next).padStart(6, '0')}`;
}

export function generateInvoiceNumber(prefix, existingInvoices) {
  const numbers = existingInvoices
    .map(i => {
      const match = i.invoiceNo?.match(new RegExp(`^${prefix}(\\d+)$`));
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(n => n > 0);
  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}${String(next).padStart(5, '0')}`;
}

export function generateUnitNumber(prefix, existingUnits) {
  const numbers = existingUnits
    .map(u => {
      const match = u.unitNo?.match(new RegExp(`^${prefix}-?(\\d+)$`, 'i'));
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(n => n > 0);
  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}-${String(next).padStart(3, '0')}`;
}