import { memo, type ComponentType, type ReactNode } from 'react';
import LayerRowContainer from './LayerRowContainer';
import { APP_LAYER_ROWS } from '../../compositions/appLayerRows';
import type { RowProps } from '../../@types/ui/RowProps';

type LayerRowsContainerProps = {
  readonly Row: ComponentType<RowProps>;
};

/** Every layer's row, near to far, as list items. */
function LayerRowsContainer({ Row }: LayerRowsContainerProps): ReactNode {
  return APP_LAYER_ROWS.map((row) => <LayerRowContainer key={row.toggle} row={row} Row={Row} />);
}

export default memo(LayerRowsContainer);
