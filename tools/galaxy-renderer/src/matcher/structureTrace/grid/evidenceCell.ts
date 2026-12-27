import { ARM_NET_MIN_RADIUS, ARM_NET_STEP_LN } from '../../learnedTrace/learnedTrace.constants';

/**
 * Where a disc position falls among the network's output cells. Cell (row, column) is centred
 * on input position (2 row + 0.5, 2 column + 0.5); `columns` counts output columns.
 */
export function evidenceCell(angle: number, lnRadius: number, columns: number) {
  const inputAzimuth = (2 * Math.PI) / (2 * columns);
  return {
    x: (angle / inputAzimuth - 1) / 2,
    y: ((lnRadius - Math.log(ARM_NET_MIN_RADIUS)) / ARM_NET_STEP_LN - 1) / 2,
  };
}
