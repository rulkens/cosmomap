import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The split needs numpy, scipy, astropy and pillow, which only uv brings: without it (CI) there is
// nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    { cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'), encoding: 'utf8' },
  );
const ready = python('import numpy, scipy, astropy, PIL').status === 0;

/** A disc, a bulge and a bar that peaks in the middle: not the flat-topped shape of the body. */
const SPLIT = `
import json, sys
import numpy as np
sys.path.insert(0, 'fullExtent')
import buildSharpLight as B

x, y = B.grid(256)
radius = np.hypot(x, y)
angle, length, across = 0.6, 0.3, 0.05
u = x * np.cos(angle) + y * np.sin(angle)
v = y * np.cos(angle) - x * np.sin(angle)
total = np.exp(-radius / 0.3) + 8 * np.exp(-radius / 0.03) + 2 * np.exp(-0.5 * ((u / 0.1) ** 2 + (v / across) ** 2))
entry = {"inclinationDeg": 40.0, "positionAngleDeg": 0.0}
bulge, bar, taken = B.split(total, x, y, (length, across, angle, "owner"), None, entry, 10.0, 0.005)[:3]

disc = radius < 1
everything = total[disc].sum()
inclination = B.dust.map_inclination(entry)
q = np.hypot(np.cos(inclination), bulge["flattening"] * np.sin(inclination))
seen = np.hypot(x, y * np.cos(inclination) / q)
shape = sum(share * np.exp(-0.5 * (seen / sigma) ** 2) / sigma**2 for sigma, share in bulge["shells"])
drawn = shape * bulge["share"] * everything / shape[disc].sum()
density = B.bar_density(x, y, length, across, angle)[0]
drawn += density * bar["share"] * everything / density[disc].sum()
print(json.dumps({
    "apart": float(np.abs(drawn - taken)[disc].max() / total.max()),
    "below": float((total - drawn)[disc].min() / total.max()),
    "bar": bar["share"],
}))
`;

/** The survey's split, which finds the bar itself, on a picture like the one above. */
const SURVEY = `
import json
import numpy as np
from splitGalaxyCentre import split_galaxy_centre

side = np.linspace(-1, 1, 401)
x, y = np.meshgrid(side, side)
radius = np.hypot(x, y)
total = np.exp(-radius / 0.3) + 8 * np.exp(-radius / 0.03) + 2 * np.exp(-0.5 * ((x / 0.15) ** 2 + (y / 0.04) ** 2))
bulge, bar, taken = split_galaxy_centre(x, y, total, np.ones(x.shape, bool), 0.0, 0.005, 10.0)
print(json.dumps({"below": float((total - taken)[radius < 1].min() / total.max()), "bar": bar["share"]}))
`;

describe.skipIf(!ready)('the split of bulge and bar', { timeout: 120_000 }, () => {
  it('leaves the map what the drawn bodies do not hold, everywhere', () => {
    const run = python(SPLIT);
    expect(run.stderr).toBe('');
    const { apart, below, bar } = JSON.parse(run.stdout) as Record<string, number>;
    // Bar, bulge and map add up to the picture: the drawn bodies are what was taken, and never more
    // than the picture, so the map is never emptied to a floor.
    expect(apart).toBeLessThan(1e-9);
    expect(below).toBeGreaterThan(-1e-9);
    expect(bar).toBeGreaterThan(0.02);
  });

  it('takes no more than the picture where the bar is found, too', () => {
    const run = python(SURVEY);
    expect(run.stderr).toBe('');
    const { below, bar } = JSON.parse(run.stdout) as Record<string, number>;
    expect(below).toBeGreaterThan(-1e-9);
    expect(bar).toBeGreaterThan(0.02);
  });
});
