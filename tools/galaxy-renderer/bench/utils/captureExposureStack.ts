import type { ExposureStack } from '../../@types/bench/ExposureStack';
import { clipsAt } from './clipsAt';
import { TRANSMIT_EXPOSURES } from './transmitExposures.constants';

/** A light this far over the lowest set exposure is a fault, not a nucleus. */
const DARKEST = TRANSMIT_EXPOSURES[0] / 256;

/** A view at the set exposures, and at ever lower ones while any pixel of it is still white. */
export async function captureExposureStack(
  capture: (exposure: number) => Promise<Uint8Array>,
): Promise<ExposureStack> {
  const stack: ExposureStack[number][] = [];
  for (const exposure of TRANSMIT_EXPOSURES) {
    stack.push({ rgba: await capture(exposure), exposure });
  }
  const white = (rgba: Uint8Array) =>
    Array.from({ length: rgba.length / 4 }, (_, p) => p).some((p) => clipsAt(rgba, p));
  while (white(stack[0]!.rgba) && stack[0]!.exposure > DARKEST) {
    const exposure = stack[0]!.exposure / 4;
    stack.unshift({ rgba: await capture(exposure), exposure });
  }
  return stack;
}
