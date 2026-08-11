import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpenChatCutWordmark } from '../icons.tsx';

const wordmark = renderToStaticMarkup(<OpenChatCutWordmark />);
assert.match(wordmark, /今天不加班/,
  'the special-edition identity remains visible in the compact brand treatment');
assert.match(wordmark, /cc-no996-wordmark/,
  'the wordmark exposes a stable CSS hook for responsive titlebar sizing');
assert.doesNotMatch(wordmark, /<rect/,
  'the wordmark no longer renders as a high-contrast white rectangular block');

console.log('dashboard brand verification passed');
