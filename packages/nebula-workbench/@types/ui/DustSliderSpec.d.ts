import type { NebulaRecipe } from '../../../../src/@types/data/nebula/NebulaRecipe';

export type DustSliderSpec = {
  readonly key: keyof NebulaRecipe['dust'];
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};
