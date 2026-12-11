import { describe, it, expect } from 'vitest';
import { canTransition, advanceStatus, revertStatus, getFleetStatus, getDriverStatus, canTransitionLoad, transitionLoad } from './status.js';

describe('Status Service', () => {
  describe('canTransition (Load status)', () => {
    it('allows Assigned -> WIP', () => {
      expect(canTransition('Assigned', 'WIP', false)).toBe(true);
    });

    it('allows WIP -> Completed', () => {
      expect(canTransition('WIP', 'Completed', false)).toBe(true);
    });

    it('allows Assigned -> Completed (admin only)', () => {
      expect(canTransition('Assigned', 'Completed', true)).toBe(true);
      expect(canTransition('Assigned', 'Completed', false)).toBe(false);
    });

    it('allows Completed -> WIP (admin only)', () => {
      expect(canTransition('Completed', 'WIP', true)).toBe(true);
      expect(canTransition('Completed', 'WIP', false)).toBe(false);
    });

    it('allows WIP -> Assigned (admin only)', () => {
      expect(canTransition('WIP', 'Assigned', true)).toBe(true);
      expect(canTransition('WIP', 'Assigned', false)).toBe(false);
    });

    it('blocks invalid transitions', () => {
      expect(canTransition('Assigned', 'Cancelled', false)).toBe(false);
      expect(canTransition('Completed', 'Assigned', false)).toBe(false);
    });
  });

  describe('advanceStatus (Load)', () => {
    it('advances Assigned -> WIP with history', () => {
      const load = { id: 'LOD-1', status: 'Assigned', statusHistory: [] };
      const result = advanceStatus(load, 'WIP', 'Dispatcher');
      expect(result.status).toBe('WIP');
      expect(result.statusHistory).toHaveLength(2);
      expect(result.statusHistory[1].status).toBe('WIP');
      expect(result.statusHistory[1].by).toBe('Dispatcher');
    });

    it('advances WIP -> Completed', () => {
      const load = { id: 'LOD-1', status: 'WIP', statusHistory: [{ status: 'Assigned', by: 'Dispatcher' }] };
      const result = advanceStatus(load, 'Completed', 'Driver');
      expect(result.status).toBe('Completed');
      expect(result.statusHistory).toHaveLength(3);
      expect(result.statusHistory[2].by).toBe('Driver');
    });
  });

  describe('revertStatus (Load)', () => {
    it('reverts Completed -> WIP (admin)', () => {
      const load = { id: 'LOD-1', status: 'Completed', statusHistory: [{ status: 'Assigned' }, { status: 'WIP' }, { status: 'Completed' }] };
      const result = revertStatus(load, 'Admin');
      expect(result.status).toBe('WIP');
      expect(result.statusHistory).toHaveLength(3); // Last entry removed
    });

    it('reverts WIP -> Assigned (admin)', () => {
      const load = { id: 'LOD-1', status: 'WIP', statusHistory: [{ status: 'Assigned' }, { status: 'WIP' }] };
      const result = revertStatus(load, 'Admin');
      expect(result.status).toBe('Assigned');
      expect(result.statusHistory).toHaveLength(1);
    });
  });

  describe('getFleetStatus', () => {
    it('returns Available for available truck', () => {
      expect(getFleetStatus({ status: 'Available', archived: false })).toBe('Available');
      expect(getFleetStatus({ status: 'On Job', archived: false })).toBe('On Job');
      expect(getFleetStatus({ status: 'Maintenance', archived: false })).toBe('Maintenance');
      expect(getFleetStatus({ status: 'Out of Service', archived: false })).toBe('Out of Service');
      expect(getFleetStatus({ status: 'Available', archived: true })).toBe('Archived');
    });
  });

  describe('getDriverStatus', () => {
    it('returns correct status', () => {
      expect(getDriverStatus({ status: 'Available', archived: false })).toBe('Available');
      expect(getDriverStatus({ status: 'On Load', archived: false })).toBe('On Load');
      expect(getDriverStatus({ status: 'Off Duty', archived: false })).toBe('Off Duty');
      expect(getDriverStatus({ status: 'Available', archived: true })).toBe('Archived');
    });
  });

  describe('canTransitionLoad (alias)', () => {
    it('delegates to canTransition', () => {
      expect(canTransitionLoad('Assigned', 'WIP')).toBe(true);
      expect(canTransitionLoad('WIP', 'Completed')).toBe(true);
    });
  });

  describe('transitionLoad (alias)', () => {
    it('delegates to advanceStatus', () => {
      const load = { id: 'LOD-1', status: 'Assigned', statusHistory: [] };
      const result = transitionLoad(load, 'WIP', 'Dispatcher');
      expect(result.status).toBe('WIP');
    });
  });
});