import { memo, type ComponentType, type ReactNode } from 'react';
import LabelsIcon from '../icons/LabelsIcon/LabelsIcon';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { APP_VISIBILITY_REGISTRY } from '../../compositions/appVisibility';
import { isVisibilityAddressOn } from '../../utils/visibility/isVisibilityAddressOn';
import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import { visibilityAddressOf } from '../../utils/visibility/visibilityAddressOf';
import type { RowProps } from '../../@types/ui/RowProps';

const LABEL_ADDRESSES = APP_VISIBILITY_REGISTRY.filter((entry) => 'label' in entry).map(
  visibilityAddressOf,
);

type LabelsRowContainerProps = {
  readonly Row: ComponentType<RowProps>;
};

/** The one switch over every label: on when any is on, a press writes all of them. */
function LabelsRowContainer({ Row }: LabelsRowContainerProps): ReactNode {
  const dispatch = useAppDispatch();
  const on = useAppSelector((s) =>
    LABEL_ADDRESSES.some((address) => isVisibilityAddressOn(s.settings, address)),
  );
  return (
    <Row
      name="Labels"
      Icon={LabelsIcon}
      on={on}
      onClick={() =>
        LABEL_ADDRESSES.flatMap((address) => setVisibilityActionsFor(address, !on)).forEach(
          dispatch,
        )
      }
    />
  );
}

export default memo(LabelsRowContainer);
