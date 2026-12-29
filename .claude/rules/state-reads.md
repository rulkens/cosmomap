---
paths:
  - "src/**/*.{ts,tsx}"
---

**State is read through named selectors**: an inline function passed to `select(` or `useAppSelector(` never reaches into the state (`s.foo`, `state[route]`); put the read in the slice's selectors file and pass arguments as `select(selectX, arg)` or `useAppSelector((s) => selectX(s, arg))`. `tests/conventions/stateReadsBySelector.test.ts` enforces it; its debt rows only shrink.
