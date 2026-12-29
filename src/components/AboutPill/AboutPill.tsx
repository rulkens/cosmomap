import { memo, type ReactNode } from 'react';
import PillButton from '../common/PillButton/PillButton';
import AboutIcon from '../icons/AboutIcon/AboutIcon';

export type AboutPillProps = {
  readonly onClick: () => void;
  readonly hidden?: boolean;
};

/** The top bar's pill that opens the About screen; memoised, as its parent re-renders every frame. */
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
