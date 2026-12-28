/** Where each distribution comes from, and what its sample leaves out. */
export const SHAPE_SOURCES: Readonly<Record<string, string>> = {
  s4gRadius:
    'S4G (Sheth+2010), 3.6 µm radius × 1.18; nearby galaxies, few dwarfs and gas-poor types',
  s4gDisc: 'S4G decompositions (Salo+2015), not too inclined discs',
  s4gEdgeOn: 'S4G edge-on discs (Salo+2015)',
  s4gBulge: 'S4G decompositions (Salo+2015); galaxies with a fitted bulge',
  s4gBars: 'S4G bars (Herrera-Endoqui+2015), barred galaxies only',
  s4gPitch: 'S4G spiral arms (Díaz-García+2019)',
  atlas3d: 'ATLAS3D half-light radii (Cappellari+2011), nearby early types',
  harris: 'Globular cluster catalogue (Harris+2013), galaxies brighter than M_V = −18',
  hart: 'Galaxy Zoo 2 (Hart+2016), all spirals together',
  warp: 'Warp surveys (Reshetnikov & Combes 1998; Sánchez-Saavedra+2003; twist, Briggs 1990)',
  cosmomap: 'measured here from their pictures; young light is the blue excess',
};
