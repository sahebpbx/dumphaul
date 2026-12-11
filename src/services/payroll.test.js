import { describe, it, expect } from 'vitest';
import { getPayableLoads, calculatePayrollLines, createPayrollRun, finalizePayrollRun, getPayrollStats, isLoadPaid } from './payroll.js';

describe('Payroll Service', () => {
  const mockLoads = [
    { id: 'LOD-1', driverId: 'DRV-1', amount: 50000, status: 'Completed', payrollId: null, archived: false, driver: { id: 'DRV-1', payBasis: 'hour', hourlyRate: 2500, hours: 8 } },
    { id: 'LOD-2', driverId: 'DRV-1', amount: 75000, status: 'Completed', payrollId: null, archived: false, driver: { id: 'DRV-1', payBasis: 'hour', hourlyRate: 2500, hours: 6 } },
    { id: 'LOD-3', driverId: 'DRV-2', amount: 30000, status: 'Completed', payrollId: 'PAY-1', archived: false, driver: { id: 'DRV-2', payBasis: 'mile', mileageRate: 150, miles: 200 } },
    { id: 'LOD-4', driverId: 'DRV-3', amount: 20000, status: 'WIP', payrollId: null, archived: false, driver: { id: 'DRV-3', payBasis: 'load', perLoadRate: 5000 } },
  ];

  const mockDrivers = [
    { id: 'DRV-1', name: 'John Driver', payBasis: 'hour', hourlyRate: 2500, overtimeMultiplier: 1.5, overtimeThreshold: 40, archived: false },
    { id: 'DRV-2', name: 'Jane Driver', payBasis: 'mile', mileageRate: 150, archived: false },
    { id: 'DRV-3', name: 'Bob Driver', payBasis: 'load', perLoadRate: 5000, archived: false },
  ];

  const mockPayrollRuns = [
    { id: 'PAY-1', dateRange: { start: '2026-12-01', end: '2026-12-07' }, lines: [{ driverId: 'DRV-2', loads: ['LOD-3'], grossPay: 30000 }], status: 'Finalized', archived: false },
  ];

  describe('getPayableLoads', () => {
    it('returns completed loads without payroll in date range', () => {
      const result = getPayableLoads(mockLoads, mockPayrollRuns, { start: '2026-12-01', end: '2026-12-31' });
      expect(result).toHaveLength(2);
      expect(result.map(l => l.id)).toEqual(['LOD-1', 'LOD-2']);
    });

    it('excludes loads already in payroll', () => {
      const result = getPayableLoads(mockLoads, mockPayrollRuns, { start: '2026-12-01', end: '2026-12-31' });
      expect(result.find(l => l.id === 'LOD-3')).toBeUndefined();
    });

    it('excludes non-completed loads', () => {
      const result = getPayableLoads(mockLoads, mockPayrollRuns, { start: '2026-12-01', end: '2026-12-31' });
      expect(result.find(l => l.id === 'LOD-4')).toBeUndefined();
    });
  });

  describe('calculatePayrollLines', () => {
    it('calculates hourly pay with overtime', () => {
      const loads = [
        { ...mockLoads[0], hours: 25 },
        { ...mockLoads[1], hours: 20 },
      ];
      const lines = calculatePayrollLines(mockDrivers, loads);

      const driver1Line = lines.find(l => l.driverId === 'DRV-1');
      expect(driver1Line).toBeDefined();
      // 25 + 20 = 45 hours, 40 regular + 5 OT at 1.5x
      // 40 * 2500 + 5 * 2500 * 1.5 = 100000 + 18750 = 118750
      expect(driver1Line.grossPay).toBe(118750);
      expect(driver1Line.loads).toEqual(['LOD-1', 'LOD-2']);
    });

    it('calculates mileage pay', () => {
      const loads = [{ ...mockLoads[2], miles: 200 }];
      const lines = calculatePayrollLines(mockDrivers, loads);

      const driver2Line = lines.find(l => l.driverId === 'DRV-2');
      expect(driver2Line.grossPay).toBe(30000); // 200 * 150
    });

    it('calculates per-load pay', () => {
      const loads = [{ ...mockLoads[3], status: 'Completed' }];
      const lines = calculatePayrollLines(mockDrivers, loads);

      const driver3Line = lines.find(l => l.driverId === 'DRV-3');
      expect(driver3Line.grossPay).toBe(5000);
    });

    it('groups by driver', () => {
      const loads = [mockLoads[0], mockLoads[1]];
      const lines = calculatePayrollLines(mockDrivers, loads);
      expect(lines).toHaveLength(1);
      expect(lines[0].driverId).toBe('DRV-1');
    });
  });

  describe('createPayrollRun', () => {
    it('creates payroll run with lines', () => {
      const loads = [mockLoads[0], mockLoads[1]];
      const dateRange = { start: '2026-12-01', end: '2026-12-07' };

      const run = createPayrollRun({ dateRange, lines: calculatePayrollLines(mockDrivers, loads) });

      expect(run.id).toBeDefined();
      expect(run.dateRange).toEqual(dateRange);
      expect(run.lines).toHaveLength(1);
      expect(run.status).toBe('Draft');
      expect(run.totalGross).toBeGreaterThan(0);
    });
  });

  describe('finalizePayrollRun', () => {
    it('marks run as finalized', () => {
      const run = { id: 'PAY-2', status: 'Draft', lines: [] };
      const result = finalizePayrollRun(run);
      expect(result.status).toBe('Finalized');
      expect(result.finalizedAt).toBeDefined();
    });
  });

  describe('getPayrollStats', () => {
    it('calculates stats correctly', () => {
      const runs = [
        { status: 'Finalized', totalGross: 100000, lines: [{ grossPay: 50000 }, { grossPay: 50000 }], archived: false },
        { status: 'Draft', totalGross: 50000, lines: [{ grossPay: 50000 }], archived: false },
      ];

      const stats = getPayrollStats(runs);
      expect(stats.totalRuns).toBe(2);
      expect(stats.finalizedRuns).toBe(1);
      expect(stats.totalGross).toBe(150000);
      expect(stats.totalDriversPaid).toBe(3);
    });
  });

  describe('isLoadPaid', () => {
    it('returns true for load in finalized payroll', () => {
      const runs = [{ id: 'PAY-1', status: 'Finalized', lines: [{ loads: ['LOD-3'] }] }];
      expect(isLoadPaid('LOD-3', runs)).toBe(true);
    });

    it('returns false for load not in payroll', () => {
      const runs = [{ id: 'PAY-1', status: 'Finalized', lines: [{ loads: ['LOD-3'] }] }];
      expect(isLoadPaid('LOD-1', runs)).toBe(false);
    });

    it('returns false for load in draft payroll', () => {
      const runs = [{ id: 'PAY-2', status: 'Draft', lines: [{ loads: ['LOD-1'] }] }];
      expect(isLoadPaid('LOD-1', runs)).toBe(false);
    });
  });
});