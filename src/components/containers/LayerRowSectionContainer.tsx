import { memo, type ReactNode } from 'react';
import CollapsibleSection from '../SettingsPanel/CollapsibleSection';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { isVisibilityAddressOn } from '../../utils/visibility/isVisibilityAddressOn';
import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import type { LayerRow } from '../../@types/engine/layer/LayerRow';

type LayerRowSectionContainerProps = {
  readonly row: LayerRow;
};

/** Store boundary for one layer's settings section: the header and its switch, from the row. */
function LayerRowSectionContainer({ row }: LayerRowSectionContainerProps): ReactNode {
  const { toggle, title, Component } = row;
  const dispatch = useAppDispatch();
  const on = useAppSelector((s) => isVisibilityAddressOn(s.settings, toggle));
  return (
    <CollapsibleSection
      title={title}
      headerToggle={on}
      onHeaderToggleChange={(next) => setVisibilityActionsFor(toggle, next).forEach(dispatch)}
    >
      {Component && <Component />}
    </CollapsibleSection>
  );
}

export default memo(LayerRowSectionContainer);
