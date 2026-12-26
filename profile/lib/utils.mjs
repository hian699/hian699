import { createHash } from 'node:crypto';
import { renderSakuraPetal, renderStarGlint } from './icons.mjs';

export function escapeXml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function shortHash(text) {
  return createHash('sha256').update(String(text)).digest('hex').slice(0, 7);
}

/**
 * Deterministic PRNG (Mulberry32) seeded from a string.
 */
export function createRng(seedStr) {
  const digest = createHash('sha256').update(String(seedStr)).digest();
  let state = digest.readUInt32LE(0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Word-wraps text into at most maxLines lines of at most maxChars characters.
 */
export function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text ?? '').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] = last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    return trimmed;
  }
  return lines;
}

export function formatDateShort(iso, includeYear = false) {
  if (!iso) return '—';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return includeYear ? `${months[m - 1]} ${d}, ${y}` : `${months[m - 1]} ${d}`;
}

export function formatNumber(n) {
  return Number(n ?? 0).toLocaleString('en-US');
}

/**
 * Delicate corner botanical hairline flourish matching anime stationery / CloverWorks aesthetic.
 */
function renderCornerFlourish(width, height, corner, color, opacity) {
  if (corner === 'tr') {
    const x = width - 16;
    const y = 16;
    return `<g fill="none" stroke="${color}" stroke-width="0.9" stroke-linecap="round" opacity="${opacity}">` +
      `<path d="M${x - 28},${y} Q${x - 10},${y} ${x},${y + 10} Q${x},${y + 22} ${x},${y + 28}"/>` +
      `<path d="M${x - 10},${y + 4} Q${x - 4},${y + 4} ${x - 4},${y + 10}"/>` +
      `</g>` +
      `<circle cx="${x - 2}" cy="${y + 2}" r="1.5" fill="${color}" opacity="${(opacity + 0.12).toFixed(2)}"/>`;
  }
  if (corner === 'bl') {
    const x = 16;
    const y = height - 16;
    return `<g fill="none" stroke="${color}" stroke-width="0.9" stroke-linecap="round" opacity="${opacity}">` +
      `<path d="M${x + 28},${y} Q${x + 10},${y} ${x},${y - 10} Q${x},${y - 22} ${x},${y - 28}"/>` +
      `<path d="M${x + 10},${y - 4} Q${x + 4},${y - 4} ${x + 4},${y - 10}"/>` +
      `</g>` +
      `<circle cx="${x + 2}" cy="${y - 2}" r="1.5" fill="${color}" opacity="${(opacity + 0.12).toFixed(2)}"/>`;
  }
  if (corner === 'tl') {
    const x = 16;
    const y = 16;
    return `<g fill="none" stroke="${color}" stroke-width="0.9" stroke-linecap="round" opacity="${opacity}">` +
      `<path d="M${x + 26},${y} Q${x + 8},${y} ${x},${y + 8} L${x},${y + 26}"/>` +
      `</g>` +
      `<circle cx="${x + 2}" cy="${y + 2}" r="1.4" fill="${color}" opacity="${(opacity + 0.12).toFixed(2)}"/>`;
  }
  if (corner === 'br') {
    const x = width - 16;
    const y = height - 16;
    return `<g fill="none" stroke="${color}" stroke-width="0.9" stroke-linecap="round" opacity="${opacity}">` +
      `<path d="M${x - 26},${y} Q${x - 8},${y} ${x},${y - 8} L${x},${y - 26}"/>` +
      `</g>` +
      `<circle cx="${x - 2}" cy="${y - 2}" r="1.4" fill="${color}" opacity="${(opacity + 0.12).toFixed(2)}"/>`;
  }
  return '';
}

/**
 * Renders the layered CloverWorks Kaoru Hana anime background, frame, sunbeams/twilight glow,
 * bokeh orbs, drifting sakura petals, twinkling star glints, and stationery corner flourishes.
 */
