import type { Mat4 } from 'wgpu-matrix';
import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { NebulaLook } from '../../../../@types/data/nebula/NebulaLook';
import type { DetailRegionDraw } from '../../../../@types/rendering/DetailRegionDraw';
import type { NebulaVolume } from '../../@types/NebulaVolume';

/** Everything one `drawNebula` reads: plain values, so a caller needs no app frame or store. */
export type NebulaDrawArgs = {
  readonly viewProj: Mat4;
  /** The size of the target drawn into, and its focal length in its own pixels. */
  readonly viewportPx: Vec2;
  readonly pxPerRad: number;
  readonly cameraPosWorld: Readonly<Vec3>;
  /** Which uniform block to write: distinct for every draw of one submit. */
  readonly viewSlot: number;
  readonly volume: NebulaVolume;
  /** The detail region's box and its texture; either null draws the base level alone. */
  readonly region: DetailRegionDraw | null;
  readonly regionTexture: GPUTexture | null;
  readonly look: NebulaLook;
  readonly steps: number;
  readonly jitterIndex: number;
  /** This sample's share of the target's running mean; 1 = the target was just cleared. */
  readonly weight: number;
  readonly fade: number;
};
