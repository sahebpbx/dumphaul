import { describe, it, expect } from 'vitest';
import {
  toCents,
  fromCents,
  calcLoadAmount,
  calcTax,
  calcInvoiceTotals,
  calcDriverPay,
  formatCents,
} from './math.js';

describe('Money Math (cents-based)', () => {
  describe('toCents', () => {
    it('converts dollars to cents', () => {
      expect(toCents(100)).toBe(10000);
      expect(toCents(100.50)).toBe(10050);
      expect(toCents('100.50')).toBe(10050);
      expect(toCents(0)).toBe(0);
      expect(toCents(-50)).toBe(-5000);
    });

    it('handles edge cases', () => {
      expect(toCents(null)).toBe(0);
      expect(toCents(undefined)).toBe(0);
      expect(toCents(NaN)).toBe(0);
      expect(toCents('invalid')).toBe(0);
    });
  });

  describe('fromCents', () => {
    it('converts cents to dollars', () => {
      expect(fromCents(10000)).toBe(100);
      expect(fromCents(10050)).toBe(100.5);
      expect(fromCents(0)).toBe(0);
      expect(fromCents(-5000)).toBe(-50);
    });
  });

  describe('calcLoadAmount', () => {
    it('calculates per-load billing', () => {
      expect(calcLoadAmount({ billingBasis: 'per_load', rate: 5000 })).toBe(5000);
      expect(calcLoadAmount({ billingBasis: 'per_load', rate: 5000, weightTons: 10 })).toBe(5000);
    });

    it('calculates per-ton billing', () => {
      expect(calcLoadAmount({ billingBasis: 'per_ton', rate: 2000, weightTons: 15 })).toBe(30000);
      expect(calcLoadAmount({ billingBasis: 'per_ton', rate: 1500, weightTons: 10.5 })).toBe(15750);
    });

    it('calculates per-hour billing', () => {
      expect(calcLoadAmount({ billingBasis: 'per_hour', rate: 20000, hours: 8 })).toBe(160000);
      expect(calcLoadAmount({ billingBasis: 'per_hour', rate: 15000, hours: 4.5 })).toBe(67500);
    });

    it('defaults to per_load for unknown basis', () => {
      expect(calcLoadAmount({ billingBasis: 'unknown', rate: 1000 })).toBe(1000);
    });

    it('handles zero/negative values', () => {
      expect(calcLoadAmount({ billingBasis: 'per_ton', rate: 2000, weightTons: 0 })).toBe(0);
      expect(calcLoadAmount({ billingBasis: 'per_hour', rate: 20000, hours: 0 })).toBe(0);
    });
  });

  describe('calcTax', () => {
    it('calculates GST (5%)', () => {
      expect(calcTax(10000, 5)).toBe(500); // $100 * 5% = $5
      expect(calcTax(10000, 5, 'gst')).toBe(500);
    });

    it('calculates HST (13%)', () => {
      expect(calcTax(10000, 13)).toBe(1300);
      expect(calcTax(10000, 13, 'hst')).toBe(1300);
    });

    it('calculates PST (7%)', () => {
      expect(calcTax(10000, 7)).toBe(700);
    });

    it('calculates GST+PST', () => {
      expect(calcTax(10000, 5, 'gst+pst', 7)).toBe(1200); // 5% + 7% = 12%
    });

    it('handles zero rate', () => {
      expect(calcTax(10000, 0)).toBe(0);
    });
  });

  describe('calcInvoiceTotals', () => {
    it('calculates subtotal, tax, total for multiple items', () => {
      const items = [
        { amount: 10000, taxable: true },
        { amount: 20000, taxable: true },
        { amount: 5000, taxable: false },
      ];
      const result = calcInvoiceTotals(items, 13); // 13% HST
      expect(result.subtotal).toBe(35000);
      expect(result.tax).toBe(3900); // (10000 + 20000) * 13% = 3900
      expect(result.total).toBe(38900);
    });

    it('handles all non-taxable items', () => {
      const items = [
        { amount: 10000, taxable: false },
        { amount: 20000, taxable: false },
      ];
      const result = calcInvoiceTotals(items, 13);
      expect(result.subtotal).toBe(30000);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(30000);
    });

    it('handles empty items', () => {
      const result = calcInvoiceTotals([], 13);
      expect(result.subtotal).toBe(0);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(0);
    });
  });

  describe('calcDriverPay', () => {
    it('calculates per-hour pay', () => {
      expect(calcDriverPay({ payBasis: 'hour', rate: 2500, hours: 40 })).toBe(100000);
      expect(calcDriverPay({ payBasis: 'hour', rate: 3000, hours: 35.5 })).toBe(106500);
    });

    it('calculates per-mile pay', () => {
      expect(calcDriverPay({ payBasis: 'mile', rate: 150, miles: 500 })).toBe(75000);
      expect(calcDriverPay({ payBasis: 'mile', rate: 200, miles: 300 })).toBe(60000);
    });

    it('calculates per-load pay', () => {
      expect(calcDriverPay({ payBasis: 'load', rate: 5000 })).toBe(5000);
      expect(calcDriverPay({ payBasis: 'load', rate: 7500, loads: 3 })).toBe(22500);
    });

    it('defaults to per-load for unknown basis', () => {
      expect(calcDriverPay({ payBasis: 'unknown', rate: 1000 })).toBe(1000);
    });
  });

  describe('formatCents', () => {
    it('formats cents as currency string', () => {
      expect(formatCents(10000)).toBe('$100.00');
      expect(formatCents(10050)).toBe('$100.50');
      expect(formatCents(0)).toBe('$0.00');
      expect(formatCents(-5000)).toBe('-$50.00');
    });
  });
});