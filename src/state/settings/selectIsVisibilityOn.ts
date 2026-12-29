import { selectSettings } from './selectSettings';
import { isVisibilityAddressOn } from '../../utils/visibility/isVisibilityAddressOn';
import type { ScopedVisibilityAddress } from '../../@types/animation/ScopedVisibilityAddress';
import type { VisibilityAddress } from '../../@types/animation/VisibilityAddress';
import type { RootState } from '../../store/types';

// Own file: Layer UI imports `selectors.ts`, and this pulls in the registry composed from the Layers.
/** Whether one visibility address reads as on. */
export const selectIsVisibilityOn = (
  state: RootState,
  address: VisibilityAddress | ScopedVisibilityAddress,
): boolean => isVisibilityAddressOn(selectSettings(state), address);
