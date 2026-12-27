import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';

export function concatPlanes(a: ArmNetPlanes, b: ArmNetPlanes): ArmNetPlanes {
  const data = new Float32Array(a.data.length + b.data.length);
  data.set(a.data);
  data.set(b.data, a.data.length);
  return { channels: a.channels + b.channels, height: a.height, width: a.width, data };
}
