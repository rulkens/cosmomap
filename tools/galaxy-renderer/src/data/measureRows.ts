import type { MeasureRow } from '../../@types/data/MeasureRow';

/** The Map panel's galaxy sliders by group. */
export const MEASURE_ROWS: Readonly<
  Record<'shape' | 'arms' | 'dust' | 'bulge' | 'bar' | 'colour', readonly MeasureRow[]>
> = {
  shape: [
    { name: 'radiusKpc', label: 'Radius', min: 2, max: 40, step: 0.1 },
    {
      name: 'disc.height',
      label: 'Disc thickness',
      min: 0.05,
      max: 1.5,
      step: 0.01,
      info: 'Height of the stars, seen edge-on.',
    },
    { name: 'disc.youngShare', label: 'Young stars', min: 0, max: 80, step: 1 },
    { name: 'disc.lineShare', label: 'Glowing gas', min: 0, max: 20, step: 0.1 },
    {
      name: 'disc.gr',
      label: 'Disc colour',
      min: 0,
      max: 1,
      step: 0.01,
      info: 'g-r: higher is redder.',
    },
    {
      name: 'disc.warp.angle',
      field: 'disc.warp.height',
      label: 'Warp',
      min: 0,
      max: 15,
      step: 0.1,
      info: 'How far the disc edge stands off the plane, seen from the centre.',
    },
    { name: 'disc.warp.twist', label: 'Warp twist', min: -90, max: 90, step: 1 },
  ],
  // Each writes every point of every arm; `field` names one of them.
  arms: [
    {
      name: 'arms.pitch',
      field: 'arms.0.nodes.1.angle',
      label: 'Arm pitch',
      min: 3,
      max: 45,
      step: 0.1,
      info: 'How open the arms wind: low is tight.',
    },
    {
      name: 'arms.strength',
      field: 'arms.0.nodes.0.contrast',
      label: 'Arm strength',
      min: 5,
      max: 600,
      step: 1,
      info: 'How much brighter a crest is than its ring.',
    },
    {
      name: 'arms.width',
      field: 'arms.0.nodes.0.width',
      label: 'Arm width',
      min: 0.2,
      max: 5,
      step: 0.05,
    },
  ],
  dust: [
    {
      name: 'dust.meanAv',
      label: 'Dust amount',
      min: 0,
      max: 3,
      step: 0.01,
      info: 'Mean face-on extinction, A_V: darker lanes, a redder, dimmer disc.',
    },
    {
      name: 'dust.height',
      label: 'Dust thickness',
      min: 0.01,
      max: 0.6,
      step: 0.005,
      info: 'How tall the dust stands: seen edge-on, a thin or a fat dark band.',
    },
  ],
  bulge: [
    { name: 'bulge.light', label: 'Bulge light', min: 0, max: 1.5, step: 0.01 },
    { name: 'bulge.radius', label: 'Bulge radius', min: 0.05, max: 8, step: 0.05 },
    { name: 'bulge.flattening', label: 'Bulge flattening', min: 0.1, max: 1, step: 0.01 },
    {
      name: 'bulge.gr',
      label: 'Bulge colour',
      min: 0,
      max: 1.2,
      step: 0.01,
      info: 'g-r: higher is redder.',
    },
  ],
  bar: [
    { name: 'bar.light', label: 'Bar light', min: 0, max: 1, step: 0.01 },
    { name: 'bar.length', label: 'Bar half-length', min: 0.2, max: 12, step: 0.05 },
    { name: 'bar.width', label: 'Bar width', min: 0.05, max: 4, step: 0.05 },
    { name: 'bar.height', label: 'Bar height', min: 0.02, max: 2, step: 0.01 },
    { name: 'bar.angle', label: 'Bar angle', min: -180, max: 180, step: 1 },
    {
      name: 'bar.gr',
      label: 'Bar colour',
      min: 0,
      max: 1.2,
      step: 0.01,
      info: 'g-r: higher is redder.',
    },
  ],
  colour: [
    {
      name: 'dust.rV',
      label: 'Dust greyness',
      min: 1.5,
      max: 8,
      step: 0.1,
      info: 'R_V. Low: lanes turn warm brown. High: neutral grey.',
    },
  ],
};
