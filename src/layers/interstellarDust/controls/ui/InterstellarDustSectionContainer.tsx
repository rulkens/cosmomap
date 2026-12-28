import { memo, useCallback } from 'react';
import InterstellarDustSection from './InterstellarDustSection';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { selectInterstellarDust } from '../../state/interstellarDust/selectors';
import { writeInterstellarDust } from '../../state/interstellarDust/slice';
import type { InterstellarDustView } from '../../@types/InterstellarDustView';

function InterstellarDustSectionContainer(): React.ReactElement {
  const dispatch = useAppDispatch();
  const { view } = useAppSelector(selectInterstellarDust);

  const onViewChange = useCallback(
    (value: InterstellarDustView) => dispatch(writeInterstellarDust({ view: value })),
    [dispatch],
  );

  return <InterstellarDustSection view={view} onViewChange={onViewChange} />;
}

/** InterstellarDustSectionContainer — store boundary for the SettingsPanel's "Interstellar dust". */
export default memo(InterstellarDustSectionContainer);
