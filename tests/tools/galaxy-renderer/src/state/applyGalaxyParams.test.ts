/** Risk: an old generator's slider moves more of the document than its own row, or nothing. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_LOOK as look } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { fieldParamsOf } from '../../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { applyGalaxyParams } from '../../../../../tools/galaxy-renderer/src/state/document/applyGalaxyParams';
import { barredGalaxy as galaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const held = fieldParamsOf(galaxy, look.recipe, look.sprites.legacy);

describe('applyGalaxyParams', () => {
  it('handing back what was read changes nothing', () => {
    const written = applyGalaxyParams(galaxy, look, held);
    expect(written.galaxy).toBe(galaxy);
    expect(written.look).toBe(look);
  });

  it('writes an arm knob into a spiral recipe and leaves the galaxy alone', () => {
    const patch = { shared: { ...held.shared, armWinding: 0.2 } };
    const written = applyGalaxyParams(galaxy, look, patch);
    expect(written.galaxy).toBe(galaxy);
    expect(written.look.recipe.arms).toMatchObject({ kind: 'spiral', armWinding: 0.2 });
  });

  it('reads back the sizes it was given', () => {
    const shared = { ...held.shared, radius: 2, diskThickness: 1.5, barStrength: 1.3 };
    const written = applyGalaxyParams(galaxy, look, { shared });
    const read = fieldParamsOf(written.galaxy, written.look.recipe, look.sprites.legacy).shared;
    expect(read.radius).toBeCloseTo(2);
    expect(read.diskThickness).toBeCloseTo(1.5);
    expect(read.barStrength).toBeCloseTo(1.3);
  });

  it('writes a sprite knob into the sprites look only', () => {
    const written = applyGalaxyParams(galaxy, look, { legacy: { armWidth: 1.7 } });
    expect(written.galaxy).toBe(galaxy);
    expect(written.look.recipe).toBe(look.recipe);
    expect(written.look.sprites.legacy.armWidth).toBe(1.7);
  });
});
