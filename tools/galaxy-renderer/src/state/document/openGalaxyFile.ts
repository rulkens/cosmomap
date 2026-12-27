import type { Dispatch } from '@reduxjs/toolkit';
import { parseGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { documentOpened } from '../slices/documentSlice';
import { linkSourceSet, presetSelected } from '../slices/uiSlice';

/**
 * A galaxy document into the store; what is wrong with the text when it is none, else null.
 * `url` is where the file can be fetched again: without one (a local file) there is no view link.
 */
export function openGalaxyFile(json: string, dispatch: Dispatch, url?: string): string | null {
  let document;
  try {
    document = parseGalaxyDocument(json);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  dispatch(presetSelected(''));
  dispatch(documentOpened(document));
  dispatch(linkSourceSet(url ? { preset: url, json } : null));
  return null;
}
