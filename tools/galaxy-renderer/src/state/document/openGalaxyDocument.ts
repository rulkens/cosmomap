import type { Dispatch } from '@reduxjs/toolkit';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { documentOpened } from '../slices/documentSlice';
import { linkSourceSet, presetSelected } from '../slices/uiSlice';

/**
 * A galaxy document into the store. `from` is where it can be fetched again and the JSON read
 * there: without it (a local file) there is no view link.
 */
export function openGalaxyDocument(
  document: GalaxyDocument,
  dispatch: Dispatch,
  from?: { readonly url: string; readonly json: string },
): void {
  dispatch(presetSelected(''));
  dispatch(documentOpened(document));
  dispatch(linkSourceSet(from ? { preset: from.url, json: from.json } : null));
}
