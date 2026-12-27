import type { GalaxyBenchHooks } from '../../../@types/engine/GalaxyBenchHooks';
import type { GalaxyDescription } from '../../../../../src/@types/galaxy/GalaxyDescription';
import type { AssetSlot } from '../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldModelAsset } from '../../../../../src/layers/milkyWay/field/@types/FieldModelAsset';
import type { FieldRebuilt } from '../../../../../src/layers/milkyWay/field/stages/@types/FieldRebuilt';
import type { FieldRig } from '../../../../../src/layers/milkyWay/field/stages/@types/FieldRig';
import type { FieldState } from '../../../../../src/layers/milkyWay/field/stages/@types/FieldState';
import { ready } from '../../../../../src/services/gpu/ready';
import { ismTexture } from '../../../../../src/layers/milkyWay/field/ismMap/resident/utils/ismTexture';
import { dispatchIsmMapOutput } from '../../../../../src/layers/milkyWay/field/ismMap/render/dispatch/dispatchIsmMapOutput';
import { dispatchRingMeans } from '../../../../../src/layers/milkyWay/field/ismMap/render/dispatch/dispatchRingMeans';
import { ismMapGridRadiusOrDefault } from '../../../../../src/layers/milkyWay/field/ismMap/utils/ismMapGridRadiusOrDefault';
import { ISM_MAP_AZ } from '../../../../../src/layers/milkyWay/field/ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../../../../src/layers/milkyWay/field/ismMap/data/ismMapRings';
import { armRidgeCurvePoint } from '../../../../../src/layers/milkyWay/field/arms/utils/armRidgeCurvePoint';
import { readRgba16f } from './readRgba16f';

// Chromium's own; `f32ToF16Bits` allocates per call, a second's work over a whole map.
declare const Float16Array: { new (length: number): Float32Array };

const QUIET_FRAMES = 2;
const TEXELS = ISM_MAP_AZ * ISM_MAP_RINGS;

/**
 * the engine's side of `bench/`: a "nothing left to build" signal, the ISM
 * map substitute, and float readbacks. The substitute writes the map texture the `ismMap` stage
 * row writes, redoes that row's two derived bakes and moves its ledger token, so every
 * downstream row and reader takes it up with no change to the field's own code.
 */
export function createBenchHooks(deps: {
  readonly device: GPUDevice;
  readonly rig: FieldRig;
  readonly fieldState: FieldState;
  readonly fieldModelSlot: AssetSlot<FieldModelAsset | null, unknown>;
  readonly geometry: () => GalaxyDescription | null;
  readonly dustMapTex: () => GPUTexture;
}): {
  readonly hooks: GalaxyBenchHooks;
  /** Once a frame, after `syncField` and before the frame's encoder. */
  afterSync(rebuilt: FieldRebuilt, pending: boolean): void;
} {
  const { device, rig, fieldState, fieldModelSlot } = deps;
  let substitute: Float32Array | null = null;
  let dirty = false;
  let applying = false;
  let quiet = 0;

  const busy = (kind: string): boolean => kind === 'loading' || kind === 'committing';

  /** False while the renderers or the galaxy are not there yet. */
  function apply(map: Float32Array): boolean {
    const geometry = deps.geometry();
    const ism = ready(device, rig.ism);
    if (!ism || !geometry || !fieldState.active || !fieldState.committed) return false;
    const texture = ismTexture(ism, 'map');
    const texels = new Float16Array(TEXELS * 4);
    const finish = (): void => {
      device.queue.writeTexture({ texture }, texels, { bytesPerRow: ISM_MAP_AZ * 8 }, [
        ISM_MAP_AZ,
        ISM_MAP_RINGS,
      ]);
      const enc = device.createCommandEncoder({ label: 'galaxy:benchSubstitute' });
      const pass = enc.beginComputePass();
      dispatchIsmMapOutput(pass, ism);
      dispatchRingMeans(pass, ism);
      pass.end();
      device.queue.submit([enc.finish()]);
      fieldState.ledger.tokens.set('ismMap', {});
      void fieldState.ismCopy.load(ismMapGridRadiusOrDefault(geometry));
    };
    if (map.length === TEXELS * 4) {
      texels.set(map);
      finish();
      return true;
    }
    // Dust only: keep the generated stars and activity, which the map texture still holds
    // (the stage row has just rewritten it, or nothing has since the last substitute).
    applying = true;
    void readRgba16f(device, texture).then(({ data }) => {
      texels.set(data);
      for (let i = 0; i < TEXELS; i++) texels[i * 4] = texels[i * 4 + 3] = map[i]!;
      if (substitute === map) finish();
      applying = false;
    });
    return true;
  }

  return {
    afterSync(rebuilt, pending) {
      if (substitute && !applying && (dirty || rebuilt.ismMapGrid)) dirty = !apply(substitute);
      const still =
        !pending &&
        !dirty &&
        !applying &&
        !rebuilt.ismMapGrid &&
        !rebuilt.orientationGrid &&
        !busy(fieldModelSlot.state().kind) &&
        !busy(fieldState.ismCopy.state().kind);
      quiet = still ? quiet + 1 : 0;
    },
    hooks: {
      settled: () => quiet >= QUIET_FRAMES && !fieldState.dustWindow.pending,
      drain: () => device.queue.onSubmittedWorkDone(),
      substituteIsmMap(map) {
        if (map && map.length !== TEXELS && map.length !== TEXELS * 4) {
          throw new Error(
            `ISM map has ${map.length} floats; want ${ISM_MAP_AZ}x${ISM_MAP_RINGS} x 1 or 4`,
          );
        }
        substitute = map;
        dirty = map !== null;
        quiet = 0;
        // Back to generated: forget the row's key, so the next sync runs it again.
        if (map === null) fieldState.ledger.keys.delete('ismMap');
      },
      readIsmMap: () => readRgba16f(device, ismTexture(rig.ism, 'map')),
      readDustMap: () => readRgba16f(device, deps.dustMapTex()),
      ismMapGrid() {
        const geometry = deps.geometry();
        const { rMin, rMax } = ismMapGridRadiusOrDefault(geometry);
        const outerRadius = geometry?.outerRadius ?? 1;
        return { rMin: rMin / outerRadius, rMax: rMax / outerRadius, outerRadius };
      },
      armPoint(radius) {
        const geometry = deps.geometry();
        const pattern = geometry?.structureSource.pattern;
        const arm = pattern?.arms[0];
        if (!geometry || !pattern || !arm) return [radius, 0, 0];
        return armRidgeCurvePoint(Math.log(radius / pattern.armStartRadius), geometry, arm);
      },
    },
  };
}
