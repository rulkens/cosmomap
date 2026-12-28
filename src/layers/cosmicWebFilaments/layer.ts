/**
 * The cosmicWebFilaments Layer: the DisPerSE cosmic-web skeleton — one
 * renderer, one pass, one asset slot, one show entry, one source and its own
 * SettingsPanel section (a sibling of `cosmicWebDensity`'s, not a shared
 * one — the Style-picker shortcut that once batched both masters is gone).
 */

import FilamentsIcon from '../../components/icons/FilamentsIcon/FilamentsIcon';
import { defineLayer } from '../../services/engine/layer/defineLayer';
import { cosmicWebFilamentsLayerSettings } from './state/slices';
import { cosmicWebFilamentsVisibility } from './visibility';
import { FILAMENTS_SOURCE_ROWS } from './sources/filamentsSourceRows';
import { create } from './create';
import { destroy } from './destroy';
import { filamentsAssetRows } from './filaments/load/filamentsAssetRows';
import { filamentsPass } from './filaments/passes/filamentsPass';
import CosmicWebFilamentsSectionContainer from './filaments/ui/CosmicWebFilamentsSectionContainer';

export const cosmicWebFilamentsLayer = defineLayer({
  name: 'cosmicWebFilaments',
  settings: cosmicWebFilamentsLayerSettings,
  visibility: cosmicWebFilamentsVisibility,
  sources: FILAMENTS_SOURCE_ROWS,
  create,
  destroy,
  passes: (runtime) => [filamentsPass(runtime)],
  assets: filamentsAssetRows,
  ui: [
    {
      slot: 'layerRow',
      content: {
        toggle: 'cosmicWebFilaments',
        title: 'Cosmic web filaments',
        Icon: FilamentsIcon,
        Component: CosmicWebFilamentsSectionContainer,
      },
    },
  ],
});
