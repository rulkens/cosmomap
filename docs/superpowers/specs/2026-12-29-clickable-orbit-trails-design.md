# Clickable orbit trails

**Goal.** Hovering or clicking the orbit trail of a planet, moon, small body or S-star does what hovering or
clicking the body does: the info card on hover, the selection on click. The hovered and the selected trail brighten.

**Out of scope.** Voyager trails (another renderer), satellite and asteroid orbits (drawn only while selected),
the finger-sized touch target (its own backlog item).

## Behaviour

- **Same id as the body.** A trail stamps its body's own pick id, so hover, select and the card need no new code.
- **Hit area.** 6 CSS px either side of the line, times the view's `dpr`. Where trails cross, the line nearest
  the cursor wins.
- **Priority.** Captions, glints, structure rings and scene stars (S-stars included) beat a trail; a trail beats
  survey stars and the Milky Way.
- **Not clickable:** a trail whose group is off or faded below 0.1, a `selectedOnly` trail that is not drawn, and
  the part of a trail behind a body.
- **Hover and selected look.** The hovered and the selected body's trail are drawn brighter, the same way for now, fading in over 100 ms and out over 200 ms, also when the hover came from the body or its caption.

## Approach

Owner rulings 2026-12-29: the Layer contract gains one data field; the trail brightens; planets, moons and S-stars only.

`OrbitTrailGroup` gains `pickIds`, body id to packed pick id. Core draws the trails, but only the Layers hold the pick
codes. Rejected: core guessing the kind from link ids (`body-`, `star-`); each Layer drawing its own trail picks, which
repeats the visibility, fade and position logic.

- One function lists the trails a view shows. The draw and the pick both read it, so what you see and what you can
  click cannot drift apart.
- The pick is a twin renderer with its own buffers, on the same ribbon and conic shader code.
- **1x1 window.** A pick rasterises one pixel, so `viewportPx` is `[1, 1]`. The ribbon bounds its neighbour reach by
  that viewport, which would shrink the sag of a curved segment and leave the curve outside its own ribbon. The pick
  therefore gets its reach as data, from the canvas size.
- **Depth bands.** Survey stars fill 0.5e-4 to 0.95e-4, right under the scene stars at 1e-4. Scene stars move to
  1.5e-4 (still under the rings at 2e-4) and trails take 1.0e-4 to 1.25e-4, the closer line higher.
- **Cost.** The visual draw gains no shader work and no attribute. A pick adds one instanced draw into 1x1 px.

## Ground preparation

None needed: a `drawPick` on an existing row, a field beside the group's other data, a band in the list of bands and a
pick twin, which is the documented shape. No new branch on an existing discriminant.
