import { fetchGalaxyDocument } from '../../../../src/layers/milkyWay/document/utils/fetchGalaxyDocument';
import { GALAXY_PRESETS } from '../data/galaxyPresets';
import { galaxyPresetOfUrl } from '../presets/galaxyPresetOfUrl';
import { openGalaxyDocument } from '../state/document/openGalaxyDocument';
import type { AppStore } from '../state/createStore';
import type { Invention } from '../../@types/link/Invention';
import { openInventedGalaxy } from '../state/invent/openInventedGalaxy';
import { comparePanelToggled } from '../state/slices/compareSlice';
import { openProblemSet, presetSelected } from '../state/slices/uiSlice';
import { applyLinkSet } from './applyLinkSet';
import { checkedInvention } from './check/checkedInvention';
import { contentHash } from './contentHash';
import { oldInventionOf } from './oldInventionOf';

/** What a bare address opens: always the same invented spiral. */
const START: Invention = { hubbleType: 'Sb', seed: 7, draw: {} };

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Puts a link's galaxy and settings in the store, before the engine first reads it: the file or
 * the invention it names, then the link's differences, once. The camera (`view`) is the
 * Viewport's.
 *
 * @note Never rejects: the page renders after it, so a link that cannot be read opens the default
 * galaxy and says why.
 */
export async function openViewLink(link: string, store: AppStore): Promise<void> {
  const [search = '', fragment = ''] = link.split('#');
  const params = new URLSearchParams(search);
  // `?preset=/@fs/<absolute path>` also opens any galaxy document of this checkout.
  const asked = params.get('preset');
  const listed = asked ? galaxyPresetOfUrl(asked, GALAXY_PRESETS) : undefined;
  const url = listed ? asked!.replace(/[^/]*$/, listed.id) : asked;
  const set = new URLSearchParams(fragment).get('set');
  let fileChanged = false;
  let problem = '';
  try {
    if (url) {
      const { document, text } = await fetchGalaxyDocument(url);
      openGalaxyDocument(document, store.dispatch, { url, json: text });
      const hash = params.get('h');
      fileChanged = !!hash && hash !== contentHash(text);
      if (fileChanged) {
        console.warn(`Galaxy Renderer: ${url} has changed since the link was made`);
      }
      if (listed) store.dispatch(presetSelected(listed.id));
    } else {
      // A link to an invented galaxy says what it was made from.
      const made = params.get('new');
      const invention = made ? JSON.parse(made) : (oldInventionOf(set) ?? START);
      await openInventedGalaxy(store.dispatch, checkedInvention(invention));
    }
  } catch (error) {
    problem = `The link's galaxy could not be opened: ${reason(error)}`;
  }
  if (problem) {
    // The differences mean nothing over another galaxy.
    try {
      await openInventedGalaxy(store.dispatch, START);
      problem += '. Showing the default galaxy.';
    } catch (error) {
      problem += `. No galaxy could be drawn: ${reason(error)}`;
    }
  } else if (set) {
    try {
      problem = applyLinkSet(set, store, fileChanged);
    } catch (error) {
      problem = `The link's settings could not be applied: ${reason(error)}`;
    }
  }
  if (problem) {
    console.warn(`Galaxy Renderer: ${problem}`);
    store.dispatch(openProblemSet(problem));
  }
  if (params.get('compare') === '1') store.dispatch(comparePanelToggled());
}
