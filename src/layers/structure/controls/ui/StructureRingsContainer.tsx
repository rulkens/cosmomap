import { memo, useCallback } from 'react';
import StructuresSection from './StructuresSection/StructuresSection';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { selectStructureCounts } from '../../../../state/engine/selectors';
import { setVisibility } from '../../../../state/settings/setVisibilityAction';
import type { RootState } from '../../../../store/types';
import type { StructureItemSettings } from '../../@types/StructureItemSettings';
import type { StructureId } from '../../../../@types/data/structure/StructureId';

type StructureRingsContainerProps = {
  readonly cluster: 'cosmicStructures' | 'milkyWayStructures';
  readonly selectItems: (
    s: RootState,
  ) => Readonly<Partial<Record<StructureId, StructureItemSettings>>>;
};

/** Store boundary for one scale's ring checkboxes. */
function StructureRingsContainer({
  cluster,
  selectItems,
}: StructureRingsContainerProps): React.ReactElement {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectItems);
  const structureCounts = useAppSelector(selectStructureCounts);
  const onToggle = useCallback(
    (item: StructureId, on: boolean) =>
      dispatch(setVisibility({ cluster, item, field: 'enabled', on })),
    [dispatch, cluster],
  );
  return <StructuresSection items={items} onToggle={onToggle} structureCounts={structureCounts} />;
}

export default memo(StructureRingsContainer);
