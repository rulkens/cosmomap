import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';

import Wordmark from '../../../packages/shared/src/components/Wordmark/Wordmark.tsx';

const MARKER = '<!-- Wordmark -->';

/** Draws the logo in place of the marker in `page`, which paints before its bundle loads. */
export function wordmarkHtmlPlugin(page: string): Plugin {
  return {
    name: 'cosmomap:wordmark-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html, { filename }) => {
        if (filename !== page) return html;
        // Silent otherwise: the loading screen would ship without its logo.
        if (!html.includes(MARKER)) throw new Error(`${page} has lost its ${MARKER} marker`);
        return html.replace(MARKER, () => renderToStaticMarkup(createElement(Wordmark)));
      },
    },
  };
}
