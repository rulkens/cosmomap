# Grill Session: Welcome and About screens — 2026-12-29

Source: the redesign of the navigation and settings panels moved the keys and gestures out of the way, "into a more extensive about screen". Plan: `docs/superpowers/plans/completed/2026-12-29-welcome-and-about-screens.md`.

The welcome screen was also the About screen: a returning visitor who pressed the info button got the first-visit greeting. The goal was a fuller About screen, and one look for both.

---

## Q1: One screen or two

**The question:** Should About be its own screen, separate from the welcome screen?

**Considerations:**
- **Two separate screens:** first-time and returning visitors ask different questions, and the welcome screen can become calmer.
- **One screen that grows:** nothing new to open, but a first visit has to look past reference material.
- **Welcome with a "More" step:** keeps the first view short, but hides the keys behind the greeting for someone who only wants the keys.

**Decision:** Two separate screens.

## Q2: What About holds

**The question:** Which parts belong on it?

**Considerations:** controls, one sentence on what this is, data sources, maker and links, a button for the tour, the version, how to read the scene, what's new. The last two need their own project, or upkeep with every release.

**Decision:** Controls, the sentence, data sources, maker and links, version, and the logo linking to the website [owner added]. No tour button: the owner left it out. Data sources became one link to the website's page, since a list of a few datasets looked random.

## Q3: Which controls

**The question:** Which keys and gestures does it list?

**Considerations:**
- **Space and ground lists:** the ground list is how you find out that you can stand on a planet, but it doubles the length.
- **Only the space list:** short; the website's controls page has the rest.
- **Both, plus clock and tour keys:** complete, and too long to scan.

**Decision:** Only the space list, and only keys. Dragging, scrolling and clicking are obvious [owner]. So a phone shows no list at all. Someone new learns the two gestures from the exhibits' hint, after the welcome screen closes.

## Q4: Form

**The question:** Which form does About take?

**Considerations:**
- **Text on the left over the scene:** keeps the planet in view and matches the welcome screen.
- **A popover under the button:** small, but too narrow for this much text.
- **A card in the middle:** familiar, and covers what people came to see.
- On a phone, a **sheet** or the same text over the scene.

**Decision:** Text on the left; on a phone the same text over the scene, at the bottom, so one component serves both.

## Q5: Font for the copy

**The question:** Which font for running text? Cormorant is a display face and the mono is for instruments.

**Considerations:** Jost (clear at small sizes, already on the website and the desktop app), Sora Thin (then used by the exhibits), Cormorant.

**Decision:** Jost, and it replaces Sora in the rest of the app. Weight 200 everywhere with slightly wider letter spacing, tuned by the owner on screen.

## Q6: Does the welcome screen change along

**The question:** Only a new About, or both?

**Considerations:** Jost without the footer, Jost with the footer, or leave it.

**Decision:** Jost with a shorter footer: "CosmoMap aims to accurately represent … Read more" [owner]. Read more opens About. The body text took the shorter version: the same facts in half the lines.

## Decided on the live mockup

- **Buttons:** a ring, a tinted pane and text links were all rejected, then a sentence instead of buttons. They became the app's own `ActionPill`, one size, with icons, stacked under Earth.
- **About icon:** a plain i. The round button is already the circle.
- **Darkening:** no dark panel. The scene is blurred only beneath the text and sharpens gradually.
- **Behind the welcome screen:** no names or rings, Earth turning slowly, except on a phone, where it is too heavy.
- **Satellite credit:** a small line on About. EOX asks for it near the images; in the scene it would be clutter, and on the website alone it would leave the app.
- **LLM tells to avoid:** a short leading line above a heading, arrows after links, accent underlines.

## Decided in code review

- Hiding names and rings is a saga's job, not a rule in the engine's fade code; so is the slow turn.
- Keyboard handling is the browser's own `<dialog>`, not a hook.
- The loading screen's logo is drawn by the build from the `Wordmark` component, so the drawing exists once.
- An upright tablet uses the phone layout: beside the text, Earth was cut off.
