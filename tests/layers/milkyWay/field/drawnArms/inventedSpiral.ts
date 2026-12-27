import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { inventGalaxy } from '../../../../../src/layers/milkyWay/document/utils/invent/inventGalaxy';

const packed = (name: string) =>
  gunzipSync(readFileSync(`tools/galaxy-renderer/src/data/${name}.bin`));
const library = {
  donors: JSON.parse(readFileSync('tools/galaxy-renderer/src/data/galaxyDonors.json', 'utf8'))
    .donors,
  irregulars: JSON.parse(packed('galaxyIrregulars').toString()).irregulars,
};

export const invented = (type: string, seed = 7) => inventGalaxy(type, seed, {}, library);
