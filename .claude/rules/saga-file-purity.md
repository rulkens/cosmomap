---
paths:
  - "src/**/*Saga.ts"
---

**A saga file holds only its saga**: constants go to `data/`, helpers to `utils/`, sub-sagas to their own `*Saga.ts`, types to `@types/`. `tests/conventions/sagaFilePurity.test.ts` enforces it; its debt rows only shrink.
