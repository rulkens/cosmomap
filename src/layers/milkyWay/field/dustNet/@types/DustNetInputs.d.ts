/** A request's guide (its own log-polar frame), ready to upload. */
export type DustNetInputs = {
  readonly az: number;
  readonly rings: number;
  readonly guide: Float32Array<ArrayBuffer>; // area-weighted mean 1
  readonly seed: number;
  readonly radiusKpc: number; // of the guide's outer radius
  readonly span: number; // ln(outer / inner radius) of the guide
  readonly ringStart: number; // column ring at the map's inner edge
  readonly ringStep: number; // column rings per map ring
  /** A map that is finished dust, on the network's output cells: taken as is, no network run. */
  readonly column?: Float32Array<ArrayBuffer>;
};
