import { nebulaeSlice } from './nebulae/slice';

/** The nebulae Layer's settings tuple, folded into `appSettingsSlices` from here. */
export const nebulaeLayerSettings = [nebulaeSlice] as const;
