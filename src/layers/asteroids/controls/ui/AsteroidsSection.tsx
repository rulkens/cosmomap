import { memo } from 'react';
import Slider from '../../../../../packages/shared/src/components/common/Slider/Slider';
import styles from '../../../../components/common/controlRow.module.css';
import { ASTEROID_CLASSES } from '../../../../data/asteroids/asteroidClasses';
import { ASTEROID_CLASS_LABELS } from '../data/asteroidClassLabels';
import type { AsteroidClass } from '../../../../@types/asteroids/AsteroidClass';
import type { AsteroidsSettings } from '../../@types/AsteroidsSettings';

type AsteroidsSectionProps = {
  items: AsteroidsSettings['items'];
  brightness: number;
  onToggleClass: (cls: AsteroidClass, enabled: boolean) => void;
  onBrightnessChange: (v: number) => void;
};

/** The asteroids' settings: one switch per class and the Layer's own brightness. Props only. */
function AsteroidsSection({
  items,
  brightness,
  onToggleClass,
  onBrightnessChange,
}: AsteroidsSectionProps) {
  return (
    <>
      {ASTEROID_CLASSES.map((cls) => (
        <div className={styles.row} key={cls}>
          <label htmlFor={`toggle-asteroid-class-${cls}`}>{ASTEROID_CLASS_LABELS[cls]}</label>
          <input
            id={`toggle-asteroid-class-${cls}`}
            type="checkbox"
            className={styles.toggle}
            checked={items[cls].enabled}
            onChange={(e) => onToggleClass(cls, e.target.checked)}
          />
        </div>
      ))}
      <div className={styles.row}>
        <Slider
          label="Brightness"
          value={brightness}
          min={0.01}
          max={4}
          step={0.05}
          onChange={onBrightnessChange}
          format={(v) => `${v.toFixed(1)}×`}
        />
      </div>
    </>
  );
}

export default memo(AsteroidsSection);
