import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';

/** The random stream of one named thing of a galaxy: no other thing's presence moves it. */
export function keyedStream(seed: number, key: string): () => number {
  return mulberry32([...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x0100_0193), seed));
}
