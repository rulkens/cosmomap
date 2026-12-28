/** Which map the preview shows; 'young' is the light map's young and line light alone. */
export type MapPreviewSource =
  | { readonly kind: 'dust'; readonly column: GPUTexture }
  | { readonly kind: 'light' | 'young' };
