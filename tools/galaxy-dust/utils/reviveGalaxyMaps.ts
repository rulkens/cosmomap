/** `JSON.parse` reviver for a measurement file, `storeGalaxyMaps` backwards. */
export function reviveGalaxyMaps(_key: string, value: unknown): unknown {
  const { grid, bytes, bits } = (value ?? {}) as { grid?: unknown; bytes?: unknown; bits?: 16 };
  if (!grid || typeof bytes !== 'string') return value;
  // A copy: a 16-bit view needs an even offset, which a pooled `Buffer` does not promise.
  const raw = new Uint8Array(Buffer.from(bytes, 'base64'));
  return { grid, codes: bits === 16 ? new Uint16Array(raw.buffer) : raw };
}
