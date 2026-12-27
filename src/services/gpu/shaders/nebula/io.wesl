// nebula/io.wesl — the uniform block vertex.wesl, fragment.wesl and drawNebula agree on. Written
// through its generated layout. One view slot holds it: 256 bytes, now all used.

import package::lib::camera::CameraUniforms;

struct NebulaUniforms {
  cam: CameraUniforms,
  modelMatrix: mat4x4<f32>,
  invModelMatrix: mat4x4<f32>,
  cameraPosWorld: vec3<f32>,
  // Linear radiance per pc that code 1 stands for, shared by r, g and b.
  emissionTop: f32,
  // Extinction per pc that alpha code 1 stands for.
  extinctionTop: f32,
  exposure: f32,
  emissionScale: f32,
  extinctionScale: f32,
  // March steps per ray (an integer, exact in f32).
  steps: f32,
  // Frame index, wrapped on the CPU so it stays exact in f32.
  jitterIndex: f32,
  baseVoxelMpc: f32,
  fade: f32,
};
