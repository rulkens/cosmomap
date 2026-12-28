/**
 * FieldSection — the FLUX FIELD group: the analytic field's base/warped-disc
 * toggle (the header pill; arms live in `ArmFieldSection`).
 * Ring layout is frozen in `galaxyFieldMixture.ts` (`pushWarpedOuterDisc`),
 * not a separately tunable part, so this section owns the part toggle only,
 * never ring shape.
 *
 * `engineBridge` forwards changes to `engine.setFieldTuning`, a CPU-side
 * rebuild from the geometry the last `setParams` cached — no GPU dispatch.
 * Arm blob count is derived per arm and budget-clamped
 * (`deriveArmBlobCount`), so this readout states only the static part.
 */
import type { ReactNode } from 'react';
import {
  RING_BLOBS_PER_RING,
  WARP_RING_COUNT,
} from '../../../../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { fieldTuningPatched } from '../../state/slices/documentSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import PanelSection from '../PanelSection/PanelSection';
import Readout from '../Readout/Readout';
import { useRestore } from '../../state/useRestore';
import FluxFieldIcon from '../../../../../packages/shared/src/components/icons/FluxFieldIcon/FluxFieldIcon';

const OTHER_COMPONENTS = 8; // 4 inner disc + 2 bulge + 1 bar + 1 halo, unconditional
const WARPED_DISC_BLOBS = WARP_RING_COUNT * RING_BLOBS_PER_RING;

function FieldSection(): ReactNode {
  const dispatch = useAppDispatch();
  const disc = useAppSelector((state) => state.document.look.field.tuning.disc);
  const open = useAppSelector((state) => state.ui.openSections.field);
  const smoothFieldBlobs = disc.enabled ? OTHER_COMPONENTS + WARPED_DISC_BLOBS : 0;

  const onReset = useRestore(['document.look.field.tuning.disc']);

  return (
    <PanelSection
      title="FLUX FIELD"
      icon={<FluxFieldIcon size={14} />}
      onReset={onReset}
      open={open}
      onToggle={() => dispatch(sectionToggled('field'))}
      headerToggle={disc.enabled}
      onHeaderToggleChange={(value) =>
        dispatch(fieldTuningPatched({ disc: { ...disc, enabled: value } }))
      }
      copyPayload={{ fieldTuning: { disc } }}
    >
      <Readout
        title="Smooth field blobs"
        rows={[
          ['base', String(disc.enabled ? OTHER_COMPONENTS : 0)],
          ['warped outer disc', String(disc.enabled ? WARPED_DISC_BLOBS : 0)],
          ['arms', 'from pitch and width, capped'],
        ]}
        total={['smooth field', String(smoothFieldBlobs)]}
      />
    </PanelSection>
  );
}

export default FieldSection;
