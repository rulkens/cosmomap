import seed from '../../../../data/seeds/famous_galaxies.seed.json';
import { galaxyNameKey } from './galaxyNameKey';

/** The famous-galaxy seed's row for a file stem, by id or by any of its names. */
export function famousGalaxyOfStem(stem: string): (typeof seed)[number] | undefined {
  return (
    seed.find((galaxy) => galaxy.id === stem) ??
    seed.find((galaxy) => galaxy.names.some((name) => galaxyNameKey(name) === galaxyNameKey(stem)))
  );
}
