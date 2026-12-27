/** Where a tool's engine boot stands. `no-webgpu` and `no-adapter` are the engine's own error messages. */
export type GpuBootState = 'loading' | 'live' | 'no-webgpu' | 'no-adapter' | 'error';
