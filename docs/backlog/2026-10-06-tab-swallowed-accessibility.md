# Tab is swallowed app-wide

`src/state/input/keyboardShortcuts.ts` binds `tab` to hide the UI with `preventDefault`, so no exhibit control is reachable by keyboard focus traversal. The Voyager timeline works around it with `,` and `.` (previous/next event), which need no focus; every other exhibit control (toggle switch, links, exit pill, timeline track) is still unreachable.

**Ruling (owner, 2026-12-28):** Tab keeps hiding the UI, and no other key takes that over. So the layer rail (#1299) is out of reach for Tab too.

What is left: bind Tab only while no takeover or overlay is up, or another key that moves focus into the controls. Not checked yet: whether VoiceOver and NVDA reach the rail with their own navigation keys.
