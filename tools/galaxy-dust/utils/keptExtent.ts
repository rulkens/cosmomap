import type { GalaxyMeasurement } from '../@types/GalaxyMeasurement';

/** The radius to keep: a rebuilt cutout's over the published one, whose maps it would squeeze. */
export function keptExtent(
  published: GalaxyMeasurement,
  before: GalaxyMeasurement | undefined,
): GalaxyMeasurement {
  return before?.source.from.includes(' cutout at ') ? before : published;
}
