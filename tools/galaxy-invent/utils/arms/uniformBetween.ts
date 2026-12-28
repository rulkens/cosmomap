/** The next draw of `random`, spread over `least` to `most`. */
export function uniformBetween(random: () => number, least: number, most: number): number {
  return least + (most - least) * random();
}
