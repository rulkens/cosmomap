// milkyWay/dustPatches/mapsParams.wesl — what the steps between the painting and a drawn galaxy's
// maps share: their uniform, the painted picture's cell and the grid, a face-on square of disc radius 1.

struct MapsParams {
  side: u32,
  radiusKpc: f32,
}

// A cell of `paintPicture`'s picture; all zero off the disc.
struct Painted {
  dust: f32,
  young: f32,
  old: f32,
  colour: f32,
  lnr: f32,   // ln(r kpc) / 3
  c2: f32,    // cos, sin of twice the nearest arm's direction
  s2: f32,
  dist: f32,  // signed, to its crest
}

fn placeOf(coord: vec2u, side: u32) -> vec2f {
  return (vec2f(coord) + 0.5) * 2.0 / f32(side) - 1.0;
}

// On the disc the arm's direction is never zero.
fn isOffDisc(cell: Painted) -> bool {
  return cell.c2 == 0.0 && cell.s2 == 0.0;
}
