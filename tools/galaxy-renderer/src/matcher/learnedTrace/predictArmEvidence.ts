import type { ArmNetLayer } from '../../../@types/matcher/ArmNetLayer';
import type { ArmNetPlanes } from '../../../@types/matcher/ArmNetPlanes';
import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import type { GalaxyArmEvidence } from '../../../@types/matcher/GalaxyArmEvidence';
import type { GalaxyStructureTraceOptions } from '../../../@types/matcher/GalaxyStructureTraceOptions';
import { armContrast } from './grid/armContrast';
import { armNetInput } from './grid/armNetInput';
import { ARM_NET_COLUMNS } from './learnedTrace.constants';
import { sampleArmDisc } from './grid/sampleArmDisc';
import { mirrorPlanes } from './net/mirrorPlanes';
import { runArmNet } from './net/runArmNet';

/** Heads of one pass, the two heat planes as probabilities. */
function heads(input: ArmNetPlanes, layers: readonly ArmNetLayer[]): ArmNetPlanes {
  const out = runArmNet(input, layers);
  for (let i = 0; i < 2 * out.width * out.height; i++)
    out.data[i] = 1 / (1 + Math.exp(-out.data[i]!));
  return out;
}

/** The network's view of a galaxy image, averaged with its view of the mirrored disc. */
export function predictArmEvidence(
  image: DustScoreImage,
  layers: readonly ArmNetLayer[],
  options: GalaxyStructureTraceOptions = {},
): GalaxyArmEvidence {
  const disc = sampleArmDisc(image, options);
  const input = armNetInput(disc, options.polarity === 'dark' ? -1 : 1);
  const plain = heads(input, layers);
  const mirrored = mirrorPlanes(heads(mirrorPlanes(input), layers));
  const { width, height } = plain;
  const size = width * height;
  // Mirroring negates the azimuth offset (plane 2) and the tangent's sine (plane 6).
  const plane = (p: number, sign: 1 | -1 = 1): Float32Array =>
    Float32Array.from(
      { length: size },
      (_, i) => (plain.data[p * size + i]! + sign * mirrored.data[p * size + i]!) / 2,
    );
  return {
    width,
    height,
    arm: plane(0),
    spur: plane(1),
    offsetAzimuth: plane(2, -1),
    offsetLnRadius: plane(3),
    // The head learned ln(FWHM / r) + 2.
    logWidth: plane(4).map((v) => v - 2),
    cos2: plane(5),
    sin2: plane(6, -1),
    // A cell takes the coverage of its first input cell.
    coverage: Uint8Array.from(
      { length: size },
      (_, i) => disc.covered[2 * Math.floor(i / width) * ARM_NET_COLUMNS + 2 * (i % width)]!,
    ),
    contrast: armContrast(disc),
  };
}
