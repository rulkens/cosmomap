import type { SourceMarkIconProps } from '../../../../packages/shared/src/components/icons/SourceMarkIcon/SourceMarkIcon';
import type { GalaxySource } from '../../../../src/layers/milkyWay/@types/galaxy/GalaxySource';

/** The tip button of a slider says where its value came from. */
export const SOURCE_MARKS: Readonly<Record<GalaxySource['kind'], SourceMarkIconProps['shape']>> = {
  measured: 'full',
  published: 'half',
  typical: 'ring',
  invented: 'star',
  edited: 'pencil',
};
