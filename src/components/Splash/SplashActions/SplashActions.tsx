import type { ReactNode } from 'react';
import ActionPill from '../../common/ActionPill/ActionPill';
import RocketIcon from '../../icons/RocketIcon/RocketIcon';
import TourIcon from '../../icons/TourIcon/TourIcon';
import styles from './SplashActions.module.css';

export type SplashActionsProps = {
  /** The engine is not drawing yet. */
  readonly blocked: boolean;
  readonly onExplore: () => void;
  readonly onTour: () => void;
};

/** The welcome screen's two buttons: under Earth on a desktop, one row at the bottom on a phone. */
function SplashActions({ blocked, onExplore, onTour }: SplashActionsProps): ReactNode {
  return (
    <div className={styles.root}>
      <ActionPill
        size="large"
        icon={<RocketIcon size={20} />}
        label="Start exploring"
        onClick={onExplore}
        disabled={blocked}
        data-splash-primary
      />
      <ActionPill
        size="large"
        icon={<TourIcon size={20} />}
        label="Take the tour"
        onClick={onTour}
        disabled={blocked}
      />
    </div>
  );
}

export default SplashActions;
