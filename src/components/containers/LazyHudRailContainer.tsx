import { lazy } from 'react';

// Split out of the entry chunk: not needed for the first paint.
const LazyHudRailContainer = lazy(() => import('./HudRailContainer'));

export default LazyHudRailContainer;
