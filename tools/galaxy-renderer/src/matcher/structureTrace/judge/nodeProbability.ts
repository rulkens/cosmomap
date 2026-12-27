import model from './nodeModel.json';

/** Inputs are held within this many standard deviations of the fitted mean. */
const CLIP = 5;

/**
 * How likely a node lies on an arm a person would mark: one tanh layer over nodeFeatures,
 * fitted on hand-marked, volunteer-marked, synthetic and arm-free galaxies (nodeModel.json).
 */
export function nodeProbability(features: readonly number[]): number {
  const x = features.map((v, i) => {
    const z = ((Number.isNaN(v) ? 0 : v) - model.mean[i]!) / model.sd[i]!;
    return Math.max(-CLIP, Math.min(CLIP, z));
  });
  let sum = model.outputBias;
  for (let h = 0; h < model.hidden.length; h++) {
    let into = model.hiddenBias[h]!;
    for (let i = 0; i < x.length; i++) into += model.hidden[h]![i]! * x[i]!;
    sum += model.output[h]! * Math.tanh(into);
  }
  return 1 / (1 + Math.exp(-sum));
}
