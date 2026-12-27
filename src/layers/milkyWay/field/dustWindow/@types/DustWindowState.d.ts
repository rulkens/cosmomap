/** Which tiles the camera window holds, and how much of it may be shown. */
export type DustWindowState = {
  /** One per tile slot: the world tile baked there, or null. */
  slots: ({ readonly x: number; readonly z: number } | null)[];
  /** Identity of the map bake the slots were filled from. */
  source: unknown;
  /** World units from the eye within which every tile is baked, grown gradually. */
  radius: number;
  /** True while tiles are missing or the radius is still growing: another frame is wanted. */
  pending: boolean;
};
