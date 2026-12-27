import { starBlockTexels } from '../render/utils/starBlockTexels';

/** The composite's block of unresolved stars, the same for every galaxy. */
export function starBlock(): Int8Array {
  return starBlockTexels();
}
