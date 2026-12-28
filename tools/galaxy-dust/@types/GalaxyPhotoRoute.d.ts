/**
 * How a photo-made galaxy's light is rebuilt: `survey` deprojects a survey cutout, `inclined`
 * keeps the measured numbers under generated maps, `spheroid` is smooth light with no disc.
 */
export type GalaxyPhotoRoute = 'survey' | 'inclined' | 'spheroid';
