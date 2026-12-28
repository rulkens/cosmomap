import type { GalaxyModelName } from '../../../../src/layers/milkyWay/@types/GalaxyModelName';
import type { RenderSliderGroup } from '../../@types/data/RenderSliderGroup';
import type { RenderSliderSpec } from '../../@types/data/RenderSliderSpec';

const whole = {
  bag: 'fieldQuality',
  min: 1,
  max: 8,
  step: 1,
  format: (v: number) => `1/${v}`,
} as const;

// Costs: m51 whole on screen, Apple silicon. They scale with the pixels the galaxy covers.
const LIGHT: RenderSliderSpec = {
  ...whole,
  key: 'fieldDivisor',
  label: 'Galaxy light resolution',
  info: 'Share of the screen resolution the disc, arm and bulge light is drawn at; dust has its own row. 1/6 blurs arm detail; 1/3 costs 1 to 3 ms more, 1/2 4 to 6 ms. Zoomed far out, coarse cores can sparkle.',
};
const DUST: RenderSliderSpec = {
  ...whole,
  key: 'dustDivisor',
  label: 'Dust resolution',
  info: 'Share of the screen resolution the dust is drawn at. Full costs about 2.5 ms (more close in), 1/8 about 0.4 ms. Coarse breaks thin lanes into beads.',
};
const SHELLS: RenderSliderSpec = {
  ...whole,
  key: 'shellsDivisor',
  label: 'Gas shell resolution',
  info: 'Resolution of the glowing gas shells. Coarser saves a few tenths of a ms; very coarse can sparkle.',
};

// Map's rows write the open look, under its own names.
const MAP_LIGHT: RenderSliderSpec = { ...LIGHT, bag: 'mapQuality', key: 'light' };
const MAP_DUST: RenderSliderSpec = { ...DUST, bag: 'mapQuality', key: 'dust' };
const MAP_SHELLS: RenderSliderSpec = { ...SHELLS, bag: 'mapQuality', key: 'glow' };

// The map-read layer's map sizes, doubled per step.
const SHAPE_SIZE: RenderSliderSpec = {
  bag: 'mapQuality',
  key: 'cloudShapeSize',
  label: 'Cloud shape map',
  log2: true,
  min: 8,
  max: 10,
  step: 1,
  format: (v) => `${v} x ${v}`,
  info: 'Columns of the map that gives the dust its height and billows. 512 is about 80 pc each. Memory: about 11, 45 and 180 MB at 256, 512 and 1024.',
};
const WINDOW_SIZE: RenderSliderSpec = {
  bag: 'mapQuality',
  key: 'nearWindowSize',
  label: 'Near dust detail',
  log2: true,
  min: 7,
  max: 9,
  step: 1,
  format: (v) => `${2048 / v} pc`,
  info: 'Voxel of the dust baked round the camera. Finer costs GPU time close in and fills more slowly in flight. Memory: about 2, 19 and 77 MB at 16, 8 and 4 pc.',
};

/**
 * Each model's PERFORMANCE rows: only knobs that change its own cost. `bag` picks the part of
 * the look a row writes.
 */
export const PERF_SLIDER_GROUPS: Readonly<Record<GalaxyModelName, readonly RenderSliderGroup[]>> = {
  map: [{ title: 'Drawing', sliders: [MAP_LIGHT, MAP_DUST, MAP_SHELLS, SHAPE_SIZE, WINDOW_SIZE] }],
  field: [
    {
      title: 'Drawing',
      sliders: [
        LIGHT,
        DUST,
        SHELLS,
        {
          ...whole,
          key: 'youngDivisor',
          label: 'Young star resolution',
          info: 'Coarser saves up to 1 ms.',
        },
        {
          ...whole,
          key: 'digDivisor',
          label: 'Diffuse gas resolution',
          info: 'The broad soft gas: it tolerates coarse well. Saves up to 0.5 ms.',
        },
        {
          bag: 'fieldQuality',
          key: 'cutFloor',
          label: 'Faint light cut-off',
          min: 0,
          max: 0.002,
          step: 0.00005,
          format: (v) => v.toExponential(1),
          info: 'Each component is drawn only out to where its light falls under this level. Higher is about 1 ms faster and dims the far arms a little.',
        },
      ],
    },
  ],
  sprites: [
    {
      title: 'Drawing',
      sliders: [
        {
          bag: 'spriteCloud',
          key: 'lodApparent',
          label: 'Smallest sprite shown',
          min: 0,
          max: 0.2,
          step: 0.001,
          format: (v) => v.toFixed(3),
          info: 'Hides sprites smaller than this on screen and brightens the rest to match. Higher is faster; 0 keeps all.',
        },
        {
          ...whole,
          bag: 'spriteCloud',
          key: 'aggregateDivisor',
          max: 6,
          label: 'Star resolution',
          info: 'Share of the screen resolution the stars are drawn at: cost falls with its square.',
        },
      ],
    },
  ],
};
