/**
 * The Local Bubble Layer: an additive Fresnel shell over the baked cavity
 * mesh — one renderer, one asset slot, one pass, one show entry, a toggle row in
 * "Labels & guides" and a DebugPanel tuning section.
 */

import BubbleIcon from '../../components/icons/BubbleIcon/BubbleIcon';
import { defineLayer } from '../../services/engine/layer/defineLayer';
import { localBubbleLayerSettings } from './state/slices';
import { localBubbleVisibility } from './visibility';
import { create } from './create';
import { destroy } from './destroy';
import { localBubbleAssetRows } from './shell/load/localBubbleAssetRows';
import { localBubblePass } from './shell/passes/localBubblePass';
import LocalBubbleTuningSectionContainer from './shell/ui/LocalBubbleTuningSectionContainer';

export const localBubbleLayer = defineLayer({
  name: 'localBubble',
  settings: localBubbleLayerSettings,
  visibility: localBubbleVisibility,
  create,
  destroy,
  passes: (runtime) => [localBubblePass(runtime)],
  assets: localBubbleAssetRows,
  ui: [
    {
      slot: 'layerRow',
      content: { toggle: 'localBubble', title: 'Local Bubble', Icon: BubbleIcon },
    },
    { slot: 'debug', content: LocalBubbleTuningSectionContainer },
  ],
});
