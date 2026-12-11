import { describe, it, expect } from 'vitest';
import { getInvoicableLoads, generateInvoice, recordPayment, getOverdueInvoices, getInvoiceStats } from './invoicing.js';

describe('Invoicing Service', () => {
  const mockLoads = [
    { id: 'LOD-1', clientId: 'CLI-1', loadNo: 'HF-000001', amount: 50000, taxable: true, status: 'Completed', invoiceId: null, archived: false },
    { id: 'LOD-2', clientId: 'CLI-1', loadNo: 'HF-000002', amount: 75000, taxable: true, status: 'Completed', invoiceId: null, archived: false },
    { id: 'LOD-3', clientId: 'CLI-2', loadNo: 'HF-000003', amount: 30000, taxable: false, status: 'Completed', invoiceId: 'INV-1', archived: false },
    { id: 'LOD-4', clientId: 'CLI-1', loadNo: 'HF-000004', amount: 20000, taxable: true, status: 'WIP', invoiceId: null, archived: false },
  ];

  const mockClients = [
    { id: 'CLI-1', name: 'Acme Construction', email: 'billing@acme.com', address: '123 Main St', taxable: true, taxType: 'hst', taxRate: 13 },
    { id: 'CLI-2', name: 'Bob Excavation', email: 'bob@excavation.com', address: '456 Oak Ave', taxable: false },
  ];

  const mockSettings = {
    companyInfo: { name: 'HaulFlow Inc', address: '100 Haul Rd', city: 'Toronto', province: 'ON', postalCode: 'M5V 1A1', gstNumber: '123456789' },
    taxDefaults: { hstRate: 13 },
  };

  describe('getInvoicableLoads', () => {
    it('returns completed loads without invoice for a client', () => {
      const result = getInvoicableLoads(mockLoads, mockClients, 'CLI-1');
      expect(result).toHaveLength(2);
      expect(result.map(l => l.id)).toEqual(['LOD-1', 'LOD-2']);
    });

    it('returns empty for client with no completed loads', () => {
      const result = getInvoicableLoads(mockLoads, mockClients, 'CLI-2');
      expect(result).toHaveLength(0);
    });

    it('excludes WIP loads', () => {
      const result = getInvoicableLoads(mockLoads, mockClients, 'CLI-1');
      expect(result.find(l => l.id === 'LOD-4')).toBeUndefined();
    });
  });

  describe('generateInvoice', () => {
    it('creates invoice with correct totals', () => {
      const loads = [mockLoads[0], mockLoads[1]];
      const client = mockClients[0];
      const invoiceNumber = 'INV-00001';

      const invoice = generateInvoice({ client, loads, settings: mockSettings, invoiceNumber });

      expect(invoice.id).toBeDefined();
      expect(invoice.invoiceNo).toBe('INV-00001');
      expect(invoice.clientId).toBe('CLI-1');
      expect(invoice.items).toHaveLength(2);
      expect(invoice.subtotal).toBe(125000);
      expect(invoice.tax).toBe(16250); // 13% HST on taxable
      expect(invoice.total).toBe(141250);
      expect(invoice.status).toBe('Invoiced');
    });

    it('handles non-taxable client', () => {
      const loads = [mockLoads[2]];
      const client = mockClients[1];
      const invoiceNumber = 'INV-00002';

      const invoice = generateInvoice({ client, loads, settings: mockSettings, invoiceNumber });

      expect(invoice.tax).toBe(0);
      expect(invoice.total).toBe(invoice.subtotal);
    });
  });

  describe('recordPayment', () => {
    it('records payment with cheque details', () => {
      const invoice = {
        id: 'INV-1',
        invoiceNo: 'INV-00001',
        total: 100000,
        amountPaid: 0,
        status: 'Invoiced',
        payments: [],
      };

      const paymentData = {
        amount: 100000,
        method: 'cheque',
        chequeNumber: 'CHQ-12345',
        date: '2026-12-10',
        notes: 'Full payment',
      };

      const result = recordPayment(invoice, paymentData);

      expect(result.amountPaid).toBe(100000);
      expect(result.status).toBe('Paid');
      expect(result.payments).toHaveLength(1);
      expect(result.payments[0].chequeNumber).toBe('CHQ-12345');
    });

    it('records partial payment', () => {
      const invoice = {
        id: 'INV-1',
        total: 100000,
        amountPaid: 0,
        status: 'Invoiced',
        payments: [],
      };

      const result = recordPayment(invoice, { amount: 50000, method: 'cheque', chequeNumber: 'CHQ-123', date: '2026-12-10' });

      expect(result.amountPaid).toBe(50000);
      expect(result.status).toBe('Partially Paid');
    });
  });

  describe('getOverdueInvoices', () => {
    it('returns invoices past due date', () => {
      const invoices = [
        { id: 'INV-1', dueDate: '2026-12-01', status: 'Invoiced', total: 100000, amountPaid: 0, archived: false },
        { id: 'INV-2', dueDate: '2026-12-20', status: 'Invoiced', total: 50000, amountPaid: 0, archived: false },
        { id: 'INV-3', dueDate: '2026-12-01', status: 'Paid', total: 20000, amountPaid: 20000, archived: false },
      ];

      const result = getOverdueInvoices(invoices, '2026-12-10');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('INV-1');
    });
  });

  describe('getInvoiceStats', () => {
    it('calculates correct stats', () => {
      const invoices = [
        { status: 'Invoiced', total: 100000, amountPaid: 0, archived: false },
        { status: 'Invoiced', total: 50000, amountPaid: 0, archived: false },
        { status: 'Paid', total: 20000, amountPaid: 20000, archived: false },
        { status: 'Partially Paid', total: 30000, amountPaid: 10000, archived: false },
      ];

      const stats = getInvoiceStats(invoices);

      expect(stats.totalInvoices).toBe(4);
      expect(stats.totalOutstanding).toBe(170000); // 100k + 50k + 20k
      expect(stats.totalPaid).toBe(30000);
      expect(stats.overdueCount).toBe(0); // no due dates provided
    });
  });
});