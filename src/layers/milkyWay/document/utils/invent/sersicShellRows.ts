import { SERSIC_SHELL_SHARES, SERSIC_SHELL_SIGMAS } from '../../data/sersicShells.constants';

/** `[sigma, share, g-r]` rows of a Sersic profile of index `n`, 1 to 6, in half-light radii. */
export function sersicShellRows(n: number, gr: number): (readonly [number, number, number])[] {
  const at = Math.min(SERSIC_SHELL_SHARES.length - 1, Math.max(0, n - 1));
  const low = Math.min(SERSIC_SHELL_SHARES.length - 2, Math.floor(at));
  const mix = at - low;
  return SERSIC_SHELL_SIGMAS.map((sigma, i) => [
    sigma,
    (1 - mix) * SERSIC_SHELL_SHARES[low]![i]! + mix * SERSIC_SHELL_SHARES[low + 1]![i]!,
    gr,
  ]);
}
