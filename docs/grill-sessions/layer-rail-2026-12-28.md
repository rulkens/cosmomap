# Grill Session: The layer rail — 2026-12-27 and 28

Source: the owner's brief for a new navigation and settings UI. "The main goal is to have less UI, more appropriate to where we are in the universe. So, context aware and calmer."

The complaints: the Navigation panel is nearly always in the way; the half-on switches confuse; layers have no icons; Structures and Labels & Guides overlap; switches do nothing where you are, such as the cosmic web near Earth; display and camera controls sit among the layers. The options were judged as live mockups in the app, then built (plan: `docs/superpowers/plans/completed/2026-12-28-layer-rail.md`, PRs #1295 to #1297 and #1299).

---

## Q1: What stays on screen at rest

**The question:** What does the interface show while you only look around?

**Considerations:**
- **A, a button** that opens the layers: the least UI, but every switch costs an extra click.
- **B, a rail of icons**, one per layer: slim, one click per switch, and it can change with the place.
- **C, a ladder of scales** with the layers under each: it shows what exists elsewhere, but it is one more thing to read and it isn't calmer.

**Decision:** B. "Go with the rail."

## Q2: Which layers it lists

**The question:** How does the rail avoid switches that do nothing here?

**Considerations:**
- **A table of places**, each with its layers: easy to tune, but a second list to keep in step with what the renderer does.
- **The layers' own distance bands**, which already fade each layer in and out: always true, but some bands had to end sooner (#1295).
- **A folded list of "layers at other scales":** built in the mock and removed. It brings back what the rail is meant to hide.

**Decision:** the distance bands. A row appears when its layer could draw from where you are, whatever its switch says. Rows animate in and out.

## Q3: A title naming where you are

**Considerations:** a title such as "Solar system" explains why the list changed, but takes space, and needs a table of places after all.

**Decision:** no title.

## Q4: On, off and half

**The question:** The old section switches had a third state, "some of it is on", and nobody could tell what a click would do.

**Decision:** one real switch per layer (#1297). Switching a layer off leaves its parts as they were, so on again brings back the same picture. No half state anywhere.

## Q5: Structures and Labels & Guides

**The question:** Both listed structures, one for markers and one for names, and Labels & Guides had become a long list.

**Considerations:**
- **A names switch per layer:** exact, but it doubles the switches.
- **One Labels switch** for every name: one decision, nothing to look up. You can't hide only the star names any more.

**Decision:** one Labels switch. The guides become rows of their own. The structures layer declares two rows, because its two halves live at different scales: Clusters and nebulae in the Milky Way, Clusters and voids far out.

## Q6: Where a layer's options open

**Considerations:**
- **Under the row:** the rail grows and everything below it moves.
- **In a panel to the right of the row:** the rail never moves.

**Decision:** the panel on the right. On the phone there is no room beside the row, so the options slide in from the right as a page. Unfolding under the row was built first and replaced.

## Q7: Names

**The question:** Icons alone have to be learned.

**Decision:** the name appears while you point at an icon, exactly where it stands when the rail is wide, and the `»` button widens the rail in place. The icons never move. The name lingers for 300 ms, and only one shows at a time.

## Q8: Order

**Considerations:** near to far; objects first and then guides; or stars and galaxies first. All three were in the mock.

**Decision:** near to far, worked out from the distance bands, so rows leave at the top as you travel out. The owner is trying this one: "lets try near to far".

## Q9: Display and camera controls

**Decision:** they are not layers. They sit behind one View settings row in a box under the layers, with the data size.

## Q10: Keys and gestures

**Considerations:** a section in View settings, a `?` icon of its own, or only the website.

**Decision:** none of these. They belong in a fuller About screen, which is the next piece of work (`docs/backlog/2026-12-28-about-screen.md`). Until then only the website's controls page lists them.

## Q11: The Tab key

**The question:** Tab hides the interface, so nobody can Tab to the rail.

**Considerations:** move hiding to `U` and give Tab back to the browser, or keep Tab.

**Decision:** Tab keeps hiding the interface. The gap for keyboard users is recorded in `docs/backlog/2026-10-06-tab-swallowed-accessibility.md`.

## Q12: How it is built

**The question:** The first version needed too much code: "holy fucking crap, why do we need so much code for this?"

**Considerations:** a hard limit on lines was tried and refused, "that's not a solution". The question became which structure needs the least.

**Decision:** a row is the layer itself. Icon, name, switch and options come from the layer's `layerRow`; order and presence come from its distance bands. One row component on the desktop and one on the phone take the same props. Popovers, anchor positioning and the enter and leave animations are the browser's own.

## Left open

- Options that are out of range behind a layer's arrow are listed like the rest.
- In daylight on the ground, the rail lists stars and nebulae that the sky hides.
- Whether the rail remembers that you widened it.
