import type { GalaxyModelName } from '../../../../src/layers/milkyWay/@types/GalaxyModelName';
import type { PassRow } from '../../@types/data/PassRow';

const FINISH: readonly PassRow[] = [
  { label: 'Bloom', slots: ['bloom'] },
  { label: 'Balance, saturation', slots: ['grade:linear'] },
  { label: 'Tone curve', slots: ['composite'] },
  { label: 'Contrast, vignette', slots: ['grade'] },
];

/**
 * The passes each model can run, in frame order. Compute work, the dust transmit and the debug
 * views are not timed.
 */
export const PASS_ROWS: Readonly<Record<GalaxyModelName, readonly PassRow[]>> = {
  map: [
    { label: 'Dust march', slots: ['dustMap'] },
    { label: 'Disc and halo light', slots: ['field'] },
    { label: 'Star knots', slots: ['hii:shells'] },
    { label: 'Sharpening, grain', slots: ['scene'] },
    { label: 'Star points', slots: ['scene:starPoints'] },
    { label: 'Knot upsample', slots: ['scene:rest'] },
    ...FINISH,
  ],
  field: [
    { label: 'Dust columns', slots: ['dustMap'] },
    { label: 'Light components', slots: ['field'] },
    { label: 'HII shells', slots: ['hii:shells'] },
    { label: 'Young stars', slots: ['hii:young'] },
    { label: 'Diffuse gas', slots: ['hii:dig'] },
    { label: 'Upsampling', slots: ['scene'] },
    ...FINISH,
  ],
  sprites: [
    { label: 'Star sprites', slots: ['stars'] },
    { label: 'Dust sprites, upsampling', slots: ['scene'] },
    ...FINISH,
  ],
};
