import { createAction } from '@reduxjs/toolkit';

/** Settings put back, keyed by their store path; each slice takes the paths under its own name. */
export const valuesRestored = createAction<Readonly<Record<string, unknown>>>('valuesRestored');
