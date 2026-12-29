/** The quilt's layout, in the order it is pasted. */
export type DustPatchesBlocks = {
  /** Eight u32 a block, the shader's `Block`: top, left, seed, a pad, then the pick. */
  data: Uint32Array<ArrayBuffer>;
  /** Runs of blocks that do not touch one another. */
  waves: { first: number; count: number }[];
};
