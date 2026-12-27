/**
 * writeSharpDustMaps — `<id>/derived/sharp.f32` (buildSharpDust.py, 1536 x 512) to the dust map of
 * `<id>/measured/dustMap.json`, its nucleus capped, with the dust amount of `sharp.json`.
 * Kept at the ISM map's own size, which the renderer reads past the dust net, so no invented x2.
 * Its mapLook takes dustDetail 0: the height noise reads as a 100 pc mesh over measured dust.
 * Usage: npx tsx tools/galaxy-dust/writeSharpDustMaps.ts <galaxyDustDir> <id>...
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ISM_MAP_AZ } from '../../src/layers/milkyWay/field/ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../src/layers/milkyWay/field/ismMap/data/ismMapRings';
import { encodeGalaxyMap } from '../../src/utils/galaxy/encodeGalaxyMap';
import { capNucleusColumn } from './utils/capNucleusColumn';
import { UNCAPPED_NUCLEI } from './utils/uncappedNuclei.constants';
import { writeMeasurements } from './utils/writeMeasurements';

const R_MIN = 0.02;

const AMOUNT_FROM = {
  photo: 'amount at which the lanes leave the de-reddened red light',
  typical: "amount typical of the type: the photo's lanes give none",
  column: 'A_V of the dust maps over the disc, in renderer units',
  published: 'published dust mass over the disc, scaled to extinction as Dalcanton+2015 measure it',
};

const [dustDir, ...ids] = process.argv.slice(2);

for (const id of ids) {
  const bytes = new Uint8Array(readFileSync(join(dustDir!, id, 'derived', 'sharp.f32')));
  const column = new Float32Array(bytes.buffer);
  if (column.length !== ISM_MAP_AZ * ISM_MAP_RINGS) throw new Error(`${id}: sharp.f32 size`);
  const capped = UNCAPPED_NUCLEI.includes(id)
    ? column
    : capNucleusColumn(column, ISM_MAP_AZ, R_MIN);
  const amount = JSON.parse(readFileSync(join(dustDir!, id, 'derived', 'sharp.json'), 'utf8')) as {
    meanAv: number;
    from: keyof typeof AMOUNT_FROM;
    map?: string;
  };
  const source = { kind: 'measured' as const, from: amount.map ?? 'JWST and wide-field maps' };
  const amountSource = {
    kind:
      amount.from === 'typical' || amount.from === 'published'
        ? amount.from
        : ('measured' as const),
    from: AMOUNT_FROM[amount.from],
  };
  writeMeasurements(dustDir!, id, 'dustMap', {
    'dust.meanAv': { value: amount.meanAv, source: amountSource },
    'maps.dust': {
      value: encodeGalaxyMap(
        capped,
        { kind: 'polar', columns: ISM_MAP_AZ, rings: ISM_MAP_RINGS, rMin: R_MIN },
        'light',
      ),
      source,
    },
  });
  writeFileSync(join(dustDir!, id, 'measured', 'mapLook.json'), '{ "dustDetail": 0 }\n');
  console.log(id, `${ISM_MAP_AZ} x ${ISM_MAP_RINGS}`);
}
