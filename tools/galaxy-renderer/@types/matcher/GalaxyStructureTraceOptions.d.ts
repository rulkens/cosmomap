export type GalaxyStructureTraceOptions = {
  /** Tilt of the disc, radians; 0 = face-on. */
  readonly inclination?: number;
  /** Image angle of the major axis, radians from +x toward +y (down). Not astronomical PA. */
  readonly majorAxisAngle?: number;
  /** `bright`: arms are bright (starlight, dust emission). `dark`: arms are dust lanes. */
  readonly polarity?: 'bright' | 'dark';
  /** Per image pixel, 0 = not observed. Nothing is traced there or along its border. */
  readonly coverage?: ArrayLike<number>;
  /**
   * The image is a dust map, not a photo: pinholes in its coverage are closed, and where nothing passes the thresholds, weaker curves are
   * kept rather than none. On photos that would draw arms on galaxies without any.
   */
  readonly dustMap?: boolean;
  /** Curves stay outside this disc radius; raise it to mask a bar or bulge. */
  readonly innerRadius?: number;
};
