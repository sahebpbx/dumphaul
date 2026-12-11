import { describe, it, expect, vi } from 'vitest';
import { getExpiryStatus, getExpiryBadgeVariant, getExpiryLabel, getAllExpiringItems, getExpiryCounts, getExpiringDriverItems } from './expiry.js';

describe('Expiry Service', () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const in15Days = new Date(today);
  in15Days.setDate(in15Days.getDate() + 15);

  const in45Days = new Date(today);
  in45Days.setDate(in45Days.getDate() + 45);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  describe('getExpiryStatus', () => {
    it('returns expired for past dates', () => {
      expect(getExpiryStatus(yesterday)).toBe('expired');
      expect(getExpiryStatus('2020-01-01')).toBe('expired');
    });

    it('returns expiring for dates within window', () => {
      expect(getExpiryStatus(tomorrow)).toBe('expiring');
      expect(getExpiryStatus(in15Days)).toBe('expiring');
    });

    it('returns valid for future dates beyond window', () => {
      expect(getExpiryStatus(in45Days)).toBe('valid');
    });

    it('returns valid for null/undefined', () => {
      expect(getExpiryStatus(null)).toBe('valid');
      expect(getExpiryStatus(undefined)).toBe('valid');
    });
  });

  describe('getExpiryBadgeVariant', () => {
    it('returns danger for expired', () => {
      expect(getExpiryBadgeVariant(yesterday)).toBe('danger');
    });

    it('returns warning for expiring', () => {
      expect(getExpiryBadgeVariant(tomorrow)).toBe('warning');
      expect(getExpiryBadgeVariant(in15Days)).toBe('warning');
    });

    it('returns success for valid', () => {
      expect(getExpiryBadgeVariant(in45Days)).toBe('success');
      expect(getExpiryBadgeVariant(null)).toBe('success');
    });
  });

  describe('getExpiryLabel', () => {
    it('returns formatted label for expired', () => {
      const label = getExpiryLabel(yesterday);
      expect(label).toContain('Expired');
    });

    it('returns formatted label for expiring', () => {
      const label = getExpiryLabel(tomorrow);
      expect(label).toContain('Expires in 1 day');
    });

    it('returns formatted label for valid', () => {
      const label = getExpiryLabel(in45Days);
      expect(label).toContain('Valid until');
    });

    it('returns "Not set" for null', () => {
      expect(getExpiryLabel(null)).toBe('Not set');
    });
  });

  describe('getAllExpiringItems', () => {
    const trucks = [
      { id: 'TRK-1', unitNo: '101', plate: 'ABC-123', insuranceExpiry: tomorrow, inspectionExpiry: in45Days, archived: false },
      { id: 'TRK-2', unitNo: '102', plate: 'DEF-456', insuranceExpiry: yesterday, inspectionExpiry: in15Days, archived: false },
      { id: 'TRK-3', unitNo: '103', plate: 'GHI-789', insuranceExpiry: in45Days, inspectionExpiry: in45Days, archived: true },
    ];

    const trailers = [
      { id: 'TRL-1', unitNo: '201', plate: 'JKL-123', inspectionExpiry: tomorrow, archived: false },
      { id: 'TRL-2', unitNo: '202', plate: 'MNO-456', inspectionExpiry: in45Days, archived: false },
    ];

    const drivers = [
      { id: 'DRV-1', name: 'John Driver', licenseExpiry: in15Days, medicalExpiry: in45Days, archived: false },
      { id: 'DRV-2', name: 'Jane Driver', licenseExpiry: yesterday, medicalExpiry: in15Days, archived: false },
      { id: 'DRV-3', name: 'Bob Driver', licenseExpiry: in45Days, medicalExpiry: in45Days, archived: true },
    ];

    it('collects all expiring items', () => {
      const items = getAllExpiringItems(trucks, trailers, drivers);

      // Should include: TRK-1 insurance (expiring), TRK-2 insurance (expired), TRK-2 inspection (expiring)
      // TRL-1 inspection (expiring), DRV-1 license (expiring), DRV-2 license (expired), DRV-2 medical (expiring)
      expect(items.length).toBe(7);
    });

    it('excludes archived items', () => {
      const items = getAllExpiringItems(trucks, trailers, drivers);
      const archivedItems = items.filter(i => i.id === 'TRK-3' || i.id === 'DRV-3');
      expect(archivedItems).toHaveLength(0);
    });

    it('sorts expired first, then by date', () => {
      const items = getAllExpiringItems(trucks, trailers, drivers);
      const expiredItems = items.filter(i => i.status === 'expired');
      const expiringItems = items.filter(i => i.status === 'expiring');

      expect(expiredItems.length).toBeGreaterThan(0);
      expect(expiringItems.length).toBeGreaterThan(0);

      // First items should be expired
      expect(items[0].status).toBe('expired');
    });
  });

  describe('getExpiryCounts', () => {
    const trucks = [{ id: 'TRK-1', insuranceExpiry: tomorrow, inspectionExpiry: yesterday, archived: false }];
    const trailers = [{ id: 'TRL-1', inspectionExpiry: in15Days, archived: false }];
    const drivers = [{ id: 'DRV-1', licenseExpiry: in45Days, medicalExpiry: tomorrow, archived: false }];

    it('returns correct counts', () => {
      const counts = getExpiryCounts(trucks, trailers, drivers);
      expect(counts.expired).toBe(1); // TRK-1 inspection
      expect(counts.expiring).toBe(3); // TRK-1 insurance, TRL-1 inspection, DRV-1 medical
      expect(counts.total).toBe(4);
    });
  });

  describe('getExpiringDriverItems', () => {
    it('returns driver expiries', () => {
      const driver = { id: 'DRV-1', name: 'John', licenseExpiry: tomorrow, medicalExpiry: in15Days, archived: false };
      const items = getExpiringDriverItems(driver);
      expect(items).toHaveLength(2);
      expect(items[0].field).toBe('License');
      expect(items[1].field).toBe('Medical');
    });

    it('returns empty for archived driver', () => {
      const driver = { id: 'DRV-1', licenseExpiry: tomorrow, archived: true };
      expect(getExpiringDriverItems(driver)).toHaveLength(0);
    });

    it('returns empty for null driver', () => {
      expect(getExpiringDriverItems(null)).toHaveLength(0);
    });
  });
});