export function renderAnimeScene({
  id,
  width,
  height,
  palette,
  mode,
  dashed = false,
  sunbeams = false,
  petals = [],
  bokeh = [],
  stars = [],
  flourishes = ['tr', 'bl'],
  prefix = 'an'
}) {
  const isLight = mode === 'light';
  const clipId = `${id}-clip`;
  const bgGradId = `${id}-bg`;
  const glowAId = `${id}-glowA`;
  const glowBId = `${id}-glowB`;
  const petalGradId = `${id}-petal`;
  const beamGradId = `${id}-beam`;

  const bgStops = isLight
    ? `<stop offset="0%" stop-color="#FFFDF9"/><stop offset="55%" stop-color="${palette.card}"/><stop offset="100%" stop-color="#FFF3EA"/>`
    : `<stop offset="0%" stop-color="#19152E"/><stop offset="52%" stop-color="${palette.card}"/><stop offset="100%" stop-color="#0F0C1A"/>`;

  const glowAStops = isLight
    ? `<stop offset="0%" stop-color="${palette.sunlight}" stop-opacity="0.34"/><stop offset="55%" stop-color="${palette.blush}" stop-opacity="0.10"/><stop offset="100%" stop-color="${palette.card}" stop-opacity="0"/>`
    : `<stop offset="0%" stop-color="${palette.sapphire}" stop-opacity="0.22"/><stop offset="58%" stop-color="${palette.iris}" stop-opacity="0.06"/><stop offset="100%" stop-color="${palette.card}" stop-opacity="0"/>`;

  const glowBStops = isLight
    ? `<stop offset="0%" stop-color="${palette.blush}" stop-opacity="0.22"/><stop offset="55%" stop-color="${palette.iris}" stop-opacity="0.07"/><stop offset="100%" stop-color="${palette.card}" stop-opacity="0"/>`
    : `<stop offset="0%" stop-color="${palette.sunlight}" stop-opacity="0.16"/><stop offset="55%" stop-color="${palette.blush}" stop-opacity="0.07"/><stop offset="100%" stop-color="${palette.card}" stop-opacity="0"/>`;

  const petalStops = isLight
    ? `<stop offset="0%" stop-color="#FFD8E2"/><stop offset="100%" stop-color="${palette.blush}"/>`
    : `<stop offset="0%" stop-color="#F7C4D2"/><stop offset="100%" stop-color="${palette.iris}"/>`;

  const beamColor = isLight ? palette.sunlight : palette.sapphire;
  const beamOp = isLight ? '0.20' : '0.075';

  // Soft feathered radial-gradient bokeh orbs (never flat hard-edged discs!)
  const bokehDefs = bokeh
    .map((b, i) => {
      const color =
        b.color === 'blush' ? palette.blush
          : b.color === 'sapphire' ? palette.sapphire
            : b.color === 'iris' ? palette.iris
              : palette.sunlight;
      const peak = b.op ?? (isLight ? 0.34 : 0.24);
      const mid = (peak * 0.36).toFixed(2);
      return `<radialGradient id="${id}-bk${i}" cx="50%" cy="50%" r="50%">` +
        `<stop offset="0%" stop-color="${color}" stop-opacity="${peak}"/>` +
        `<stop offset="48%" stop-color="${color}" stop-opacity="${mid}"/>` +
        `<stop offset="100%" stop-color="${color}" stop-opacity="0"/>` +
        `</radialGradient>`;
    })
    .join('\n  ');

  const defs = `<defs>
  <clipPath id="${clipId}"><rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18"/></clipPath>
  <linearGradient id="${bgGradId}" x1="0%" y1="0%" x2="100%" y2="100%">${bgStops}</linearGradient>
  <radialGradient id="${glowAId}" cx="16%" cy="12%" r="64%">${glowAStops}</radialGradient>
  <radialGradient id="${glowBId}" cx="88%" cy="86%" r="58%">${glowBStops}</radialGradient>
  <linearGradient id="${petalGradId}" x1="0%" y1="0%" x2="100%" y2="100%">${petalStops}</linearGradient>
  <linearGradient id="${beamGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="${beamColor}" stop-opacity="${beamOp}"/>
    <stop offset="65%" stop-color="${beamColor}" stop-opacity="${isLight ? '0.06' : '0.025'}"/>
    <stop offset="100%" stop-color="${beamColor}" stop-opacity="0"/>
  </linearGradient>
  ${bokehDefs}
</defs>`;

  const layers = [];
  // Clipped atmospheric background
  layers.push(`<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" fill="url(#${bgGradId})"/>`);
  layers.push(`<g clip-path="url(#${clipId})">`);
  layers.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="url(#${glowAId})"/>`);
  layers.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="url(#${glowBId})"/>`);

  // Subtle frosted veil on private / hidden chapter cards
  if (dashed) {
    layers.push(
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${palette.blush}" opacity="${isLight ? '0.045' : '0.04'}"/>`
    );
  }

  // Diagonal komorebi sunbeams (light) or soft moonlight shafts (dark)
  if (sunbeams) {
    layers.push(
      `<g class="${prefix}-beam">` +
      `<polygon points="${Math.round(width * 0.50)},0 ${Math.round(width * 0.62)},0 ${Math.round(width * 0.42)},${height} ${Math.round(width * 0.28)},${height}" fill="url(#${beamGradId})"/>` +
      `<polygon points="${Math.round(width * 0.68)},0 ${Math.round(width * 0.77)},0 ${Math.round(width * 0.60)},${height} ${Math.round(width * 0.50)},${height}" fill="url(#${beamGradId})" opacity="0.72"/>` +
      `<polygon points="${Math.round(width * 0.84)},0 ${Math.round(width * 0.90)},0 ${Math.round(width * 0.76)},${height} ${Math.round(width * 0.70)},${height}" fill="url(#${beamGradId})" opacity="0.52"/>` +
      `</g>`
    );
  }

  // Soft dreamy radial bokeh orbs (multiply outer radius slightly so falloff is pillowy)
  bokeh.forEach((b, i) => {
    const cls = `${prefix}-bokeh ${prefix}-b${i % 3}`;
    layers.push(
      `<circle class="${cls}" cx="${b.x}" cy="${b.y}" r="${(b.r * 1.45).toFixed(1)}" fill="url(#${id}-bk${i})"/>`
    );
  });

  // Translucent drifting sakura petals
  petals.forEach((p, i) => {
    const cls = `${prefix}-petal ${prefix}-p${i % 3}`;
    layers.push(
      renderSakuraPetal(p.x, p.y, p.scale ?? 0.9, p.rot ?? 24, `url(#${petalGradId})`, p.op ?? (isLight ? 0.52 : 0.34), cls)
    );
  });

  // Twinkling 4-point star glints
  stars.forEach((s, i) => {
    const color =
      s.color === 'blush' ? palette.blush
        : s.color === 'sapphire' ? palette.sapphire
          : s.color === 'iris' ? palette.iris
            : palette.sunlight;
    const cls = `${prefix}-star ${prefix}-s${i % 4}`;
    layers.push(renderStarGlint(s.x, s.y, s.r ?? 6, color, s.op ?? 0.78, cls));
  });

  layers.push(`</g>`);

  // Outer frame border
  layers.push(
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" fill="none" stroke="${palette.border}" stroke-width="1"/>`
  );

  // Delicate inner stationery hairline (dashed rose-blush for private chapter)
  if (dashed) {
    layers.push(
      `<rect x="8.5" y="8.5" width="${width - 17}" height="${height - 17}" rx="13" fill="none" stroke="${palette.blush}" stroke-opacity="${isLight ? '0.72' : '0.58'}" stroke-width="1.1" stroke-dasharray="6 4"/>`
    );
  } else {
    layers.push(
      `<rect x="8.5" y="8.5" width="${width - 17}" height="${height - 17}" rx="13" fill="none" stroke="${palette.border}" stroke-opacity="${isLight ? '0.72' : '0.68'}" stroke-width="0.75"/>`
    );
  }

  // Subtle botanical corner flourishes
  const flourishColor = dashed ? palette.blush : (isLight ? palette.blush : palette.iris);
  flourishes.forEach((c) => {
    layers.push(renderCornerFlourish(width, height, c, flourishColor, isLight ? 0.56 : 0.44));
  });

  return { defs, background: layers.join('\n') };
}

