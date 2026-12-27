import FRAGMENT from '../../../../../services/gpu/shaders/nebula/fragment.wesl?static';

/** `NebulaUniforms`' layout, computed from the shader the GPU compiles. */
export const NEBULA_UNIFORMS = FRAGMENT.structs.NebulaUniforms.uniform;
