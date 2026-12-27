import { parseGalaxyDocument } from '../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { serializeGalaxyDocument } from '../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { fieldParamsOf } from '../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import type { GalaxyDocument } from '../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { PICTURE_LINK_RULES } from '../data/pictureLinkRules.constants';
import { applyGalaxyParams } from '../state/document/applyGalaxyParams';
import type { AppStore } from '../state/createStore';
import { debugPatched } from '../state/slices/debugSlice';
import {
  galaxyEdited,
  galaxyParamsApplied,
  lookModelSet,
  lookPatched,
} from '../state/slices/documentSlice';
import { extrasCountSet, extrasToggled } from '../state/slices/extrasSlice';
import { viewPatched } from '../state/slices/viewSlice';
import { armsFromWire } from './armsFromWire';
import { armsHash } from './armsHash';
import { armsToWire } from './armsToWire';
import { checkedLinkValues } from './check/checkedLinkValues';
import { galaxyLinkRules } from './check/galaxyLinkRules';
import { paramLinkRules } from './check/paramLinkRules';
import { galaxyFromWire } from './galaxyFromWire';
import { ignoredKeys } from './ignoredKeys';
import { isPlainObject } from './isPlainObject';
import { mergeWire } from './mergeWire';

/** Throws what is wrong with a galaxy and look a link would leave in the store. */
const readable = ({ galaxy, look }: Pick<GalaxyDocument, 'galaxy' | 'look'>) =>
  parseGalaxyDocument(serializeGalaxyDocument({ version: 6, galaxy, look }));

/**
 * A link's `set`, laid once over what the link's galaxy opened as. Over other arms than it was
 * made on, its curves are left out: their ids and points may mean something else. A link without
 * the arms' hash goes by whether the file changed. Returns what could not be read, or ''.
 */
export function applyLinkSet(set: string, store: AppStore, fileChanged: boolean): string {
  let patch: unknown;
  try {
    patch = JSON.parse(set);
  } catch {
    patch = null;
  }
  if (!isPlainObject(patch)) return "The link's settings could not be read";
  const { document } = store.getState();
  if (!document.galaxy) return '';
  const bag = (key: string) => (isPlainObject(patch[key]) ? patch[key] : {});
  const refused: string[] = ['a', 'm', 'k', 'p'].filter(
    (key) => patch[key] !== undefined && !isPlainObject(patch[key]),
  );
  const ignored: string[] = [];
  const checked = (...args: Parameters<typeof checkedLinkValues>) => {
    const found = checkedLinkValues(...args);
    refused.push(...found.refused);
    ignored.push(...found.ignored);
    return found.values;
  };
  const why = (error: unknown) => (error instanceof Error ? error.message : String(error));

  const base = document.galaxy.now;
  const rules = galaxyLinkRules(base, bag('g').radiusKpc);
  const written = galaxyFromWire(base, checked(patch.g, rules, 'g'));
  ignored.push(...written.ignored);
  store.dispatch(galaxyEdited({ galaxy: written.galaxy, step: 'link' }));

  const [arms, mapCurves] = [bag('a'), bag('m')];
  if (Object.keys(arms).length + Object.keys(mapCurves).length > 0) {
    const stale =
      patch.ah === undefined ? fileChanged : patch.ah !== armsHash(armsToWire(written.galaxy));
    if (stale) {
      console.warn('Galaxy Renderer: the link’s arm edits were left out: the arms have changed');
    } else {
      try {
        const galaxy = armsFromWire(written.galaxy, arms, mapCurves);
        readable({ galaxy, look: document.look });
        store.dispatch(galaxyEdited({ galaxy, step: 'link' }));
      } catch (error) {
        refused.push(`a (${why(error)})`);
      }
    }
  }
  const now = store.getState().document.galaxy!.now;

  // Through the parser: a look a link made wrong must not reach the panel.
  try {
    const look = mergeWire(document.look, bag('k')) as typeof document.look;
    const parsed = readable({ galaxy: now, look }).look;
    ignored.push(...ignoredKeys(bag('k'), parsed, 'k'));
    // As a choice of model: its opening bloom goes on, under whatever `v` says below.
    store.dispatch(lookModelSet(parsed.model));
    store.dispatch(lookPatched(parsed));
  } catch (error) {
    refused.push(`k (${why(error)})`);
  }

  // Old links only: see `oldInventionOf`. Their `f` set field knobs that no longer exist.
  if (isPlainObject(patch.p)) {
    const { galaxy, look } = store.getState().document;
    const held = fieldParamsOf(galaxy!.now, look.recipe, look.sprites.legacy);
    const knobs = {
      shared: checked(patch.p.shared, paramLinkRules(held.shared, 'shared'), 'p.shared'),
      legacy: checked(patch.p.legacy, paramLinkRules(held.legacy, 'legacy'), 'p.legacy'),
    };
    try {
      readable(applyGalaxyParams(galaxy!.now, look, knobs));
      store.dispatch(galaxyParamsApplied({ patch: knobs, step: 'link' }));
    } catch (error) {
      refused.push(`p (${why(error)})`);
    }
  }

  store.dispatch(viewPatched(checked(patch.v, PICTURE_LINK_RULES.v, 'v')));
  store.dispatch(debugPatched(checked(patch.d, PICTURE_LINK_RULES.d, 'd')));
  const { enabled, count } = checked(patch.x, PICTURE_LINK_RULES.x, 'x');
  if (enabled !== undefined) store.dispatch(extrasToggled(enabled as boolean));
  if (count !== undefined) store.dispatch(extrasCountSet(count as number));

  ignored.push(
    ...Object.keys(patch).filter(
      (key) =>
        ![...(patch.p ? ['p', 'f'] : []), 'g', 'a', 'm', 'ah', 'k', 'v', 'd', 'x'].includes(key),
    ),
  );
  if (ignored.length > 0) {
    console.warn(`Galaxy Renderer: the link's ${ignored.join(', ')} did not apply`);
  }
  return refused.length > 0 ? `Parts of the link could not be read: ${refused.join(', ')}` : '';
}
