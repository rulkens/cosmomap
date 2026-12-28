import type { ArmNetLayer } from '../../../../@types/matcher/ArmNetLayer';
import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';
import { concatPlanes } from './concatPlanes';
import { convolve } from './convolve';
import { upsample2 } from './upsample2';

/** The U-Net of tools/arm-tracer-training/net.py: four planes in, seven at half resolution out. */
export function runArmNet(input: ArmNetPlanes, layers: readonly ArmNetLayer[]): ArmNetPlanes {
  let next = 0;
  const block = (x: ArmNetPlanes, stride = 1, dilation = 1): ArmNetPlanes => {
    const y = convolve(x, layers[next++]!, stride, dilation);
    for (let i = 0; i < y.data.length; i++) y.data[i]! /= 1 + Math.exp(-y.data[i]!);
    return y;
  };
  const residual = (x: ArmNetPlanes, dilation = 1): ArmNetPlanes => {
    const y = block(x, 1, dilation);
    for (let i = 0; i < y.data.length; i++) y.data[i]! += x.data[i]!;
    return y;
  };
  const stem = block(input);
  const half = residual(block(stem, 2));
  const quarter = residual(residual(block(half, 2)));
  const eighth = residual(residual(residual(residual(block(quarter, 2)), 2), 4), 2);
  const up = residual(block(concatPlanes(quarter, upsample2(eighth))), 2);
  const out = residual(block(concatPlanes(half, upsample2(up))));
  return convolve(out, layers[next]!);
}
