/** `fades`: measured to `radius`, then it ends. `continues`: the picture was cut there, the disc was not. */
export type GalaxyMapEdge = {
  readonly radius: number;
  readonly beyond: 'fades' | 'continues';
};
