import { memo, useCallback, type ReactNode } from 'react';
import About from '../About/About';
import { version } from '../../../package.json';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAboutOpen } from '../../state/ui/selectors';
import { setAboutOpen } from '../../state/ui/uiSlice';
import { viewCoverSet } from '../../state/viewCover/viewCoverSlice';
import type { ViewCover } from '../../@types/layout/ViewCover';

/** Store boundary for the About screen; renders nothing while it is closed. */
function AboutContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectAboutOpen);
  const onClose = useCallback(() => dispatch(setAboutOpen(false)), [dispatch]);
  const onCover = useCallback(
    (cover: ViewCover | null) => dispatch(viewCoverSet({ id: 'about', cover })),
    [dispatch],
  );

  if (!open) return null;
  return <About version={version} onClose={onClose} onCover={onCover} />;
}

export default memo(AboutContainer);
