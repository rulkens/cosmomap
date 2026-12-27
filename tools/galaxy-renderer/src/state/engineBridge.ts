/**
 * connectEngineBridge — the single imperative boundary between the RTK store
 * and the engine handle. Every other module in this tool only ever dispatches
 * actions or reads state; this is the one place that holds a live
 * `GalaxyEngineHandle` and calls its methods.
 *
 * The engine's inputs are derived from the open document, so a change is
 * forwarded when the derived value moved. Sprite params are compared as text:
 * a Map edit rebuilds the params object without changing them, and each send
 * regenerates the sprites.
 */
import type { AppStore } from './createStore';
import type { AppState } from '../../@types/state/AppState';
import type { StructureUnder } from '../../@types/structure/StructureUnder';
import type { UiState } from '../../@types/state/UiState';
import type { ExtraGalaxySpec } from '../../../../src/@types/galaxy/ExtraGalaxySpec';
import type { GalaxyEngineHandle } from '../../@types/engine/GalaxyEngineHandle';
import { buildExtraSpecs } from '../data/buildExtraSpecs';
import { framingDistance } from '../engine/camera/framingDistance';
import { outerRadiusOf } from '../../../../src/services/engine/galaxyGenerator/shared/outerRadiusOf';
import { paramsForEngine } from './document/paramsForEngine';
import { renderForEngine } from './document/renderForEngine';
import { withoutSpriteDust } from './document/withoutSpriteDust';
import { fieldTuningOf } from '../../../../src/layers/milkyWay/document/utils/fieldTuningOf';

const COMPARE_OPEN_INSET_PX = 390;
const COMPARE_CLOSED_INSET_PX = 0;
const REFERENCE_INSET_PX = 340; // the reference thumbnail strip, constant regardless of open/closed

/** The map under the structure lines, only while they are up. */
const mapPreviewOf = (ui: UiState): StructureUnder =>
  ui.editingStructure ? ui.structureUnder : 'galaxy';

export function connectEngineBridge(
  store: AppStore,
  engine: GalaxyEngineHandle,
  /** `linkedView`: the address gave the camera's pose, which the first galaxy then keeps. */
  deps?: { readonly rng?: () => number; readonly linkedView?: boolean },
): () => void {
  const rng = deps?.rng ?? Math.random;

  let prev = store.getState();

  const setInsets = (state: typeof prev): void => {
    // The structure mode hides the right panel on a phone (ControlsPanel.module.css).
    const panelHidden =
      state.ui.editingStructure && globalThis.matchMedia?.('(max-width: 700px)').matches;
    engine.setInsets(
      state.compare.open ? COMPARE_OPEN_INSET_PX : COMPARE_CLOSED_INSET_PX,
      panelHidden ? 0 : REFERENCE_INSET_PX,
    );
  };

  let sentParams = '';
  const sendParams = ({ document }: AppState): void => {
    const { galaxy, look } = document;
    if (!galaxy) return;
    const params = paramsForEngine(galaxy.now, look);
    const text = JSON.stringify(params);
    if (text === sentParams) return;
    sentParams = text;
    void engine.setParams(params);
  };

  /** Extras carry their own params, so the sprite dust pill is put to each of them too. */
  const sendExtras = ({ extras, document }: AppState): void => {
    const specs = extras.enabled ? buildExtraSpecs(extras.count, rng) : [];
    const dust = document.look.sprites.dustEnabled;
    void engine.setExtras(
      dust ? specs : specs.map((spec) => ({ ...spec, params: withoutSpriteDust(spec.params) })),
    );
  };

  const sendDocument = ({ document }: AppState): void => {
    engine.setDocument(document.galaxy?.now ?? null, document.look);
    engine.setFieldTuning(fieldTuningOf(document.look.field));
  };

  /** Every galaxy opens at the same size in view, centred, from whatever angle is current. */
  const frame = ({ ui }: AppState, snap: boolean): void => {
    if (!ui.loaded) return;
    const outer = outerRadiusOf(paramsForEngine(ui.loaded.galaxy, ui.loaded.look));
    engine.setView({ dist: framingDistance(outer), target: [0, 0, 0] }, snap);
  };

  // Initial sync — the boot render, fired immediately like every other
  // reaction below.
  engine.setRender(renderForEngine(prev));
  setInsets(prev);
  engine.setAutoRotate(prev.ui.autoRotate);
  engine.setMapPreview(mapPreviewOf(prev.ui));
  sendDocument(prev);
  sendParams(prev);
  if (!deps?.linkedView) frame(prev, true);

  const unsubscribe = store.subscribe(() => {
    const next = store.getState();

    if (
      next.view !== prev.view ||
      next.debug !== prev.debug ||
      next.document.look !== prev.document.look
    ) {
      engine.setRender(renderForEngine(next));
    }

    if (
      next.document.galaxy?.now !== prev.document.galaxy?.now ||
      next.document.look !== prev.document.look
    ) {
      sendDocument(next);
      sendParams(next);
    }

    if (next.ui.loaded !== prev.ui.loaded) frame(next, false);

    if (next.ui.autoRotate !== prev.ui.autoRotate) {
      engine.setAutoRotate(next.ui.autoRotate);
    }

    if (mapPreviewOf(next.ui) !== mapPreviewOf(prev.ui)) {
      engine.setMapPreview(mapPreviewOf(next.ui));
    }

    if (
      next.compare.open !== prev.compare.open ||
      next.ui.editingStructure !== prev.ui.editingStructure
    ) {
      setInsets(next);
    }

    if (next.compare.viewIntent !== null && next.compare.viewIntent !== prev.compare.viewIntent) {
      engine.setView(next.compare.viewIntent.pose);
    }

    if (
      next.extras.enabled !== prev.extras.enabled ||
      next.extras.regenNonce !== prev.extras.regenNonce ||
      (next.extras.enabled && next.extras.count !== prev.extras.count) ||
      (next.extras.enabled &&
        next.document.look.sprites.dustEnabled !== prev.document.look.sprites.dustEnabled)
    ) {
      sendExtras(next);
    }

    prev = next;
  });

  return unsubscribe;
}
