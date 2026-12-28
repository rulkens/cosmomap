/**
 * FlowSectionContainer — store boundary for the flow settings. `selectFlow` has a second
 * subscriber, `FlowTuningSectionContainer`; each re-renders only its own subtree.
 */

import { memo, useCallback } from 'react';
import FlowSection from './FlowSection';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { selectFlow } from '../../state/flow/selectors';
import { setFlow } from '../../state/flow/slice';
import type { FlowFieldDefaults } from '../../@types/FlowFieldDefaults';

function FlowSectionContainer(): React.ReactElement {
  const dispatch = useAppDispatch();
  const flow = useAppSelector(selectFlow);

  const onFlowChange = useCallback(
    (patch: Partial<FlowFieldDefaults>) => dispatch(setFlow(patch)),
    [dispatch],
  );

  return <FlowSection flow={flow} onFlowChange={onFlowChange} />;
}

export default memo(FlowSectionContainer);
