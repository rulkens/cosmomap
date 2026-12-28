import type { Splat } from '../@types/Splat';
import type { HiiSegment } from '../@types/HiiSegment';
import type { HiiShellsAndYoungResult } from '../@types/HiiShellsAndYoungResult';
import { SPLAT_FLOATS, packSplats } from '../header/utils/packSplats';

/**
 * `hiiComps`' whole contents plus its buffer-wide
 * segmentation. A SEPARATE buffer rather than a further slice of `splatComps`:
 * see `hiiComps` in createGalaxyFieldRenderer.ts for why the tier cannot share
 * the field's target, and a shared
 * BUFFER with a separate TARGET would still mean one draw painting into two
 * attachments, which WebGPU has no way to do. DIG's span is a RESERVATION
 * written zero here, exactly `packSplatSlices`' dust-tail discipline, except
 * EMBEDDED between shells and young (matching the tier's original ordering).
 */
export function packHiiSlices(
  hii: HiiShellsAndYoungResult,
  extras: readonly (readonly Splat[])[],
  digCount: number,
): { packed: Float32Array; segments: readonly HiiSegment[] } {
  const shellsCount = hii.segments.find((s) => s.label === 'hii:shells')?.count ?? 0;
  const packedShells = packSplats(hii.components.slice(0, shellsCount));
  const packedYoung = packSplats(hii.components.slice(shellsCount));
  const extrasComponents: Splat[] = [];
  for (const extra of extras) extrasComponents.push(...extra);
  const packedExtras = packSplats(extrasComponents);

  const packed = new Float32Array(
    packedShells.length + digCount * SPLAT_FLOATS + packedYoung.length + packedExtras.length,
  );
  let offset = 0;
  packed.set(packedShells, offset);
  offset += packedShells.length;
  const digOffset = offset / SPLAT_FLOATS;
  offset += digCount * SPLAT_FLOATS;
  packed.set(packedYoung, offset);
  offset += packedYoung.length;
  packed.set(packedExtras, offset);

  const youngCount = hii.components.length - shellsCount;
  const extrasCount = extrasComponents.length;
  return {
    packed,
    segments: [
      { label: 'hii:shells', first: 0, count: shellsCount },
      { label: 'hii:dig', first: digOffset, count: digCount },
      { label: 'hii:young', first: digOffset + digCount, count: youngCount },
      ...(extrasCount > 0
        ? [
            {
              label: 'hii:extras',
              first: digOffset + digCount + youngCount,
              count: extrasCount,
            },
          ]
        : []),
    ],
  };
}
