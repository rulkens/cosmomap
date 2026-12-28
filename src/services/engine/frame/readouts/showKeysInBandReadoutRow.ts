import type { FrameReadoutRow } from '../../../../@types/engine/frame/FrameReadoutRow';
import type { ShowKey } from '../../../../@types/animation/ShowKey';
import { engineShowKeysInBandChanged } from '../../../../state/engine/engineSlice';
import { selectShowKeysInBand } from '../../../../state/engine/selectors';
import { IN_BAND_MIN } from '../../../../data/bands/inBandMin.constants';
import { viewBandOf } from '../../presentation/viewBandOf';
import { sameElements } from '../../../../utils/object/sameElements';

/** Which show switches have something that could draw from this eye, whatever their settings
 * say: the HUD lists these. */
export const showKeysInBandReadoutRow: FrameReadoutRow = {
  publish: (frame, dispatch) => {
    if (!frame.booted) return;
    const eye = { drawCamPos: frame.camPosMpc, snapshot: { bodyStates: frame.bodyStates } };
    const inBand = frame.visibilityEntries.flatMap((entry) => {
      if (!('key' in entry)) return [];
      const open = (entry.items ?? [undefined]).some(
        (item) =>
          viewBandOf(frame.visibilityEntries, entry.key as ShowKey, item, eye) >= IN_BAND_MIN,
      );
      return open ? [entry.key as ShowKey] : [];
    });
    if (!sameElements(selectShowKeysInBand(frame.stored), inBand)) {
      dispatch(engineShowKeysInBandChanged(inBand));
    }
  },
};
