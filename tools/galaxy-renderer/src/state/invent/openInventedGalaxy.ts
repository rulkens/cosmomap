import type { Dispatch } from '@reduxjs/toolkit';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { runTask } from '../../../../../src/services/taskPool/runTask';
import type { GalaxyDonor } from '../../../../../src/layers/milkyWay/field/guideDonor/@types/GalaxyDonor';
import type { Invention } from '../../../@types/link/Invention';
import donorLibrary from '../../data/galaxyDonors.json';
import { loadGalaxyIrregulars } from './loadGalaxyIrregulars';
import { documentOpened } from '../slices/documentSlice';
import { linkSourceSet, presetSelected } from '../slices/uiSlice';
import { claimOpen } from '../document/claimOpen';
import { withFieldKnobs } from './withFieldKnobs';

/**
 * Invents a galaxy off the main thread and opens it, to be drawn by the invention's model. False
 * when something else was asked for in the meantime.
 */
export async function openInventedGalaxy(
  dispatch: Dispatch,
  invention: Invention,
): Promise<boolean> {
  const current = claimOpen();
  const { hubbleType, seed, draw, model = DEFAULT_GALAXY_LOOK.model } = invention;
  const irregulars = await loadGalaxyIrregulars();
  // JSON types a shell row as a list of numbers.
  const donors = donorLibrary.donors as unknown as GalaxyDonor[];
  const galaxy = await runTask('inventGalaxy', hubbleType, seed, draw, { donors, irregulars });
  if (!current()) return false;
  const document = withFieldKnobs(
    { version: 7, galaxy, look: { ...DEFAULT_GALAXY_LOOK, model } },
    invention.random,
  );
  dispatch(presetSelected(''));
  dispatch(documentOpened(document));
  const json = serializeGalaxyDocument(document);
  dispatch(linkSourceSet({ preset: null, json, invented: invention }));
  return true;
}
