import type { BodyFactSheet } from '../../../body/card/@types/BodyFactSheet';

/** The card's fact sheet for each of the missions Layer's mesh bodies, keyed by body id. */
export const CRAFT_FACT_SHEETS: Readonly<Record<string, BodyFactSheet>> = {
  whale: {
    wikiTitle: "The_Hitchhiker's_Guide_to_the_Galaxy",
    description:
      "Ah … ! What's happening? it thought.\nEr, excuse me, who am I? Hello? Why am I here? What's my purpose in life?\n…\nAnd wow! Hey! What's this thing suddenly coming towards me very fast? So big and flat and round, it needs a big wide sounding name like … ow … ound … round … ground! That's it! That's a good name – ground! I wonder if it will be friends with me?\n— Douglas Adams, The Hitchhiker's Guide to the Galaxy, ch. 18",
  },
  petunias: {
    wikiTitle: "The_Hitchhiker's_Guide_to_the_Galaxy",
    description:
      "Curiously enough, the only thing that went through the mind of the bowl of petunias as it fell was Oh no, not again.\nMany people have speculated that if we knew exactly why the bowl of petunias had thought that we would know a lot more about the nature of the Universe than we do now.\n— Douglas Adams, The Hitchhiker's Guide to the Galaxy, ch. 18",
  },
  voyager1: {
    yearLength: 'None (escape trajectory)',
    distance: '171.7 AU (Sep 2026)',
    wikiTitle: 'Voyager_1',
    description:
      'Launched on 5 September 1977, Voyager 1 surveyed Jupiter and Saturn and in 2012 became the first spacecraft to cross into interstellar space. It is now about 171.7 AU from the Sun, the most distant human-made object, on a path that will never bring it back.',
  },
  voyager2: {
    yearLength: 'None (escape trajectory)',
    distance: '143.9 AU (Sep 2026)',
    wikiTitle: 'Voyager_2',
    description:
      'Launched on 20 August 1977, Voyager 2 is the only spacecraft to have visited Uranus and Neptune, finishing its tour of the four giant planets in 1989. It crossed into interstellar space in 2018 and is now about 143.9 AU from the Sun, leaving the Solar System on a different heading from its twin.',
  },
  hubble: {
    yearLength: '94 min (one orbit)',
    distance: '~480 km above Earth (Sep 2026)',
    wikiTitle: 'Hubble_Space_Telescope',
    description:
      'Launched on 24 April 1990 aboard the shuttle Discovery on STS-31, Hubble was the first large optical telescope placed above the atmosphere, and five shuttle servicing missions between 1993 and 2009 repaired its flawed mirror and replaced its instruments in turn. It has been observing from low Earth orbit ever since, circling once every 94 minutes.',
  },
  curiosity: {
    dayLength: '24 h 39 m 35 s (1 sol)',
    wikiTitle: 'Curiosity_(rover)',
    description:
      'Curiosity landed at Bradbury Landing in Gale crater (4.59°S 137.44°E) on 6 August 2012, and its work on ancient lakebed mudstone showed the crater once held a lake that could have supported life. The marker shows the rover where it stood on sol 5016 (September 2026), about 14 km south of the landing site on the slopes of Mount Sharp; Curiosity is still driving, so it has moved on since.',
  },
  perseverance: {
    dayLength: '24 h 39 m 35 s (1 sol)',
    wikiTitle: 'Perseverance_(rover)',
    description:
      'Perseverance landed at Octavia E. Butler Landing in Jezero crater (18.44°N 77.45°E) on 18 February 2021 to search an ancient river delta for traces of microbial life, sealing rock cores for a possible return to Earth. The marker shows the rover where it stood on sol 1980 (September 2026), about 12 km west of the landing site; Perseverance is still driving, so it has moved on since.',
  },
  spirit: {
    dayLength: '24 h 39 m 35 s (1 sol)',
    wikiTitle: 'Spirit_(rover)',
    description:
      'Spirit landed at Columbia Memorial Station in Gusev crater (14.57°S 175.47°E) on 4 January 2004 for a mission planned to last 90 sols, and kept working for six years before its wheels sank into soft soil. It sent its last signal in 2010 from a sand trap called Troy beside Home Plate, and the marker stands there, about 3.6 km east-southeast of the landing site.',
  },
  opportunity: {
    dayLength: '24 h 39 m 35 s (1 sol)',
    wikiTitle: 'Opportunity_(rover)',
    description:
      'Opportunity landed at Challenger Memorial Station on Meridiani Planum (1.95°S 354.47°E) on 25 January 2004 and drove more than 45 km over the following fourteen years, far past its 90-sol design life. It fell silent in a planet-wide dust storm in 2018 in Perseverance Valley, on the rim of Endeavour crater, and the marker stands there, about 25 km from the landing site.',
  },
};
