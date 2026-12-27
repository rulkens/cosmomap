import type { ReactNode } from 'react';
import Button from '@cosmomap/shared/src/components/common/Button/Button';
import CopyButton from '@cosmomap/shared/src/components/common/CopyButton/CopyButton';
import styles from './BakeButton.module.css';

export type BakeButtonProps = {
  readonly id: string;
  readonly running: boolean;
  readonly onBake: () => void;
  readonly onStop: () => void;
};

function BakeButton({ id, running, onBake, onStop }: BakeButtonProps): ReactNode {
  return (
    <div className={styles.root}>
      <Button
        className={styles.bake}
        variant={running ? 'secondary' : 'primary'}
        onClick={running ? onStop : onBake}
      >
        {running ? 'Stop' : 'Bake draft'}
      </Button>
      <div className={styles.note}>
        <span>
          Coarse bake. Run <code>bake-nebula -- {id} --finest 0</code> for the app’s volume.
        </span>
        <CopyButton label="Copy" text={`npm run bake-nebula -- ${id} --finest 0`} />
      </div>
    </div>
  );
}

export default BakeButton;
