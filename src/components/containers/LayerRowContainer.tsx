import { memo, type ComponentType, type ReactNode } from 'react';
import RowSlot from '../RowSlot/RowSlot';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectShowKeysInBand } from '../../state/engine/selectors';
import { isVisibilityAddressOn } from '../../utils/visibility/isVisibilityAddressOn';
import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import type { LayerRow } from '../../@types/engine/layer/LayerRow';
import type { RowProps } from '../../@types/ui/RowProps';

type LayerRowContainerProps = {
  readonly row: LayerRow;
  readonly Row: ComponentType<RowProps>;
};

/** Store boundary for one layer's row. */
function LayerRowContainer({ row, Row }: LayerRowContainerProps): ReactNode {
  const { toggle, title, Icon, Component } = row;
  const dispatch = useAppDispatch();
  const on = useAppSelector((s) => isVisibilityAddressOn(s.settings, toggle));
  const inBand = useAppSelector((s) => selectShowKeysInBand(s).includes(toggle));
  return (
    // Out of band it stays mounted, so CSS can animate it away.
    <RowSlot shown={inBand}>
      <Row
        // A fresh row on leaving closes its popover or `details`: hidden, it would stay open.
        key={String(inBand)}
        name={title}
        Icon={Icon}
        on={on}
        onClick={() => setVisibilityActionsFor(toggle, !on).forEach(dispatch)}
        panel={Component && <Component />}
      />
    </RowSlot>
  );
}

export default memo(LayerRowContainer);
