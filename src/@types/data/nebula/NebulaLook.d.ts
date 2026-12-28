/** `data/nebulae/<id>/look.json`: how a baked volume is shown; changing it needs no re-bake. */
export type NebulaLook = {
  readonly exposure: number;
  readonly emissionScale: number;
  readonly extinctionScale: number;
};
