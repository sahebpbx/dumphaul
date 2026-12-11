import { describe, it, expect } from 'vitest';
import {
  validateRequired,
  validateMin,
  validateMax,
  validatePositiveNumber,
  validateInteger,
  validateEmail,
  validatePhone,
  validateDate,
  validateFutureDate,
  validatePastDate,
  validateUnique,
  validatePlate,
  validateUnitNo,
  validateVIN,
  validateLicenseClass,
  validateExpiryDate,
  validateAll,
  validateForm,
  validateTruck,
  validateTrailer,
  validateClient,
  validateDriver,
  validateVendor,
  validateLoad,
  validatePurchase,
  validateInvoice,
  validatePayrollRun,
} from './validators.js';

describe('Validators', () => {
  describe('validateRequired', () => {
    it('returns error for null/undefined/empty', () => {
      expect(validateRequired(null, 'Name')).toBe('Name is required');
      expect(validateRequired(undefined, 'Name')).toBe('Name is required');
      expect(validateRequired('', 'Name')).toBe('Name is required');
      expect(validateRequired('   ', 'Name')).toBe('Name is required');
    });

    it('returns null for valid values', () => {
      expect(validateRequired('test', 'Name')).toBeNull();
      expect(validateRequired(0, 'Count')).toBeNull();
      expect(validateRequired(false, 'Flag')).toBeNull();
    });
  });

  describe('validateMin/Max', () => {
    it('validates minimum', () => {
      expect(validateMin(5, 10, 'Age')).toBe('Age must be at least 10');
      expect(validateMin(10, 10, 'Age')).toBeNull();
      expect(validateMin(15, 10, 'Age')).toBeNull();
    });

    it('validates maximum', () => {
      expect(validateMax(15, 10, 'Age')).toBe('Age must be at most 10');
      expect(validateMax(10, 10, 'Age')).toBeNull();
      expect(validateMax(5, 10, 'Age')).toBeNull();
    });
  });

  describe('validatePositiveNumber', () => {
    it('requires positive number', () => {
      expect(validatePositiveNumber(0, 'Amount')).toBe('Amount must be a positive number');
      expect(validatePositiveNumber(-5, 'Amount')).toBe('Amount must be a positive number');
      expect(validatePositiveNumber('abc', 'Amount')).toBe('Amount must be a positive number');
      expect(validatePositiveNumber(5, 'Amount')).toBeNull();
      expect(validatePositiveNumber('5', 'Amount')).toBeNull();
    });
  });

  describe('validateInteger', () => {
    it('requires whole number', () => {
      expect(validateInteger(5.5, 'Count')).toBe('Count must be a whole number');
      expect(validateInteger(5, 'Count')).toBeNull();
      expect(validateInteger('5', 'Count')).toBeNull();
    });
  });

  describe('validateEmail', () => {
    it('validates email format', () => {
      expect(validateEmail('test@example.com')).toBeNull();
      expect(validateEmail('invalid')).toBe('Invalid email address');
      expect(validateEmail('test@')).toBe('Invalid email address');
      expect(validateEmail('')).toBeNull(); // Optional
      expect(validateEmail(null)).toBeNull(); // Optional
    });
  });

  describe('validatePhone', () => {
    it('validates phone format', () => {
      expect(validatePhone('5551234567')).toBeNull();
      expect(validatePhone('(555) 123-4567')).toBeNull();
      expect(validatePhone('123')).toBe('Phone number must be at least 10 digits');
      expect(validatePhone('')).toBeNull(); // Optional
    });
  });

  describe('validateDate', () => {
    it('validates date', () => {
      expect(validateDate('2026-12-10')).toBeNull();
      expect(validateDate('invalid')).toBe('Invalid Date');
      expect(validateDate('')).toBe('Date is required');
    });
  });

  describe('validateFutureDate', () => {
    it('requires future date', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      expect(validateFutureDate(yesterday.toISOString(), 'Date')).toBe('Date cannot be in the past');
      expect(validateFutureDate(tomorrow.toISOString(), 'Date')).toBeNull();
    });
  });

  describe('validatePastDate', () => {
    it('requires past date', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      expect(validatePastDate(tomorrow.toISOString(), 'Date')).toBe('Date cannot be in the future');
      expect(validatePastDate(yesterday.toISOString(), 'Date')).toBeNull();
    });
  });

  describe('validateUnique', () => {
    it('checks uniqueness', () => {
      expect(validateUnique('test', ['a', 'b'], 'Name')).toBeNull();
      expect(validateUnique('a', ['a', 'b'], 'Name')).toBe('Name already exists');
      expect(validateUnique('a', ['a', 'b'], 'Name', 'a')).toBeNull(); // Exclude current
    });
  });

  describe('validatePlate', () => {
    it('validates plate format', () => {
      expect(validatePlate('ABC123', [])).toBeNull();
      expect(validatePlate('ABC-123', [])).toBeNull();
      expect(validatePlate('A', [])).toBe('Plate must be 2-8 alphanumeric characters');
      expect(validatePlate('ABC123', ['ABC123'])).toBe('Plate already exists');
    });
  });

  describe('validateUnitNo', () => {
    it('validates unit number', () => {
      expect(validateUnitNo('TRK-101', [])).toBeNull();
      expect(validateUnitNo('TRK-101', ['TRK-101'])).toBe('Unit number already exists');
    });
  });

  describe('validateVIN', () => {
    it('validates VIN', () => {
      expect(validateVIN('1HGBH41JXMN109186')).toBeNull();
      expect(validateVIN('123')).toBe('VIN must be 17 characters');
      expect(validateVIN('1HGBH41JXMN10918I')).toBe('Invalid VIN format');
      expect(validateVIN('')).toBeNull(); // Optional
    });
  });

  describe('validateLicenseClass', () => {
    it('validates license class', () => {
      expect(validateLicenseClass('AZ')).toBeNull();
      expect(validateLicenseClass('DZ')).toBeNull();
      expect(validateLicenseClass('G')).toBeNull();
      expect(validateLicenseClass('INVALID')).toBe('Invalid license class');
      expect(validateLicenseClass('')).toBe('License class is required');
    });
  });

  describe('validateExpiryDate', () => {
    it('validates expiry not in past', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      expect(validateExpiryDate(yesterday.toISOString(), 'License')).toBe('License has expired');
      expect(validateExpiryDate(tomorrow.toISOString(), 'License')).toBeNull();
    });
  });

  describe('validateAll', () => {
    it('runs all validators', () => {
      const validator = validateAll(validateRequired, validateMin(5));
      expect(validator('')).toBe('Field is required');
      expect(validator('ab')).toBe('Field must be at least 5');
      expect(validator('abcde')).toBeNull();
    });
  });

  describe('validateForm', () => {
    it('validates entire form', () => {
      const result = validateForm({ name: '', email: 'invalid' }, {
        name: [validateRequired],
        email: [validateEmail],
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.name).toBe('name is required');
      expect(result.errors.email).toBe('Invalid email address');
    });
  });

  describe('Entity validators', () => {
    const existingTrucks = [{ id: '1', unitNo: '101', plate: 'ABC-123', vin: '1HGBH41JXMN109186', capacityTons: 20 }];
    const existingTrailers = [{ id: '1', unitNo: '201', plate: 'DEF-456', capacityTons: 15 }];
    const existingClients = [{ id: '1', name: 'Acme', email: 'a@b.com' }];
    const existingDrivers = [{ id: '1', name: 'John', licenseClass: 'AZ', licenseExpiry: '2027-01-01' }];
    const existingVendors = [{ id: '1', name: 'Vendor Co' }];
    const existingLoads = [{ id: '1', loadNo: 'HF-000001' }];
    const existingPurchases = [{ id: '1' }];
    const existingInvoices = [{ id: '1', invoiceNo: 'INV-00001' }];
    const existingPayrollRuns = [{ id: '1' }];

    it('validateTruck', () => {
      expect(validateTruck({ unitNo: '102', plate: 'NEW-123', vin: '1HGBH41JXMN109187', capacityTons: 25 }, existingTrucks)).toEqual({});
      expect(validateTruck({ unitNo: '101', plate: 'NEW-123', vin: '1HGBH41JXMN109187', capacityTons: 25 }, existingTrucks)).not.toEqual({});
      expect(validateTruck({ unitNo: '102', plate: 'ABC-123', vin: '1HGBH41JXMN109187', capacityTons: 25 }, existingTrucks)).not.toEqual({});
    });

    it('validateTrailer', () => {
      expect(validateTrailer({ unitNo: '202', plate: 'NEW-456', capacityTons: 15 }, existingTrailers)).toEqual({});
      expect(validateTrailer({ unitNo: '201', plate: 'NEW-456', capacityTons: 15 }, existingTrailers)).not.toEqual({});
    });

    it('validateClient', () => {
      expect(validateClient({ name: 'New Client', email: 'new@test.com', phone: '5551234567' }, existingClients)).toEqual({});
      expect(validateClient({ name: 'Acme' }, existingClients)).not.toEqual({});
      expect(validateClient({ name: 'Test', email: 'invalid' }, existingClients)).not.toEqual({});
    });

    it('validateDriver', () => {
      expect(validateDriver({ name: 'New Driver', licenseClass: 'DZ', licenseExpiry: '2027-01-01', medicalExpiry: '2027-01-01' }, existingDrivers)).toEqual({});
expect(validateDriver({ name: 'New Driver', licenseClass: 'DZ' }, existingDrivers)).toEqual({});
      expect(validateDriver({ name: 'New Driver', licenseClass: 'INVALID' }, existingDrivers)).not.toEqual({});
    });

    it('validateVendor', () => {
      expect(validateVendor({ name: 'New Vendor' }, existingVendors)).toEqual({});
      expect(validateVendor({ name: 'Vendor Co' }, existingVendors)).not.toEqual({});
    });

    it('validateLoad', () => {
      expect(validateLoad({ clientId: '1', truckId: '1', driverId: '1', pickupDateTime: '2026-12-15', billingBasis: 'per_load', rate: 5000 }, existingLoads)).toEqual({});
      expect(validateLoad({ clientId: '', truckId: '1', driverId: '1', pickupDateTime: '2026-12-15', billingBasis: 'per_load', rate: 5000 }, existingLoads)).not.toEqual({});
      expect(validateLoad({ clientId: '1', truckId: '1', driverId: '1', pickupDateTime: '2026-12-15', billingBasis: 'per_load', rate: -100 }, existingLoads)).not.toEqual({});
    });

    it('validatePurchase', () => {
      expect(validatePurchase({ vendorId: '1', date: '2026-12-10', amount: 10000, category: 'Fuel' }, existingPurchases)).toEqual({});
      expect(validatePurchase({ vendorId: '', date: '2026-12-10', amount: 10000, category: 'Fuel' }, existingPurchases)).not.toEqual({});
    });

    it('validateInvoice', () => {
      expect(validateInvoice({ clientId: '1', date: '2026-12-10', dueDate: '2026-12-20', items: [{ amount: 10000 }] }, existingInvoices)).toEqual({});
      expect(validateInvoice({ clientId: '', date: '2026-12-10', dueDate: '2026-12-20', items: [] }, existingInvoices)).not.toEqual({});
    });

    it('validatePayrollRun', () => {
      expect(validatePayrollRun({ dateRange: { start: '2026-12-01', end: '2026-12-07' }, lines: [{ driverId: '1', grossPay: 50000 }], status: 'Draft' }, existingPayrollRuns)).toEqual({});
      expect(validatePayrollRun({ dateRange: { start: '', end: '' }, lines: [], status: 'Draft' }, existingPayrollRuns)).not.toEqual({});
    });
  });
});