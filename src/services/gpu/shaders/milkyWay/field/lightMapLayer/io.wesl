// lightMapLayer/io.wesl — a disc's smooth light as a map: its uniform block and
// the vertex-to-fragment interface. Lengths are world units, disc plane XZ.

struct LightMapLayer {
  // The disc's radius: the warp is measured in it.
  outerRadius: f32,
  // Standard deviation of height over the warped mid-plane, per population.
  heightOld: f32,
  heightYoung: f32,
  // The disc thickens inwards: sigma * (flareFloor + discFlareRadius / (R + discFlareRadius)).
  discFlareRadius: f32,
  flareFloor: f32,
  // Old light lifted into a flattened body about the centre: at radius R the share
  // liftShare * exp(-R^2 / 2 liftRadius^2) stands liftHeight tall. Face-on is unchanged.
  liftShare: f32,
  liftRadius: f32,
  liftHeight: f32,
  // A second, fainter share of the same light, standing as a halo.
  tailShare: f32,
  tailHeight: f32,
  warpStrength: f32,
  warpTwist: f32,
  warpStartRadius: f32,
  // Half-width of the map's square, and the radius the light ends at.
  mapRadius: f32,
  // The warped surface's steepest slope inside mapRadius (mapWarpSlope.ts).
  warpSlope: f32,
  // The young layer holds two amounts, stars and line light, in these colours.
  youngTint: vec3<f32>,
  // Gain on the line light, before the colour dial: the HII master brightness.
  lineStrength: f32,
  lineTint: vec3<f32>,
}

struct LightMapOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
}
