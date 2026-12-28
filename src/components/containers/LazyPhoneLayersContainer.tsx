import { lazy } from 'react';

// Split out of the entry chunk: not needed for the first paint.
const LazyPhoneLayersContainer = lazy(() => import('./PhoneLayersContainer'));

export default LazyPhoneLayersContainer;