/**
 * Calm ambient CSS keyframes for sunbeams, bokeh orbs, drifting sakura petals, and star glints.
 */
export function animeAmbientCss(durationSec = 12, prefix = 'an') {
  return `
  @media (prefers-reduced-motion: no-preference) {
    .${prefix}-beam { animation: ${prefix}Beam ${durationSec}s ease-in-out infinite; }
    .${prefix}-b0 { animation: ${prefix}BokehA ${durationSec}s ease-in-out infinite; }
    .${prefix}-b1 { animation: ${prefix}BokehB ${durationSec}s ease-in-out infinite; }
    .${prefix}-b2 { animation: ${prefix}BokehC ${durationSec}s ease-in-out infinite; }
    .${prefix}-p0 { animation: ${prefix}PetalA ${durationSec}s ease-in-out infinite; }
    .${prefix}-p1 { animation: ${prefix}PetalB ${durationSec}s ease-in-out infinite; }
    .${prefix}-p2 { animation: ${prefix}PetalC ${durationSec}s ease-in-out infinite; }
    .${prefix}-s0 { animation: ${prefix}StarA ${durationSec}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .${prefix}-s1 { animation: ${prefix}StarB ${durationSec}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .${prefix}-s2 { animation: ${prefix}StarC ${durationSec}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .${prefix}-s3 { animation: ${prefix}StarD ${durationSec}s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  }
  @keyframes ${prefix}Beam { 0%,100%{opacity:0.72} 50%{opacity:1} }
  @keyframes ${prefix}BokehA { 0%,100%{opacity:0.55} 45%{opacity:1} 75%{opacity:0.72} }
  @keyframes ${prefix}BokehB { 0%,100%{opacity:0.48} 35%{opacity:0.95} 70%{opacity:0.62} }
  @keyframes ${prefix}BokehC { 0%,100%{opacity:0.6} 55%{opacity:1} }
  @keyframes ${prefix}PetalA { 0%{transform:translate(0,0) rotate(0deg)} 50%{transform:translate(10px,12px) rotate(16deg)} 100%{transform:translate(0,0) rotate(0deg)} }
  @keyframes ${prefix}PetalB { 0%{transform:translate(0,0) rotate(0deg)} 50%{transform:translate(-9px,14px) rotate(-18deg)} 100%{transform:translate(0,0) rotate(0deg)} }
  @keyframes ${prefix}PetalC { 0%{transform:translate(0,0) rotate(0deg)} 50%{transform:translate(8px,-8px) rotate(12deg)} 100%{transform:translate(0,0) rotate(0deg)} }
  @keyframes ${prefix}StarA { 0%,20%,100%{opacity:0.30;transform:scale(0.8)} 40%,56%{opacity:0.95;transform:scale(1.12)} 78%{opacity:0.45;transform:scale(0.9)} }
  @keyframes ${prefix}StarB { 0%,30%,100%{opacity:0.24;transform:scale(0.76)} 48%,64%{opacity:0.92;transform:scale(1.1)} 84%{opacity:0.38;transform:scale(0.88)} }
  @keyframes ${prefix}StarC { 0%,15%,100%{opacity:0.35;transform:scale(0.85)} 34%,52%{opacity:0.88;transform:scale(1.08)} 74%{opacity:0.42;transform:scale(0.92)} }
  @keyframes ${prefix}StarD { 0%,26%,100%{opacity:0.26;transform:scale(0.78)} 52%,68%{opacity:0.96;transform:scale(1.14)} 88%{opacity:0.32;transform:scale(0.85)} }`;
}

/**
 * Renders a delicate stationery ribbon pill badge when sample data is used.
 */
export function renderSampleBadge(rightX, topY, palette, mode) {
  const w = 96;
  const h = 23;
  const x = rightX - w;
  const bg = mode === 'light' ? '#FCEEF2' : '#2C2138';
  return {
    text: 'Sample data',
    svg: `<g>` +
      `<rect x="${x}" y="${topY}" width="${w}" height="${h}" rx="11.5" fill="${bg}" stroke="${palette.blush}" stroke-width="0.9" stroke-opacity="0.82"/>` +
      `<circle cx="${x + 11}" cy="${topY + 11.5}" r="3" fill="${palette.blush}"/>` +
      `<text x="${x + 20}" y="${topY + 15.2}" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.8" font-weight="600" fill="${palette.text}">Sample data</text>` +
      `</g>`
  };
}
