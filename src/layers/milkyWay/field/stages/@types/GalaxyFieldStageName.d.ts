/** The rows of `GALAXY_FIELD_STAGES` — the analytic field's effect graph. */
export type GalaxyFieldStageName =
  | 'ismMap'
  | 'bake:dustColumn'
  | 'bake:dustShape'
  | 'scan:dust'
  | 'scan:dig'
  | 'upload:field'
  | 'upload:hii'
  | 'upload:light'
  | 'orientation:tex'
  | 'orientation:data'
  | 'place:dust'
  | 'place:spur'
  | 'place:arm'
  | 'place:dig';
