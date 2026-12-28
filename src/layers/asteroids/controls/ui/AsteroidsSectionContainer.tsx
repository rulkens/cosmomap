/**
 * AsteroidsSectionContainer — store boundary for the asteroids section. The switches write through
 * the generic `setVisibility`, as the satellites section's do; brightness has its own reducer.
 */

import { memo, useCallback } from 'react';
import AsteroidsSection from './AsteroidsSection';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { selectAsteroids } from '../../state/asteroids/selectors';
import { setAsteroidBrightness } from '../../state/asteroids/slice';
import { setVisibility } from '../../../../state/settings/setVisibilityAction';
import type { AsteroidClass } from '../../../../@types/asteroids/AsteroidClass';

function AsteroidsSectionContainer(): React.ReactElement {
  const dispatch = useAppDispatch();
  const { items, brightness } = useAppSelector(selectAsteroids);
  const onToggleClass = useCallback(
    (item: AsteroidClass, on: boolean) =>
      dispatch(setVisibility({ cluster: 'asteroids', item, field: 'enabled', on })),
    [dispatch],
  );
  const onBrightnessChange = useCallback(
    (next: number) => dispatch(setAsteroidBrightness(next)),
    [dispatch],
  );
  return (
    <AsteroidsSection
      items={items}
      brightness={brightness}
      onToggleClass={onToggleClass}
      onBrightnessChange={onBrightnessChange}
    />
  );
}

export default memo(AsteroidsSectionContainer);
