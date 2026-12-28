import { expect, it } from 'vitest';
import { reuseEqualInput } from '../../../../../../src/layers/milkyWay/models/build/utils/reuseEqualInput';
import { fieldMixtureInputOf } from '../../../../../../src/layers/milkyWay/models/field/stages/utils/fieldMixtureInputOf';
import { milkyWayFieldTuningFor } from '../../../../../../src/layers/milkyWay/models/field/utils/milkyWayFieldTuningFor';

it('reuses the previous object for every deep-equal sub-object and only the moved path is new', () => {
  const prev = structuredClone(fieldMixtureInputOf(milkyWayFieldTuningFor()(true, 1)));
  const next = structuredClone(prev) as { -readonly [K in keyof typeof prev]: (typeof prev)[K] };
  next.fieldTuning = {
    ...next.fieldTuning,
    arms: { ...next.fieldTuning.arms, widthScale: next.fieldTuning.arms.widthScale + 1 },
  };
  const shared = reuseEqualInput(prev, next);
  expect(shared.geometry).toBe(prev.geometry);
  expect(shared.fieldTuning.disc).toBe(prev.fieldTuning.disc);
  expect(shared.fieldTuning.arms).not.toBe(prev.fieldTuning.arms);
  expect(shared.fieldTuning).not.toBe(prev.fieldTuning);
  expect(reuseEqualInput(prev, structuredClone(prev))).toBe(prev);
});
