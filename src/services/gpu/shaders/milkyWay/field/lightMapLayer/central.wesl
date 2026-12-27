// lightMapLayer/central.wesl — the bulge and bar as triaxial Gaussians, each
// integrated exactly along the pixel ray and split over the dust's four depth
// slices: no steps and no texture reads, from any angle and from inside.

struct CentralGaussian {
  center: vec3<f32>,
  // Direction of the long axis in the disc (XZ) plane.
  cosAngle: f32,
  // Along, polar, across.
  inverseSigma: vec3<f32>,
  sinAngle: f32,
  // Peak emission per unit length.
  emission: vec3<f32>,
  _pad0: f32,
}

struct CentralLight {
  gaussians: array<CentralGaussian, 12>,
  count: u32,
  // The dust layer's sech^2 height, world units.
  dustHeight: f32,
  _pad1: u32,
  _pad2: u32,
}

@group(0) @binding(30) var<uniform> central: CentralLight;

// Squared distance, in sigmas, from the ray past which a Gaussian adds nothing.
const FAR_SQUARED: f32 = 36.0;

fn bodyFrame(vector: vec3<f32>, gaussian: CentralGaussian) -> vec3<f32> {
  return vec3<f32>(
    vector.x * gaussian.cosAngle + vector.z * gaussian.sinAngle,
    vector.y,
    vector.z * gaussian.cosAngle - vector.x * gaussian.sinAngle,
  ) * gaussian.inverseSigma;
}

// erf to 4e-4 (Winitzki), of four arguments.
fn erf4(arg: vec4<f32>) -> vec4<f32> {
  let square = arg * arg;
  let fit = 0.147 * square;
  return sign(arg) * sqrt(1.0 - exp(-square * (1.2732395 + fit) / (1.0 + fit)));
}

// The bulge's and bar's light along the ray, each slice attenuated by its own
// transmittance; 'edges' are the three borders between the four slices.
fn centralEmission(
  origin: vec3<f32>,
  dir: vec3<f32>,
  edges: vec3<f32>,
  near: vec3<f32>,
  second: vec3<f32>,
  third: vec3<f32>,
  far: vec3<f32>,
) -> vec3<f32> {
  var sum = vec3<f32>(0.0);
  for (var body = 0u; body < central.count; body++) {
    let gaussian = central.gaussians[body];
    let eye = bodyFrame(origin - gaussian.center, gaussian);
    let ray = bodyFrame(dir, gaussian);
    let squared = dot(ray, ray);
    let closest = -dot(eye, ray) / squared;
    // From the closest point: b^2 - ac cancels for a far eye.
    let offset = eye + ray * closest;
    let missSquared = dot(offset, offset);
    if (missSquared > FAR_SQUARED) {
      continue;
    }
    let scale = sqrt(0.5 * squared);
    let upTo = erf4((vec4<f32>(0.0, edges) - vec4<f32>(closest)) * scale);
    let whole = gaussian.emission * exp(-0.5 * missSquared) * 0.8862269 / scale;
    sum += whole * ((upTo.y - upTo.x) * near + (upTo.z - upTo.y) * second + (upTo.w - upTo.z) * third + (1.0 - upTo.w) * far);
  }
  return sum;
}

// The bulge's and bar's light on a whole line, unattenuated: for an eye outside
// them, where no slice border matters.
fn centralColumn(origin: vec3<f32>, dir: vec3<f32>) -> vec3<f32> {
  var sum = vec3<f32>(0.0);
  for (var body = 0u; body < central.count; body++) {
    let gaussian = central.gaussians[body];
    let eye = bodyFrame(origin - gaussian.center, gaussian);
    let ray = bodyFrame(dir, gaussian);
    let squared = dot(ray, ray);
    let offset = eye - ray * (dot(eye, ray) / squared);
    let missSquared = dot(offset, offset);
    if (missSquared <= FAR_SQUARED) {
      sum += gaussian.emission * exp(-0.5 * missSquared) * 2.5066283 / sqrt(squared);
    }
  }
  return sum;
}
