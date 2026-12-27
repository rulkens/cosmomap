import type { ReactNode } from 'react';
import cx from 'classnames';
import type { GalaxyReadout } from '../../../@types/engine/GalaxyReadout';
import { GALAXY_PRESETS } from '../../data/galaxyPresets';
import { useAppSelector } from '../../state/hooks';
import { shapeRealText } from '../../utils/shapeRealText';
import styles from './HudPills.module.css';

export type HudPillsProps = {
  readonly readout: GalaxyReadout;
  readonly stars: number;
  readonly dust: number;
};

const count = (n: number): string => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

/** What is worth knowing about the drawn galaxy, which differs by model. */
function HudPills({ readout, stars, dust }: HudPillsProps): ReactNode {
  const model = useAppSelector((state) => state.document.look.model);
  const presetId = useAppSelector((state) => state.ui.presetId);
  const opened = useAppSelector((state) => state.document.galaxy?.now);

  if (model === 'sprites')
    return (
      <span className={styles.pill}>
        {count(stars)} stars · {count(dust)} dust sprites
      </span>
    );
  if (model === 'field') {
    return (
      <span className={styles.pill}>
        {count(readout.light)} light ·{' '}
        {readout.dust === null ? 'dust map' : `${count(readout.dust)} dust`}
      </span>
    );
  }
  if (!opened) return null;
  // An open galaxy says itself what it is and where its maps came from.
  const dustSource = opened.sources['maps.dust'];
  const source = !dustSource
    ? 'No maps'
    : dustSource.kind === 'measured'
      ? 'Measured maps'
      : `Maps ${dustSource.kind}: ${dustSource.from}`;
  const name = opened.name ?? GALAXY_PRESETS.find((preset) => preset.id === presetId)?.label;
  return (
    <>
      <span className={styles.pill}>
        {[name, opened.hubbleType, `radius ${shapeRealText('radiusKpc', opened.radiusKpc)}`]
          .filter(Boolean)
          .join(' · ')}
      </span>
      <span className={styles.pill}>{source}</span>
      <span className={cx(styles.pill, !readout.pending && styles.idle)} role="status">
        Updating dust
      </span>
    </>
  );
}

export default HudPills;
