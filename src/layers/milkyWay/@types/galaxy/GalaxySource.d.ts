export type GalaxySource = {
  readonly kind: 'measured' | 'published' | 'typical' | 'invented' | 'edited';
  readonly from: string;
};
