// Catalogue classes the generators have no name for, and the nearest they draw.
const NEAREST: Readonly<Record<string, string>> = {
  E: 'E3',
  'E-S0': 'S0',
  'S0-a': 'S0',
  I: 'Irr',
  IB: 'Irr',
  'Ring galaxy': 'S0',
  'S?': 'Sb',
};

/**
 * A catalogue classification as a Hubble type; an intermediate bar (SAB) reads as unbarred.
 */
export function hubbleTypeOf(classification: string): string {
  return NEAREST[classification] ?? classification.replace(/^SAB/, 'S');
}
