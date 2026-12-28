/**
 * The camera window (`dustWindowBake.wesl`): a square of `SPAN_PC` recipe parsecs round the eye,
 * cut into `render.dustWindowSize` voxels per side, by `LEVELS` heights `LEVEL_STEP_PC` apart
 * (the recipe's 125 pc is the height H), together the shape volume's +-512 pc. `TILE` is the
 * shader's `TILE`. 19 MB at 256, with mips.
 */
export const ISM_MAP_DUST_WINDOW_SPAN_PC = 2048;
export const ISM_MAP_DUST_WINDOW_LEVELS = 64;
export const ISM_MAP_DUST_WINDOW_MIPS = 3;
export const ISM_MAP_DUST_WINDOW_TILE = 16;
export const ISM_MAP_DUST_WINDOW_LEVEL_STEP_PC = 16;
/** Tiles baked in one frame: the whole window fills in about half a second. */
export const ISM_MAP_DUST_WINDOW_TILES_PER_FRAME = 8;
/** Frames for the shown radius to grow from 0 to its full reach, so detail never snaps in. */
export const ISM_MAP_DUST_WINDOW_GROW_FRAMES = 30;
