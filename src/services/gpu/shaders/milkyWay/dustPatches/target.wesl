// milkyWay/dustPatches/target.wesl — the drawn galaxy as the quilt's search wants it, a cell each;
// `flow.wesl` writes it.

struct Target {
  c2: f32,
  s2: f32,
  dist: f32,
  lnr: f32,
  angle: f32,
  bend: f32,
  wind: f32,   // 1 = arms wind with azimuth, the same in every cell
  pad: f32,
}
