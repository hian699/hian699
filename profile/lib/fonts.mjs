import { readFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const buffers = {
  monoRegular: null,
  monoBold: null,
  serif: null,
  serifItalic: null,
  sans: null
};

const cache = new Map();

export async function loadFonts(fontPaths) {
  const [monoRegular, monoBold, serif, serifItalic, sans] = await Promise.all([
    readFile(fontPaths.monoRegular),
    readFile(fontPaths.monoBold),
    readFile(fontPaths.serif),
    readFile(fontPaths.serifItalic),
    readFile(fontPaths.sans)
  ]);
  buffers.monoRegular = monoRegular;
  buffers.monoBold = monoBold;
  buffers.serif = serif;
  buffers.serifItalic = serifItalic;
  buffers.sans = sans;
}

function uniqueSortedChars(input) {
  const set = new Set();
  for (const ch of String(input ?? '')) {
    if (ch === '\n' || ch === '\r' || ch === '\t') continue;
    set.add(ch);
  }
  set.add(' ');
  return [...set].sort().join('');
}

async function subsetToBase64(key, buf, rawChars) {
  const chars = uniqueSortedChars(rawChars);
  const cacheKey = `${key}:${chars}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  const out = await subsetFont(buf, chars, { targetFormat: 'woff2' });
  const b64 = Buffer.from(out).toString('base64');
  cache.set(cacheKey, b64);
  return b64;
}

/**
 * Generates @font-face rules embedding only the fonts and exact glyphs used by a card.
 */
export async function buildFontFaceCss({
  monoRegular = '',
  monoBold = '',
  serif = '',
  serifItalic = '',
  sans = ''
}) {
  const rules = [];

  if (monoRegular.length > 0) {
    const b64 = await subsetToBase64('mono400', buffers.monoRegular, monoRegular);
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;font-display:swap;src:url('data:font/woff2;base64,${b64}') format('woff2');}`
    );
  }
  if (monoBold.length > 0) {
    const b64 = await subsetToBase64('mono700', buffers.monoBold, monoBold);
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;font-display:swap;src:url('data:font/woff2;base64,${b64}') format('woff2');}`
    );
  }
  if (serif.length > 0) {
    const b64 = await subsetToBase64('serif', buffers.serif, serif);
    rules.push(
      `@font-face{font-family:'Cormorant Garamond';font-style:normal;font-weight:300 700;font-display:swap;src:url('data:font/woff2;base64,${b64}') format('woff2');}`
    );
  }
  if (serifItalic.length > 0) {
    const b64 = await subsetToBase64('serifIt', buffers.serifItalic, serifItalic);
    rules.push(
      `@font-face{font-family:'Cormorant Garamond';font-style:italic;font-weight:300 700;font-display:swap;src:url('data:font/woff2;base64,${b64}') format('woff2');}`
    );
  }
  if (sans.length > 0) {
    const b64 = await subsetToBase64('sans', buffers.sans, sans);
    rules.push(
      `@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-weight:400 700;font-display:swap;src:url('data:font/woff2;base64,${b64}') format('woff2');}`
    );
  }

  return rules.join('');
}
