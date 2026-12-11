import { describe, it, expect } from 'vitest';
import { isResourceAvailable, checkCapacity, getAvailableResources, checkLoadConflicts } from './availability.js';

describe('Availability Service', () => {
  const mockLoads = [
    {
      id: 'LOD-1',
      truckId: 'TRK-1',
      driverId: 'DRV-1',
      trailerId: 'TRL-1',
      pickupDateTime: '2026-12-15T08:00:00.000Z',
      status: 'Assigned',
      archived: false,
    },
    {
      id: 'LOD-2',
      truckId: 'TRK-2',
      driverId: 'DRV-2',
      trailerId: 'TRL-2',
      pickupDateTime: '2026-12-15T12:00:00.000Z',
      status: 'WIP',
      archived: false,
    },
    {
      id: 'LOD-3',
      truckId: 'TRK-1',
      driverId: 'DRV-3',
      trailerId: 'TRL-3',
      pickupDateTime: '2026-12-16T08:00:00.000Z',
      status: 'Completed',
      archived: false,
    },
  ];

  describe('isResourceAvailable', () => {
    it('returns true for available truck', () => {
      const result = isResourceAvailable(mockLoads, 'TRK-3', 'truck', '2026-12-15T08:00:00.000Z');
      expect(result).toBe(true);
    });

    it('returns false for truck with active load at same time', () => {
      const result = isResourceAvailable(mockLoads, 'TRK-1', 'truck', '2026-12-15T08:00:00.000Z');
      expect(result).toBe(false);
    });

    it('returns true for truck with completed load', () => {
      const result = isResourceAvailable(mockLoads, 'TRK-1', 'truck', '2026-12-17T08:00:00.000Z');
      expect(result).toBe(true);
    });

    it('returns true for different driver', () => {
      const result = isResourceAvailable(mockLoads, 'DRV-4', 'driver', '2026-12-15T08:00:00.000Z');
      expect(result).toBe(true);
    });

    it('returns false for driver with active load', () => {
      const result = isResourceAvailable(mockLoads, 'DRV-1', 'driver', '2026-12-15T08:00:00.000Z');
      expect(result).toBe(false);
    });

    it('ignores archived loads', () => {
      const loadsWithArchived = [
        ...mockLoads,
        { id: 'LOD-4', truckId: 'TRK-3', driverId: 'DRV-4', pickupDateTime: '2026-12-15T08:00:00.000Z', status: 'Assigned', archived: true },
      ];
      const result = isResourceAvailable(loadsWithArchived, 'TRK-3', 'truck', '2026-12-15T08:00:00.000Z');
      expect(result).toBe(true);
    });
  });

  describe('checkCapacity', () => {
    it('returns ok for weight within capacity', () => {
      const truck = { capacityTons: 20 };
      const result = checkCapacity(truck, 15);
      expect(result.ok).toBe(true);
      expect(result.capacity).toBe(20);
      expect(result.weight).toBe(15);
    });

    it('returns not ok for weight exceeding capacity', () => {
      const truck = { capacityTons: 20 };
      const result = checkCapacity(truck, 25);
      expect(result.ok).toBe(false);
      expect(result.capacity).toBe(20);
      expect(result.weight).toBe(25);
    });

    it('returns ok for exact capacity', () => {
      const truck = { capacityTons: 20 };
      const result = checkCapacity(truck, 20);
      expect(result.ok).toBe(true);
    });
  });

  describe('getAvailableResources', () => {
    const trucks = [
      { id: 'TRK-1', status: 'Available', archived: false },
      { id: 'TRK-2', status: 'On Job', archived: false },
      { id: 'TRK-3', status: 'Available', archived: true },
    ];

    const trailers = [
      { id: 'TRL-1', status: 'Available', archived: false },
      { id: 'TRL-2', status: 'Out of Service', archived: false },
    ];

    const drivers = [
      { id: 'DRV-1', status: 'Available', archived: false },
      { id: 'DRV-2', status: 'Off Duty', archived: false },
    ];

    it('returns available trucks', () => {
      const result = getAvailableResources(trucks, trailers, drivers, mockLoads, '2026-12-15T08:00:00.000Z');
      expect(result.trucks).toHaveLength(1);
      expect(result.trucks[0].id).toBe('TRK-1');
    });

    it('returns available trailers', () => {
      const result = getAvailableResources(trucks, trailers, drivers, mockLoads, '2026-12-15T08:00:00.000Z');
      expect(result.trailers).toHaveLength(1);
      expect(result.trailers[0].id).toBe('TRL-1');
    });

    it('returns available drivers', () => {
      const result = getAvailableResources(trucks, trailers, drivers, mockLoads, '2026-12-15T08:00:00.000Z');
      expect(result.drivers).toHaveLength(1);
      expect(result.drivers[0].id).toBe('DRV-1');
    });
  });

  describe('checkLoadConflicts', () => {
    it('detects truck conflict', () => {
      const newLoad = { truckId: 'TRK-1', driverId: 'DRV-4', trailerId: 'TRL-4', pickupDateTime: '2026-12-15T08:00:00.000Z' };
      const result = checkLoadConflicts(mockLoads, newLoad);
      expect(result.conflicts).toContain('truck');
    });

    it('detects driver conflict', () => {
      const newLoad = { truckId: 'TRK-3', driverId: 'DRV-1', trailerId: 'TRL-4', pickupDateTime: '2026-12-15T08:00:00.000Z' };
      const result = checkLoadConflicts(mockLoads, newLoad);
      expect(result.conflicts).toContain('driver');
    });

    it('detects trailer conflict', () => {
      const newLoad = { truckId: 'TRK-3', driverId: 'DRV-4', trailerId: 'TRL-1', pickupDateTime: '2026-12-15T08:00:00.000Z' };
      const result = checkLoadConflicts(mockLoads, newLoad);
      expect(result.conflicts).toContain('trailer');
    });

    it('returns no conflicts for available resources', () => {
      const newLoad = { truckId: 'TRK-3', driverId: 'DRV-4', trailerId: 'TRL-4', pickupDateTime: '2026-12-15T08:00:00.000Z' };
      const result = checkLoadConflicts(mockLoads, newLoad);
      expect(result.conflicts).toHaveLength(0);
      expect(result.ok).toBe(true);
    });
  });
});