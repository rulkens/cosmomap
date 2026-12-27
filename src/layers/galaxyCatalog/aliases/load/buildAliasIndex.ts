/**
 * Pure alias-row builder: joins the PGC→names alias map against every pgc-claiming source's
 * `hasDurableId`, so the palette lists a name only when a loaded source holds that galaxy. One
 * row per (source, pgc), its chip the source label: sources by claim rank, rows in alias-file
 * order within a source; equal-score palette ties may come in that order.
 */

import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { BuildAliasIndexInput } from '../@types/BuildAliasIndexInput';
import { encodeGalaxyId } from '../../selection/utils/encodeGalaxyId';
import { GALAXY_CATALOG_SOURCE_RECORD } from '../../sources/galaxyCatalogSourceRecord';
import { durableIdClaimants } from '../utils/durableIdClaimants';

export function buildAliasIndex(input: BuildAliasIndexInput): LayerSearchEntry[] {
  const { records, aliasMap } = input;
  const out: LayerSearchEntry[] = [];
  for (const record of durableIdClaimants(records, 'pgc')) {
    for (const [pgc, names] of aliasMap) {
      if (pgc === 0n || names.length === 0) continue; // no HyperLEDA match / key without values
      if (!record.hasDurableId(`pgc-${pgc}`)) continue;
      // ra/dec/distMpc are unused: a PGC objId (> 0) takes the catalog-id rung
      // before the pos@ rung.
      const id = encodeGalaxyId({
        source: record.source,
        famousId: null,
        objId: pgc,
        ra: 0,
        dec: 0,
        distMpc: 0,
      });
      out.push({
        id,
        names,
        class: 'catalog',
        chip: GALAXY_CATALOG_SOURCE_RECORD[record.source].label,
      });
    }
  }
  return out;
}
