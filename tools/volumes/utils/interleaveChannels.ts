/** Per-voxel interleave of equal-length code planes, x-fastest order kept; one plane is returned
 *  as it is. */
export function interleaveChannels(channels: readonly Uint8Array[]): Uint8Array {
  const [first] = channels;
  if (channels.length === 1) return first!;
  const stride = channels.length;
  const out = new Uint8Array(first!.length * stride);
  channels.forEach((plane, c) => {
    for (let v = 0; v < plane.length; v++) out[v * stride + c] = plane[v]!;
  });
  return out;
}
