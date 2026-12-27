import type { DustWindowState } from '../@types/DustWindowState';

export function createDustWindowState(): DustWindowState {
  return { slots: [], source: null, radius: 0, pending: false };
}
