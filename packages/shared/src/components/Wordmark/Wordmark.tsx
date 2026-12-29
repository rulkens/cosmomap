/*
 * Wordmark — "cosmomap" in the display face, its second o a planet with a thin tilted ring: the back arc hidden
 * behind the letter by a mask, the front arc laid over it on a dark halo. One drawing in em, so its parent sets it
 * with font-size alone. No stylesheet: `wordmarkHtmlPlugin` also renders it into the app's index.html, which
 * paints before any CSS arrives. The press kit's logo draws the same ring from these constants.
 */
import { useId } from 'react';

import { wordmarkRingArc as arc } from '../../utils/wordmark/wordmarkRingArc.ts';
import {
  FADE,
  FADE_STOPS,
  LETTER_SPACING_EM,
  PLANET,
  RING,
  RING_TRANSFORM,
  VIEW_BOX,
  WORD,
} from '../../data/wordmarkDrawing.constants.ts';

function Wordmark() {
  // An id per drawing: the nav and the footer both hold one.
  const id = useId().replace(/[^\w-]/g, '');
  const [x, y, width, height] = VIEW_BOX;
  return (
    <svg
      viewBox={VIEW_BOX.join(' ')}
      role="img"
      aria-label="CosmoMap"
      style={{
        display: 'block',
        // The view box in em: it is drawn with the face at 100.
        width: `${width / 100}em`,
        height: `${height / 100}em`,
        overflow: 'visible',
      }}
    >
      <defs>
        <linearGradient
          id={`ring-${id}`}
          gradientUnits="userSpaceOnUse"
          x1={PLANET.cx - RING.rx}
          x2={PLANET.cx + RING.rx}
          y1="0"
          y2="0"
        >
          {FADE_STOPS.map(([offset, colour]) => (
            <stop key={offset} offset={offset} stopColor={FADE[colour]} />
          ))}
        </linearGradient>
        <mask
          id={`planet-${id}`}
          maskUnits="userSpaceOnUse"
          x={x}
          y={y}
          width={width}
          height={height}
        >
          <rect x={x} y={y} width={width} height={height} fill="#fff" />
          <circle cx={PLANET.cx} cy={PLANET.cy} r={PLANET.r} fill="#000" />
        </mask>
      </defs>
      <g
        fill="none"
        strokeLinecap="round"
        transform={RING_TRANSFORM}
        stroke={`url(#ring-${id})`}
        strokeWidth={RING.stroke}
      >
        <path d={arc(1)} mask={`url(#planet-${id})`} />
      </g>
      <text
        x="0"
        y="0"
        fill="currentColor"
        fontSize="100"
        style={{
          fontFamily: 'var(--font-family-display)',
          fontWeight: 'var(--weight-display, 600)',
        }}
        letterSpacing={LETTER_SPACING_EM * 100}
        aria-hidden="true"
      >
        {WORD}
      </text>
      <g
        fill="none"
        strokeLinecap="round"
        transform={RING_TRANSFORM}
        stroke={`url(#ring-${id})`}
        strokeWidth={RING.stroke}
      >
        {/* The front arc's dark edge, so it reads where it crosses the white strokes. */}
        <path
          d={arc(0)}
          strokeWidth={RING.halo}
          style={{ stroke: 'color-mix(in srgb, var(--color-bg) 70%, transparent)' }}
        />
        <path d={arc(0)} />
      </g>
    </svg>
  );
}

export default Wordmark;
