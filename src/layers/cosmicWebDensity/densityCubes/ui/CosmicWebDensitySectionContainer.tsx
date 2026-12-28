/**
 * CosmicWebDensitySectionContainer — store boundary for the SettingsPanel's
 * "Cosmic web density" section. Reads the per-field
 * items Record and wraps its dispatch in `useCallback`. The
 * presentational `CosmicWebDensitySection` imports nothing from `store/` or
 * `state/`.
 */

import { memo, useCallback } from 'react';
import CosmicWebDensitySection from './CosmicWebDensitySection';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { selectCosmicWebDensityFieldItems } from '../../state/cosmicWebDensity/selectors';
import { writeCosmicWebDensityField } from '../../state/cosmicWebDensity/slice';
import type { CosmicWebDensityFieldId } from '../../@types/CosmicWebDensityFieldId';

function CosmicWebDensitySectionContainer(): React.ReactElement {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCosmicWebDensityFieldItems);

  const onRowEnabledChange = useCallback(
    (id: CosmicWebDensityFieldId, value: boolean) =>
      dispatch(writeCosmicWebDensityField({ id, patch: { enabled: value } })),
    [dispatch],
  );

  return <CosmicWebDensitySection items={items} onRowEnabledChange={onRowEnabledChange} />;
}

export default memo(CosmicWebDensitySectionContainer);
