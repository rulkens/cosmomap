/** The compute entry points of `paintPicture.wesl`, in the order they run. */
export type PaintPictureEntry =
  | 'arms'
  | 'ringRowsArms'
  | 'ringMeansArms'
  | 'light'
  | 'ringRowsDust'
  | 'ringMeansDust'
  | 'finish';
