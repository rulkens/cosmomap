import type { PressKitPlan } from './@types/PressKitPlan';
import { FADE } from '../../packages/shared/src/data/wordmarkDrawing.constants';
import {
  CATALOGUE_TERMS,
  NASA_TERMS,
  PRESS_CREDIT,
  STAR_TERMS,
} from '../../packages/website/src/data/pressPictures';
import { FILM_SOURCES } from './FILM_SOURCES';
import { HERO_MEDIA } from './heroMediaPlan';

/**
 * The film is the Home flight whole: HERO_MEDIA's cut, at the kit's own width and CRF. Every pixel of its
 * star field changes, which is what costs: CRF 34 is 28 MB, 32 41 MB, 28 79 MB (end card included), and
 * the zip may be 100 MB. The pictures are JPEG 92 with full colour (no chroma subsampling).
 */
export const PRESS_KIT: PressKitPlan = {
  file: 'cosmomap-press-kit.zip',
  logoWidth: 2000,
  iconSizes: [512, 1024],
  jpegQuality: 92,
  inks: {
    light: { word: '#e8eeff', fade: FADE, halo: 'rgb(0 0 0 / 0.7)' },
    dark: {
      word: '#0b0e17',
      fade: ['rgb(11 14 23 / 0.9)', 'rgb(40 60 100 / 0.45)'],
      halo: 'rgb(255 255 255 / 0.7)',
    },
  },
  portrait: 'packages/website/src/assets/maker/alexander-rulkens-1000.avif',
  portraitFile: 'portrait/alexander-rulkens.jpg',
  portraitCredit: 'Photo: Alexander Rulkens',
  filmFile: 'film/cosmomap-flight-earth-to-universe.mp4',
  film: { ...HERO_MEDIA, width: 1920, crf: 28 },
  endCard: { fadeSec: 1, holdSec: 6 },
  filmCredit: [PRESS_CREDIT, ...FILM_SOURCES.map(([shows, source]) => `${shows}: ${source}`)].join(
    '. ',
  ),
  filmTerms: `The surface is NASA imagery, ${NASA_TERMS}. ${STAR_TERMS} ${CATALOGUE_TERMS}`,
  short: [{ fact: 'about-what-is', sentences: [0, 1, 3] }, { fact: 'about-maker' }],
  long: [
    { fact: 'about-what-is' },
    { fact: 'dome-rig', sentences: [0] },
    { fact: 'about-licence' },
    { fact: 'about-maker' },
  ],
};
