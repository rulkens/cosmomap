import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';

import Wordmark from '../../../packages/shared/src/components/Wordmark/Wordmark.tsx';

/** Draws the logo in place of `<!-- Wordmark -->` in a page that paints before its bundle loads. */
export function wordmarkHtmlPlugin(): Plugin {
  return {
    name: 'cosmomap:wordmark-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace('<!-- Wordmark -->', () => renderToStaticMarkup(createElement(Wordmark))),
    },
  };
}
