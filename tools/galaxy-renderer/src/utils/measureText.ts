import type { GalaxyMeasure } from '../../../../src/layers/milkyWay/document/@types/GalaxyMeasure';

/** A measure's value as a person reads it; lengths under 1 kpc in pc. */
export function measureText(unit: GalaxyMeasure['unit'], value: number): string {
  switch (unit) {
    case 'kpc':
      return value < 1 ? `${Math.round(value * 1000)} pc` : `${value.toFixed(1)} kpc`;
    case '°':
      return `${value.toFixed(1)}°`;
    case '%':
      return `${value.toFixed(value < 10 ? 1 : 0)}%`;
    case 'mag':
      return `${value.toFixed(2)} mag`;
    case 'arms':
      return `${value}`;
    case '× Milky Way':
      return `${value.toFixed(2)}×`;
    default:
      return value.toFixed(2);
  }
}
