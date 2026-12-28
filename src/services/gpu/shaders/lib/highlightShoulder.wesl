// lib/highlightShoulder.wesl — the galaxy's highlight shoulder, a stage of the
// compositor's tone curve: it runs on exposed light, so turning the exposure down
// uncovers a centre that the default exposure holds near white.

// Exposed light above `shoulder` is compressed logarithmically: under it, the mid disc
// and everything fainter pass unchanged. A galaxy's centre is 15-40x its mid disc,
// more than a tone curve holds.
// Past SHOULDER_KNEE (natural log of light over `shoulder`) the compression tightens
// by SHOULDER_EASE: under Reinhard's white of 4 a light of about 75 times `shoulder`
// is the first to clip, so a nucleus stays a peak.
const SHOULDER_KNEE: f32 = 0.9;
const SHOULDER_EASE: f32 = 0.4;
// Above `shoulder` colour drains towards white, as on film: by WHITE_AT times it,
// all but what WHITEST leaves is gone (bench linearSceneOf undoes it).
const WHITE_AT: f32 = 8.0;
const WHITEST: f32 = 0.85;

fn shouldered(colour: vec3<f32>, shoulder: f32) -> vec3<f32> {
  let luma = dot(colour, vec3<f32>(0.2126, 0.7152, 0.0722));
  if (luma <= shoulder) {
    return colour;
  }
  let over = log(luma / shoulder);
  let past = max(over - SHOULDER_KNEE, 0.0);
  let held = shoulder * (1.0 + min(over, SHOULDER_KNEE) + past / (1.0 + SHOULDER_EASE * past));
  let white = WHITEST * smoothstep(0.0, log(WHITE_AT), over);
  return mix(colour * (held / luma), vec3<f32>(held), white);
}
