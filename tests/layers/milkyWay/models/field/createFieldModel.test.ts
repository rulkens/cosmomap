import { fake } from '../../../../helpers/fake';
/**
 * The field as a `GalaxyModel`: a frame only once it has all it samples, and a composite that adds
 * the targets its one plan names.
 */
import { describe, expect, it, vi } from 'vitest';
import { fakeGpuDevice } from '../../../../helpers/gpu/fakeGpuDevice';
import { createFieldModel } from '../../../../../src/layers/milkyWay/models/field/createFieldModel';
import { fieldDrawable } from '../../../../../src/layers/milkyWay/models/field/stages/utils/fieldDrawable';
import { APP_FIELD_TARGET_IDS } from '../../../../../src/layers/milkyWay/models/field/data/appFieldTargetIds';
import { DUST_MAP_FORMAT } from '../../../../../src/layers/milkyWay/models/field/data/dustMapFormat.constants';
import { milkyWayFieldTuningFor } from '../../../../../src/layers/milkyWay/models/field/utils/milkyWayFieldTuningFor';
import type { GalaxyView } from '../../../../../src/layers/milkyWay/models/@types/GalaxyView';

vi.mock('../../../../../src/layers/milkyWay/models/field/stages/utils/syncField', () => ({
  syncField: vi.fn(() => ({ pending: false, rebuilt: {} })),
}));
vi.mock('../../../../../src/layers/milkyWay/models/field/stages/utils/fieldDrawable', () => ({
  fieldDrawable: vi.fn(() => true),
}));
vi.mock('../../../../../src/layers/milkyWay/models/field/utils/planField', () => ({
  planField: vi.fn(() => ({
    encodes: ['dustMap', 'field', 'shells'],
    composites: ['field', 'shells'],
    youngDiscFade: 1,
  })),
}));

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createFieldModel', () => {
  it('has no frame until drawable, then composites every planned target', async () => {
    const model = createFieldModel(
      fakeGpuDevice(),
      { hdrFormat: 'rgba16float', dustMapFormat: DUST_MAP_FORMAT },
      { targetIds: APP_FIELD_TARGET_IDS, onLanded: () => {}, onModelLanded: () => {} },
    );
    const tuning = milkyWayFieldTuningFor()(true, 1);
    model.sync(tuning, [0, 0, 0]);
    await settle();

    vi.mocked(fieldDrawable).mockReturnValueOnce(false);
    expect(model.sync(tuning, [0, 0, 0]).frame).toBeNull();

    const added: string[] = [];
    const view = fake<GalaxyView>({
      targets: {
        viewOf: (id: string) => ({ id }) as unknown as GPUTextureView,
        layerViewOf: () => ({}) as GPUTextureView,
        sizeOf: () => ({ width: 1, height: 1 }),
      },
    });
    model
      .sync(tuning, [0, 0, 0])
      .frame!.composite({} as GPURenderPassEncoder, view, (target) =>
        added.push((target as unknown as { id: string }).id),
      );
    expect(added).toEqual(['mw-field-field', 'mw-field-shells']);
  });
});
