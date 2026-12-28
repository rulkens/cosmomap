/**
 * AboutPill — top-bar pill that opens the About screen. Memoised because the
 * parent re-renders on every animation frame and this pill's inputs change only
 * on user action.
 */

import { memo, type ReactNode } from 'react';
import PillButton from '../common/PillButton/PillButton';
import AboutIcon from '../icons/AboutIcon/AboutIcon';

export type AboutPillProps = {
  readonly onClick: () => void;
  readonly hidden?: boolean;
};

function AboutPill({ onClick, hidden = false }: AboutPillProps): ReactNode {
  return (
    <PillButton
      onClick={onClick}
      hidden={hidden}
      aria-label="About CosmoMap"
      tooltip="About CosmoMap"
    >
      <AboutIcon size={14} />
    </PillButton>
  );
}

export default memo(AboutPill);
