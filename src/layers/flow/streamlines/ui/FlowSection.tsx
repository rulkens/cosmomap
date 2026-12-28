/** FlowSection — the CF4++ flow overlay's settings: the look controls in `FlowRow`. Props only. */

import { memo } from 'react';
import type { FlowSettings } from '../../@types/FlowSettings';
import type { FlowFieldDefaults } from '../../@types/FlowFieldDefaults';
import FlowRow from './FlowRow';

// ── Props ──────────────────────────────────────────────────────────────────────

export type FlowSectionProps = {
  /** Current flow state: master enable + all look/motion knobs. */
  flow: FlowSettings;
  /** Called whenever a FlowRow look/motion knob changes. */
  onFlowChange: (patch: Partial<FlowFieldDefaults>) => void;
};

// ── FlowSection ────────────────────────────────────────────────────────────────

function FlowSection({ flow, onFlowChange }: FlowSectionProps) {
  return <FlowRow flow={flow} onChange={onFlowChange} />;
}

export default memo(FlowSection);
