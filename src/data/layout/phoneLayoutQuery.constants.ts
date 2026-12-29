/**
 * When the welcome screen, About and the loading screen take the phone layout: a phone, and any
 * upright window, where a column on the left would leave Earth too little width. CSS cannot import
 * this, so the same query is written in those stylesheets and in app/index.html.
 */
export const PHONE_LAYOUT_QUERY = '(max-width: 768px), (orientation: portrait)';
