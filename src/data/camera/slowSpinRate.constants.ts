/**
 * The ambient turn of an exhibit's hold and of Earth behind the welcome screen, in radians per
 * assumed-60-fps frame (`spinAutoRotate`'s unit): about 1 deg/s, a full turn in six minutes,
 * to be noticed only after a few seconds. NEGATIVE drifts the continents to the right and
 * continues the direction an exhibit's fly-in was travelling.
 */
export const SLOW_SPIN_RATE = -0.0003;
