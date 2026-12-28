/**
 * Construct an IAU-style coordinate-based galaxy designation, prefixed by
 * the galaxy catalog's canonical short name.
 *
 * IAU recommends galaxy catalog name + "J" + truncated coords as a stable, source-
 * derived identifier when no internal catalog ID is preferred — that's the
 * convention SDSS, 2MASS, etc. all follow.  Reusing the format across our
 * galaxy catalogs keeps the headline string visually consistent (same length, same
 * truncation rules) while still telling the user which catalog the row
 * actually came from.
 *
 * Per-galaxy catalog prefixes live on `GALAXY_CATALOG_SOURCE_RECORD[source].iauPrefix`
 * (e.g. SDSS → "SDSS J…", 2MRS → "2MASX J…", Milliquas → "MQ J…").
 *
 * The coordinate part itself is identical across galaxy catalogs and lives in
 * `iauRaDecSuffix.ts` so any consumer that needs to glue a non-galaxy catalog
 * prefix (e.g. Milliquas's per-row `parentSurveyByte`-derived prefix)
 * onto the same coord string can share the emitter byte-for-byte.
 *
 * Reference: SDSS DR18 naming conventions,
 * https://www.sdss.org/dr18/help/glossary/#name
 */

import { iauRaDecSuffix } from './iauRaDecSuffix';
import { GALAXY_CATALOG_SOURCE_RECORD } from '../../../sources/galaxyCatalogSourceRecord';
import type { GalaxyCatalogId } from '../../../@types/GalaxyCatalogId';

/**
 * Galaxy catalog-aware IAU designation.  Returns "<prefix> J<RA><Dec>" where the
 * prefix matches the source's canonical short name.
 */
export function iauName(source: GalaxyCatalogId, raDeg: number, decDeg: number): string {
  return `${GALAXY_CATALOG_SOURCE_RECORD[source].iauPrefix} ${iauRaDecSuffix(raDeg, decDeg)}`;
}
