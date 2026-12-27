import type { ReactNode } from 'react';
import Button from '@cosmomap/shared/src/components/common/Button/Button';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import ParamSlider from '@cosmomap/shared/src/components/common/ParamSlider/ParamSlider';
import SliderGroup from '@cosmomap/shared/src/components/common/SliderGroup/SliderGroup';
import TonemapSelect from '@cosmomap/shared/src/components/TonemapSelect/TonemapSelect';
import type { NebulaPost } from '../../../@types/engine/NebulaPost';
import type { NebulaView } from '../../../@types/engine/NebulaView';
import type { NebulaVolumeChoice } from '../../../@types/engine/NebulaVolumeChoice';
import { CAMERA_VIEWS } from './data/cameraViews.constants';
import { VOLUME_CHOICES } from './data/volumeChoices.constants';
import styles from './ViewSection.module.css';

export type ViewSectionProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly choice: NebulaVolumeChoice;
  readonly hasDraft: boolean;
  readonly post: NebulaPost;
  readonly onView: (view: NebulaView) => void;
  readonly onChoose: (choice: NebulaVolumeChoice) => void;
  readonly onPost: (patch: Partial<NebulaPost>) => void;
};

function ViewSection({
  open,
  onToggle,
  choice,
  hasDraft,
  post,
  onView,
  onChoose,
  onPost,
}: ViewSectionProps): ReactNode {
  return (
    <CollapsibleSection title="VIEW" open={open} onToggle={onToggle}>
      <SliderGroup title="Camera">
        <div className={styles.row}>
          {CAMERA_VIEWS.map(({ view, label }) => (
            <Button key={label} onClick={() => onView(view)}>
              {label}
            </Button>
          ))}
        </div>
      </SliderGroup>
      <SliderGroup title="Volume">
        <div className={styles.row}>
          {VOLUME_CHOICES.map((entry) => (
            <Button
              key={entry.choice}
              variant={choice === entry.choice ? 'primary' : 'secondary'}
              aria-pressed={choice === entry.choice}
              disabled={entry.choice === 'draft' && !hasDraft}
              title={entry.choice === 'draft' && !hasDraft ? 'No draft baked yet' : undefined}
              onClick={() => onChoose(entry.choice)}
            >
              {entry.label}
            </Button>
          ))}
        </div>
      </SliderGroup>
      <SliderGroup title="Tone map (not saved)">
        <label className={styles.field}>
          Curve
          <TonemapSelect value={post.curve} onChange={(curve) => onPost({ curve })} />
        </label>
        <ParamSlider
          label="Bloom"
          path="post.bloom"
          value={post.bloom}
          min={0}
          max={2}
          step={0.01}
          onChange={(bloom) => onPost({ bloom })}
        />
      </SliderGroup>
    </CollapsibleSection>
  );
}

export default ViewSection;
