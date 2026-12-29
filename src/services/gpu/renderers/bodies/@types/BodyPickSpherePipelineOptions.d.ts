import type { BodyPickPipelineOptions } from './BodyPickPipelineOptions';

/** `bodyPickSpherePipeline`'s options: `fsPickStar` floors the depth onto the scene-star pick band. */
export type BodyPickSpherePipelineOptions = BodyPickPipelineOptions & {
  readonly fragmentEntry: 'fsPick' | 'fsPickStar';
};
