/**
 * Invoicing business logic
 */

import { calcInvoiceTotals, toCents } from './math.js';
import { generateId } from '../lib/id.js';

/**
 * Get loads that can be invoiced for a client in a date range
 * Tests expect signature: getInvoicableLoads(loads, clients, clientId)
 * Must be Completed and not already invoiced
 */
export function getInvoicableLoads(loads, clients, clientId, dateRange = null) {
  if (!loads || !Array.isArray(loads)) return [];
  if (!clients || !Array.isArray(clients)) return [];

  const client = clients.find(c => c.id === clientId);
  if (!client) return [];

  return loads.filter(load => {
    if (load.archived) return false;
    if (load.clientId !== clientId) return false;
    if (load.status !== 'Completed') return false;
    if (load.invoiceId) return false; // Already invoiced

    // Optional date range filter
    if (dateRange) {
      const { start, end } = dateRange;
      const startDate = start instanceof Date ? start : new Date(start);
      const endDate = end instanceof Date ? end : new Date(end);
      endDate.setHours(23, 59, 59, 999);

      const pickupDate = load.pickupDateTime instanceof Date ? load.pickupDateTime : new Date(load.pickupDateTime);
      return pickupDate >= startDate && pickupDate <= endDate;
    }

    return true;
  });
}

/**
 * Generate an invoice from selected loads
 * Tests expect generateInvoice to use generateId import and return { subtotal, tax, total }
 */
export function generateInvoice({ client, loads, settings, invoiceNumber }) {
  if (!loads.length) {
    throw new Error('No loads to invoice');
  }

  const { subtotal, tax, total } = calcInvoiceTotals(loads, settings.taxDefaults?.hstRate || 13);

  const now = new Date();
  const dueDate = new Date(now);
  dueDate.setDate(dueDate.getDate() + (client.paymentTermsDays || 30));

  return {
    id: generateId('INV'),
    invoiceNo: invoiceNumber,
    clientId: client.id,
    clientName: client.name,
    loadIds: loads.map(l => l.id),
    items: loads.map(l => ({
      id: l.id,
      loadNo: l.loadNo,
      pickupDateTime: l.pickupDateTime,
      material: l.material,
      weightTons: l.weightTons,
      amount: l.amount,
      taxable: l.taxable,
    })),
    dateRange: {
      start: loads.reduce((min, l) => {
        const d = l.pickupDateTime instanceof Date ? l.pickupDateTime : new Date(l.pickupDateTime);
        return d < min ? d : min;
      }, new Date(loads[0].pickupDateTime)),
      end: loads.reduce((max, l) => {
        const d = l.pickupDateTime instanceof Date ? l.pickupDateTime : new Date(l.pickupDateTime);
        return d > max ? d : max;
      }, new Date(loads[0].pickupDateTime)),
    },
    subtotal,
    tax,
    total,
    issueDate: now.toISOString(),
    dueDate: dueDate.toISOString(),
    status: 'Invoiced',
    amountPaid: 0,
    payments: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

/**
 * Record payment for an invoice
 * Tests expect partial payments support
 */
export function recordPayment(invoice, paymentData) {
  if (invoice.status === 'Paid') {
    throw new Error('Invoice already paid');
  }

  if (!paymentData.chequeNumber || !paymentData.chequeNumber.trim()) {
    throw new Error('Cheque number is required');
  }

  // paymentData.amount is already in cents
  const amount = paymentData.amount;
  const newAmountPaid = (invoice.amountPaid || 0) + amount;

  let newStatus = 'Partially Paid';
  if (newAmountPaid >= invoice.total) {
    newStatus = 'Paid';
  }

  return {
    ...invoice,
    status: newStatus,
    amountPaid: newAmountPaid,
    payments: [
      ...(invoice.payments || []),
      {
        chequeNumber: paymentData.chequeNumber.trim(),
        chequeImage: paymentData.chequeImage || null,
        receivedDate: paymentData.date || new Date().toISOString(),
        amount,
        notes: paymentData.notes || '',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Get overdue invoices
 */
export function getOverdueInvoices(invoices, asOfDate) {
  if (!invoices || !Array.isArray(invoices)) return [];

  const today = asOfDate ? new Date(asOfDate) : new Date();
  today.setHours(0, 0, 0, 0);

  return invoices.filter(inv => {
    if (inv.status === 'Paid') return false;
    const dueDate = new Date(inv.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
  });
}

/**
 * Get invoice statistics
 */
export function getInvoiceStats(invoices) {
  if (!invoices || !Array.isArray(invoices)) {
    return {
      totalInvoices: 0,
      totalOutstanding: 0,
      totalPaid: 0,
      overdueCount: 0,
    };
  }

  const totalInvoices = invoices.length;
  const paid = invoices.filter(i => i.status === 'Paid');
  const partiallyPaid = invoices.filter(i => i.status === 'Partially Paid');
  const invoiced = invoices.filter(i => i.status === 'Invoiced');
  const overdue = getOverdueInvoices(invoices);

  const totalOutstanding = invoices
    .filter(i => i.status !== 'Paid')
    .reduce((sum, i) => sum + (i.total - (i.amountPaid || 0)), 0);

  const totalPaid = invoices.reduce((sum, i) => sum + (i.amountPaid || 0), 0);
  const overdueCount = overdue.length;

  return {
    totalInvoices,
    totalOutstanding,
    totalPaid,
    overdueCount,
  };
}