import type { GalaxyModel } from '../@types/GalaxyModel';

/** `model` driven by the settings its tuning is read from, so the models of one Layer share a type. */
export function tunedModel<Settings, Tuning>(
  model: GalaxyModel<Tuning>,
  tuningOf: (settings: Settings) => Tuning,
): GalaxyModel<Settings> {
  return {
    sync: (settings, eye) => model.sync(tuningOf(settings), eye),
    release: () => model.release(),
    destroy: () => model.destroy(),
  };
}
