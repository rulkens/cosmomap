import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { readbackBuffer } from '../../../../../services/gpu/resources/readbackBuffer';
import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { uniformBuffer } from '../../../../../services/gpu/resources/uniformBuffer';
import DRAWN from '../../../../../services/gpu/shaders/milkyWay/dustPatches/drawnMaps.wesl?static';
import MAPS from '../../../../../services/gpu/shaders/milkyWay/dustPatches/flow.wesl?static';
import type { DustPatchesRenderer } from '../@types/DustPatchesRenderer';
import {
  DUST_PATCHES_FLOW_BINS,
  DUST_PATCHES_FLOW_SIGMA,
  DUST_PATCHES_HISTOGRAM_WORDS,
  DUST_PATCHES_RING_SUM_BINS,
  DUST_PATCHES_TABLES,
  DUST_PATCHES_MAX_SIDE,
  DUST_PATCHES_SLOTS,
  DUST_PATCHES_SLOT_STRIDE,
} from '../data/dustPatches.constants';
import { blurPipeline } from './pipelines/blurPipeline';
import { gaussianKernels } from '../utils/gaussianKernels';
import { dustPatchesPipeline } from './pipelines/dustPatchesPipeline';
import { flowPipeline } from './pipelines/flowPipeline';
import { ringSumsPipeline } from './pipelines/ringSumsPipeline';
import { holdPipeline } from './pipelines/holdPipeline';
import { drawnPipeline } from './pipelines/drawnPipeline';
import { detailPipeline } from './pipelines/detailPipeline';
import { amountsPipeline } from './pipelines/amountsPipeline';
import { lightPipeline } from './pipelines/lightPipeline';

/** dustPatchesRenderer: a drawn galaxy's dust and light, quilted from measured patches. */
export function createDustPatchesRenderer(device: GPUDevice): DustPatchesRenderer {
  const table = () => storageBuffer({ resizable: true, initialBytes: 16 });
  const result = () => storageBuffer({ resizable: true, initialBytes: 16, copySource: true });
  return createRenderer(
    device,
    rendererDef({
      label: 'dustPatches',
      pipelines: {
        coarse: dustPatchesPipeline('coarse'),
        keep: dustPatchesPipeline('keep'),
        full: dustPatchesPipeline('full'),
        choose: dustPatchesPipeline('choose'),
        sample: dustPatchesPipeline('sample'),
        cut: dustPatchesPipeline('cut'),
        blurAcross: blurPipeline('blurAcross'),
        blurDown: blurPipeline('blurDown'),
        flowOffsets: flowPipeline('flowOffsets'),
        flowMedian: flowPipeline('flowMedian'),
        flowTarget: flowPipeline('flowTarget'),
        flowBend: flowPipeline('flowBend'),
        sumRows: ringSumsPipeline('sumRows'),
        sumBins: ringSumsPipeline('sumBins'),
        maxRows: ringSumsPipeline('maxRows'),
        maxBins: ringSumsPipeline('maxBins'),
        holdTerms: holdPipeline('holdTerms'),
        holdSolve: holdPipeline('holdSolve'),
        holdApply: holdPipeline('holdApply'),
        quiltTerms: detailPipeline('quiltTerms'),
        quiltDetail: detailPipeline('quiltDetail'),
        flatDetail: detailPipeline('flatDetail'),
        amountsSource: amountsPipeline('amountsSource'),
        armRange: amountsPipeline('armRange'),
        armHistogram: amountsPipeline('armHistogram'),
        armStats: amountsPipeline('armStats'),
        armTerms: amountsPipeline('armTerms'),
        armNorm: amountsPipeline('armNorm'),
        envelope: amountsPipeline('envelope'),
        streakLane: amountsPipeline('streakLane'),
        usualSolve: amountsPipeline('usualSolve'),
        shapeDust: amountsPipeline('shapeDust'),
        discTerms: amountsPipeline('discTerms'),
        squeeze: amountsPipeline('squeeze'),
        lightSource: lightPipeline('lightSource'),
        meanTerms: lightPipeline('meanTerms'),
        meanSolve: lightPipeline('meanSolve'),
        lightShape: lightPipeline('lightShape'),
        lightTake: lightPipeline('lightTake'),
        colourTerms: lightPipeline('colourTerms'),
        colourSolve: lightPipeline('colourSolve'),
        colourApply: lightPipeline('colourApply'),
        barTerms: drawnPipeline('barTerms'),
        barSolve: drawnPipeline('barSolve'),
        barApply: drawnPipeline('barApply'),
        ringTerms: drawnPipeline('ringTerms'),
        ringOwn: drawnPipeline('ringOwn'),
        ringWanted: drawnPipeline('ringWanted'),
        ringSolve: drawnPipeline('ringSolve'),
        ringApply: drawnPipeline('ringApply'),
        litTerms: drawnPipeline('litTerms'),
        takeMax: drawnPipeline('takeMax'),
        offTerms: drawnPipeline('offTerms'),
        codes: drawnPipeline('codes'),
      },
      resources: {
        params: uniformBuffer(DUST_PATCHES_SLOTS * DUST_PATCHES_SLOT_STRIDE),
        cells: table(),
        galaxies: table(),
        centres: table(),
        targets: result(),
        blocks: result(),
        canvas: result(),
        scratch: table(),
        /** `MapsParams` of the picture the steps after the painting work on. */
        maps: uniformBuffer(MAPS.structs.MapsParams.uniform.size),
        offsets: storageBuffer((DUST_PATCHES_FLOW_BINS + 1) * 4),
        flowKernel: storageBuffer(16 * (4 * DUST_PATCHES_FLOW_SIGMA + 2), {
          initial: gaussianKernels([DUST_PATCHES_FLOW_SIGMA, DUST_PATCHES_FLOW_SIGMA]),
        }),
        /** A vec4 a cell each: what a step hands the next. */
        terms: table(),
        blurTmp: table(),
        blurred: table(),
        amountsKernel: storageBuffer({ resizable: true, initialBytes: 16 }),
        lightKernel: storageBuffer({ resizable: true, initialBytes: 16 }),
        /** The finished maps' picture, kept while the quilt runs: a draft repaints the painter's. */
        picture: result(),
        detail: result(),
        work: table(),
        held: table(),
        channels: result(), // patches/replay reads it back
        /** `DrawnParams` and what it counts: the arms' stretches and the measured rings. */
        drawn: uniformBuffer(DRAWN.structs.DrawnParams.uniform.size),
        stretches: table(),
        measured: table(),
        codes: result(),
        bins: table(),
        /** ringSums.wesl's: each row's sums by ring, then each ring's. */
        rowSums: table(),
        totals: storageBuffer(DUST_PATCHES_RING_SUM_BINS * 16),
        tables: storageBuffer(DUST_PATCHES_TABLES * 16),
        histogram: storageBuffer(DUST_PATCHES_HISTOGRAM_WORDS * 4),
        // three words a cell of the widest map
        readback: readbackBuffer(DUST_PATCHES_MAX_SIDE ** 2 * 12),
      },
    }),
  );
}
