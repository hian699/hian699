import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildFontFaceCss, loadFonts } from './lib/fonts.mjs';
import {
  renderIcon,
  renderSakuraPetal,
  renderStarGlint,
  renderVectorArrowUpRight,
  renderVectorCheck,
  renderVectorLock,
  renderVectorPin
} from './lib/icons.mjs';
import { buildPortraitDataUri } from './lib/portrait.mjs';
import { buildSampleData } from './lib/sample-data.mjs';
import {
  animeAmbientCss,
  escapeXml,
  formatDateShort,
  formatNumber,
  renderAnimeScene,
  renderSampleBadge,
  shortHash,
  wrapText
} from './lib/utils.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CONFIG_PATH = resolve(__dirname, 'config.json');
const DATA_PATH = resolve(__dirname, 'data', 'github.json');
const CARDS_DIR = resolve(__dirname, 'cards');
const README_PATH = resolve(ROOT, 'README.md');

function svgShell({ width, height, title, defs = '', fontCss, styleCss, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
${defs}
<style>
${fontCss}
* { box-sizing: border-box; }
.f-mono { font-family: 'JetBrains Mono', monospace; }
.f-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
.f-sans { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
${styleCss}
</style>
${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420) — CloverWorks Anime Key-Visual Hero, 14s loop
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, palette, mode, portrait) {
  const W = 1280;
  const H = 420;
  const isLight = mode === 'light';
  const id = `hdr-${mode}`;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    sunbeams: true,
    flourishes: ['tr', 'bl'],
    prefix: 'hban',
    bokeh: [
      { x: 430, y: 78, r: 64, color: 'sunlight', op: isLight ? 0.34 : 0.22 },
      { x: 1120, y: 92, r: 82, color: 'blush', op: isLight ? 0.28 : 0.20 },
      { x: 1020, y: 318, r: 96, color: 'iris', op: isLight ? 0.22 : 0.22 },
      { x: 356, y: 332, r: 52, color: 'sapphire', op: isLight ? 0.18 : 0.18 },
      { x: 854, y: 66, r: 36, color: 'sunlight', op: isLight ? 0.36 : 0.24 },
      { x: 1204, y: 214, r: 44, color: 'sapphire', op: isLight ? 0.20 : 0.22 }
    ],
    petals: [
      { x: 468, y: 58, scale: 1.05, rot: 28, op: isLight ? 0.56 : 0.36 },
      { x: 1188, y: 128, scale: 0.9, rot: -24, op: isLight ? 0.50 : 0.32 },
      { x: 1068, y: 352, scale: 1.15, rot: 46, op: isLight ? 0.44 : 0.28 },
      { x: 392, y: 238, scale: 0.72, rot: -38, op: isLight ? 0.46 : 0.30 },
      { x: 896, y: 368, scale: 0.85, rot: 18, op: isLight ? 0.42 : 0.28 },
      { x: 48, y: 340, scale: 0.78, rot: -16, op: isLight ? 0.48 : 0.30 }
    ],
    stars: [
      { x: 446, y: 116, r: 6.5, color: 'sunlight', op: 0.88 },
      { x: 1146, y: 64, r: 7.5, color: 'blush', op: 0.84 },
      { x: 1218, y: 304, r: 5.5, color: 'iris', op: 0.78 },
      { x: 364, y: 64, r: 5.5, color: 'sapphire', op: 0.75 },
      { x: 752, y: 368, r: 5, color: 'sunlight', op: 0.78 }
    ]
  });

  // Arch portrait geometry (left side)
  const px = 64;
  const py = 40;
  const pw = 290;
  const ph = 340;
  const archR = pw / 2; // 145
  const botR = 24;
  const archPath = (x, y, w, h, rTop, rBot) =>
    `M${x},${y + rTop}` +
    `A${rTop},${rTop} 0 0 1 ${x + w},${y + rTop}` +
    `L${x + w},${y + h - rBot}` +
    `Q${x + w},${y + h} ${x + w - rBot},${y + h}` +
    `L${x + rBot},${y + h}` +
    `Q${x},${y + h} ${x},${y + h - rBot}Z`;

  const pClipId = `${id}-pclip`;
  const pRimId = `${id}-prim`;
  const pShadowId = `${id}-pshadow`;
  const sheenId = `${id}-sheen`;
  const titleClipId = `${id}-tclip`;
  const titleGradId = `${id}-tgrad`;
  const divGradId = `${id}-divgrad`;

  const nameStr = String(config.name || 'HIAN').toUpperCase();
  const letters = [...nameStr];
  const heroX = 432;
  const heroBaselineY = 204;
  // Optical proportional advances so Cormorant Garamond HIAN reads as one cohesive wordmark
  const glyphAdvance = { I: 46, J: 50, L: 62, F: 64, E: 68, T: 68, M: 102, W: 104 };
  const letterOffsets = [];
  let cursorX = 0;
  for (let i = 0; i < letters.length; i += 1) {
    letterOffsets.push(cursorX);
    cursorX += (glyphAdvance[letters[i]] ?? 84) + 2;
  }

  const extraDefs = `<defs>
  <clipPath id="${pClipId}"><path d="${archPath(px, py, pw, ph, archR, botR)}"/></clipPath>
  <radialGradient id="${pRimId}" cx="50%" cy="42%" r="58%">
    <stop offset="0%" stop-color="${isLight ? palette.sunlight : palette.sapphire}" stop-opacity="${isLight ? '0.42' : '0.32'}"/>
    <stop offset="68%" stop-color="${palette.blush}" stop-opacity="${isLight ? '0.18' : '0.14'}"/>
    <stop offset="100%" stop-color="${palette.card}" stop-opacity="0"/>
  </radialGradient>
  <filter id="${pShadowId}" x="-12%" y="-10%" width="124%" height="124%">
    <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="${isLight ? '#8A636E' : '#06040D'}" flood-opacity="${isLight ? '0.16' : '0.48'}"/>
  </filter>
  <linearGradient id="${titleGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${palette.text}"/>
    <stop offset="62%" stop-color="${isLight ? '#3B2F56' : '#DCE7FF'}"/>
    <stop offset="100%" stop-color="${palette.sapphire}"/>
  </linearGradient>
  <linearGradient id="${sheenId}" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${isLight ? palette.sunlight : palette.sapphire}" stop-opacity="0"/>
    <stop offset="45%" stop-color="${isLight ? '#FFF2C8' : '#E3EBFF'}" stop-opacity="${isLight ? '0.92' : '0.88'}"/>
    <stop offset="62%" stop-color="${palette.blush}" stop-opacity="0.55"/>
    <stop offset="100%" stop-color="${palette.blush}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${divGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${palette.sapphire}" stop-opacity="0.72"/>
    <stop offset="32%" stop-color="${palette.blush}" stop-opacity="0.65"/>
    <stop offset="100%" stop-color="${palette.border}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="${titleClipId}">
    ${letters.map((ch, i) => `<text x="${heroX + letterOffsets[i]}" y="${heroBaselineY}" font-family="'Cormorant Garamond', Georgia, serif" font-size="112" font-weight="700">${escapeXml(ch)}</text>`).join('')}
  </clipPath>
</defs>`;

  // Portrait block: soft rim glow + shadowed arch + crisp base64 image + double hairline frame + apex star crest
  const portraitSvg = [
    `<g class="portrait-wrap">`,
    `<circle cx="${px + pw / 2}" cy="${py + ph / 2}" r="186" fill="url(#${pRimId})"/>`,
    `<path d="${archPath(px, py, pw, ph, archR, botR)}" fill="${palette.elevated}" filter="url(#${pShadowId})"/>`,
    `<image href="${portrait.dataUri}" x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${pClipId})"/>`,
    // Subtle sunlit/moonlit inner sheen overlay on portrait bottom edge
    `<path d="${archPath(px, py, pw, ph, archR, botR)}" fill="none" stroke="${isLight ? '#FFFFFF' : palette.sapphire}" stroke-opacity="${isLight ? '0.72' : '0.42'}" stroke-width="2"/>`,
    `<path d="${archPath(px - 7, py - 7, pw + 14, ph + 14, archR + 7, botR + 6)}" fill="none" stroke="${isLight ? palette.blush : palette.iris}" stroke-opacity="${isLight ? '0.62' : '0.48'}" stroke-width="1"/>`,
    // Delicate floral crest at the arch apex
    `<circle cx="${px + pw / 2}" cy="${py - 7}" r="9" fill="${palette.card}" stroke="${palette.blush}" stroke-width="1"/>`,
    renderStarGlint(px + pw / 2, py - 7, 5.5, isLight ? palette.sapphire : palette.sunlight, 0.92),
    // Two petals delicately resting along portrait rim
    renderSakuraPetal(px + pw - 14, py + 76, 0.95, 34, palette.blush, isLight ? 0.78 : 0.65),
    renderSakuraPetal(px + 12, py + ph - 48, 0.82, -26, isLight ? '#FFD8E2' : palette.iris, isLight ? 0.75 : 0.56),
    `</g>`
  ].join('');

  // Right side: expressive anime chapter motif + HIAN letters lighting up L->R + diagonal sunlight/starlight sheen
  const titleMarkup = [
    // Quiet hairline accent above hero name
    `<g class="hero-accent">`,
    `<line x1="${heroX}" y1="104" x2="${heroX + 86}" y2="104" stroke="${palette.blush}" stroke-width="1.2" stroke-linecap="round"/>`,
    renderStarGlint(heroX + 100, 104, 4.5, isLight ? palette.sapphire : palette.sunlight, 0.88),
    `<text class="f-serif" x="${heroX + 114}" y="108.5" font-size="16" font-style="italic" font-weight="500" fill="${palette.secondary}">${escapeXml(config.fullName || config.name)}</text>`,
    `</g>`,
    // Individual HIAN letters lighting up sequentially from left to right
    `<g>`,
    ...letters.map(
      (ch, i) =>
        `<text class="f-serif hlet hl${i}" x="${heroX + letterOffsets[i]}" y="${heroBaselineY}" font-size="112" font-weight="700" fill="url(#${titleGradId})">${escapeXml(ch)}</text>`
    ),
    `</g>`,
    // Golden sunlight (light) / starlight sapphire (dark) sheen sweeping diagonally across HIAN
    `<g clip-path="url(#${titleClipId})">`,
    `<rect class="hero-sheen" x="${heroX - 180}" y="96" width="170" height="145" transform="skewX(-18)" fill="url(#${sheenId})"/>`,
    `</g>`,
    // Delicate botanical divider line
    `<rect x="${heroX}" y="226" width="760" height="1.2" rx="0.6" fill="url(#${divGradId})"/>`,
    `<g transform="translate(${heroX + 10},226.6) rotate(45)"><rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="${palette.blush}"/></g>`
  ].join('');

  // Role text cleanly wrapped across 2 lines in Plus Jakarta Sans
  const roleLines = wrapText(config.role, 56, 2);
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text class="f-sans hero-role hr${idx}" x="${heroX}" y="${274 + idx * 29}" font-size="17.5" font-weight="500" fill="${palette.text}">${escapeXml(line)}</text>`
    )
    .join('');

  // Bottom metadata row: vector pin + location + frosted @handle pill + italic serif motto
  const metaY = 358;
  const locText = config.location;
  const userText = `@${config.username}`;
  const mottoText = config.motto || '';
  const pillX = heroX + 178;
  const pillW = 98;
  const metaSvg = [
    `<g class="hero-meta">`,
    renderVectorPin(heroX, metaY - 14, 17, palette.blush),
    `<text class="f-sans" x="${heroX + 24}" y="${metaY}" font-size="14" font-weight="500" fill="${palette.secondary}">${escapeXml(locText)}</text>`,
    `<rect x="${pillX}" y="${metaY - 17}" width="${pillW}" height="24" rx="12" fill="${palette.elevated}" stroke="${palette.border}" stroke-width="0.9"/>`,
    `<text class="f-mono" x="${pillX + pillW / 2}" y="${metaY - 0.5}" text-anchor="middle" font-size="12" font-weight="700" fill="${palette.sapphire}">${escapeXml(userText)}</text>`,
    mottoText
      ? `<text class="f-serif" x="1212" y="${metaY}" text-anchor="end" font-size="18" font-style="italic" font-weight="500" fill="${palette.secondary}" opacity="0.9">${escapeXml(mottoText)}</text>`
      : '',
    `</g>`
  ].join('');

  const letterCss = letters
    .map((_, i) => {
      const s = 5 + i * 3.8;
      const e = s + 6.5;
      return `.hl${i} { animation: hlIn${i} 14s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
        `@keyframes hlIn${i} { 0%,${s.toFixed(1)}%{opacity:0.08;transform:translateY(8px)} ${e.toFixed(1)}%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0.08;transform:translateY(8px)} }`;
    })
    .join('\n    ');

  const styleCss = `
  .hlet { transform-box: fill-box; transform-origin: center bottom; }
  .hero-sheen { opacity: 0; }
  @media (prefers-reduced-motion: no-preference) {
    .portrait-wrap { animation: portIn 14s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .hero-accent { animation: hFade 14s ease-out infinite; }
    ${letterCss}
    .hero-sheen { animation: sheenGlide 14s ease-in-out infinite; }
    .hr0 { animation: roleIn0 14s ease-out infinite; }
    .hr1 { animation: roleIn1 14s ease-out infinite; }
    .hero-meta { animation: metaFade 14s ease-out infinite; }
  }
  @keyframes portIn { 0%,2%{opacity:0.1;transform:translateY(10px) scale(0.985)} 15%,90%{opacity:1;transform:translateY(0) scale(1)} 97%,100%{opacity:0.1;transform:translateY(10px) scale(0.985)} }
  @keyframes hFade { 0%,4%{opacity:0} 15%,90%{opacity:1} 97%,100%{opacity:0} }
  @keyframes sheenGlide { 0%,30%{opacity:0;transform:skewX(-18deg) translateX(0)} 34%{opacity:0.95} 52%{opacity:0.9;transform:skewX(-18deg) translateX(620px)} 56%,100%{opacity:0;transform:skewX(-18deg) translateX(620px)} }
  @keyframes roleIn0 { 0%,16%{opacity:0;transform:translateY(6px)} 24%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0;transform:translateY(6px)} }
  @keyframes roleIn1 { 0%,19%{opacity:0;transform:translateY(6px)} 27%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0;transform:translateY(6px)} }
  @keyframes metaFade { 0%,22%{opacity:0} 30%,90%{opacity:1} 97%,100%{opacity:0} }
  ${animeAmbientCss(14, 'hban')}`;

  const fontCss = await buildFontFaceCss({
    serif: nameStr,
    serifItalic: (config.fullName || config.name) + mottoText,
    sans: roleLines.join('') + locText,
    monoBold: userText
  });

  const body = [scene.background, portraitSvg, titleMarkup, roleSvg, metaSvg].join('\n');
  return svgShell({
    width: W,
    height: H,
    title: `${config.name} — ${config.role}`,
    defs: scene.defs + extraDefs,
    fontCss,
    styleCss,
    body
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD (1280 x 316) — Anime Diary Timeline / git log --graph, 12s loop
// ---------------------------------------------------------------------------
async function renderAboutCard(config, palette, mode) {
  const W = 1280;
  const H = 316;
  const isLight = mode === 'light';
  const id = `abt-${mode}`;
  const commits = config.about;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr', 'bl'],
    prefix: 'aban',
    bokeh: [
      { x: 1090, y: 120, r: 58, color: 'sunlight', op: isLight ? 0.28 : 0.16 },
      { x: 96, y: 274, r: 44, color: 'blush', op: isLight ? 0.22 : 0.15 }
    ],
    petals: [
      { x: 1216, y: 256, scale: 0.8, rot: 30, op: isLight ? 0.44 : 0.28 },
      { x: 1126, y: 38, scale: 0.62, rot: -22, op: isLight ? 0.40 : 0.26 }
    ],
    stars: [
      { x: 1106, y: 40, r: 5.2, color: 'sunlight', op: 0.82 },
      { x: 34, y: 280, r: 4.5, color: 'iris', op: 0.72 }
    ]
  });

  const padX = 44;
  const rowStartY = 108;
  const rowGap = 52;
  const graphX = 62;
  const lineTop = rowStartY;
  const lineBottom = rowStartY + (commits.length - 1) * rowGap;
  const lineLen = lineBottom - lineTop;

  const branchGradId = `${id}-bgrad`;
  const extraDefs = `<defs>
  <linearGradient id="${branchGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="${palette.sapphire}"/>
    <stop offset="55%" stop-color="${palette.iris}"/>
    <stop offset="100%" stop-color="${palette.blush}"/>
  </linearGradient>
</defs>`;

  let monoRegular = 'git log --graph --oneline';
  let monoBold = '(HEAD -> main)';
  const serifItalic = 'episode log';

  const parts = [
    scene.background,
    // Header bar
    renderStarGlint(padX + 6, 40, 6.5, palette.blush, 0.9),
    `<text class="f-mono" x="${padX + 24}" y="44.5" font-size="13.5" font-weight="400" fill="${palette.secondary}">git log --graph --oneline</text>`,
    `<text class="f-serif" x="${W - padX}" y="45" text-anchor="end" font-size="17" font-style="italic" font-weight="500" fill="${palette.secondary}" opacity="0.88">${serifItalic}</text>`,
    `<line x1="${padX}" y1="62" x2="${W - padX}" y2="62" stroke="${palette.border}" stroke-width="0.9"/>`,
    // Vertical branch line drawing downward
    `<line class="branch-line" x1="${graphX}" y1="${lineTop}" x2="${graphX}" y2="${lineBottom}" stroke="url(#${branchGradId})" stroke-width="2.4" stroke-dasharray="${lineLen}" stroke-dashoffset="0" stroke-linecap="round"/>`
  ];

  commits.forEach((c, idx) => {
    const y = rowStartY + idx * rowGap;
    const hash = shortHash(c.message);
    const isHead = idx === 0;
    const match = c.message.match(/^([a-z]+\([^)]+\):)\s*(.*)$/);
    const prefix = match ? match[1] : '';
    const bodyMsg = match ? match[2] : c.message;

    monoRegular += `${hash} ${bodyMsg} ${c.date}`;
    monoBold += prefix;

    const beadColor = isHead ? palette.sapphire : idx === 1 ? palette.iris : idx === 2 ? palette.sapphire : palette.blush;
    const halo = isHead
      ? `<circle cx="${graphX}" cy="${y}" r="10.5" fill="none" stroke="${palette.blush}" stroke-width="1.3" opacity="0.85"/>`
      : '';

    let curX = graphX + 28;
    const hashSvg = `<text class="f-mono" x="${curX}" y="${y + 4.5}" font-size="13" font-weight="400" fill="${palette.secondary}">${escapeXml(hash)}</text>`;
    curX += 70;

    let headBadge = '';
    if (isHead) {
      const bw = 132;
      headBadge =
        `<rect x="${curX}" y="${y - 11.5}" width="${bw}" height="23" rx="11.5" fill="${palette.elevated}" stroke="${palette.sapphire}" stroke-opacity="0.58" stroke-width="0.95"/>` +
        `<text class="f-mono" x="${curX + bw / 2}" y="${y + 3.8}" text-anchor="middle" font-size="11" font-weight="700" fill="${palette.sapphire}">(HEAD -&gt; main)</text>`;
      curX += bw + 14;
    }

    const msgSvg = prefix
      ? `<text class="f-mono" x="${curX}" y="${y + 4.5}" font-size="13.5" font-weight="400" fill="${palette.text}"><tspan font-weight="700" fill="${palette.sapphire}">${escapeXml(prefix)}</tspan> ${escapeXml(bodyMsg)}</text>`
      : `<text class="f-mono" x="${curX}" y="${y + 4.5}" font-size="13.5" font-weight="400" fill="${palette.text}">${escapeXml(bodyMsg)}</text>`;

    const dateSvg = `<text class="f-mono" x="${W - padX}" y="${y + 4.5}" text-anchor="end" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(c.date)}</text>`;

    const sep = idx < commits.length - 1
      ? `<line x1="${graphX + 28}" y1="${y + 26}" x2="${W - padX}" y2="${y + 26}" stroke="${palette.border}" stroke-opacity="0.48" stroke-width="0.75"/>`
      : '';

    parts.push(
      `<g class="commit c${idx}">` +
      halo +
      `<circle cx="${graphX}" cy="${y}" r="${isHead ? 5.8 : 4.8}" fill="${beadColor}"/>` +
      hashSvg +
      headBadge +
      msgSvg +
      dateSvg +
      `</g>` +
      sep
    );
  });

  const cCss = commits
    .map((_, idx) => {
      const s = 4 + idx * 5.2;
      const e = s + 6.5;
      return `.c${idx} { animation: cIn${idx} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
        `@keyframes cIn${idx} { 0%,${s.toFixed(1)}%{opacity:0.06;transform:translateY(6px)} ${e.toFixed(1)}%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0.06;transform:translateY(6px)} }`;
    })
    .join('\n    ');

  const styleCss = `
  @media (prefers-reduced-motion: no-preference) {
    .branch-line { animation: drawBranch 12s ease-out infinite; }
    ${cCss}
  }
  @keyframes drawBranch { 0%,2%{stroke-dashoffset:${lineLen};opacity:0.25} 24%,90%{stroke-dashoffset:0;opacity:1} 97%,100%{stroke-dashoffset:${lineLen};opacity:0.25} }
  ${animeAmbientCss(12, 'aban')}`;

  const fontCss = await buildFontFaceCss({ monoRegular, monoBold, serifItalic });
  return svgShell({
    width: W,
    height: H,
    title: 'About — git log --graph',
    defs: scene.defs + extraDefs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 3. STACK CARD (1280 x 336) — 2 rows x 8 frosted anime tiles, 12s loop
// ---------------------------------------------------------------------------
async function renderStackCard(config, palette, mode) {
  const W = 1280;
  const H = 336;
  const isLight = mode === 'light';
  const id = `stk-${mode}`;
  const tools = config.stack.slice(0, 16);

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr', 'bl'],
    prefix: 'skan',
    bokeh: [
      { x: 1090, y: 44, r: 54, color: 'sunlight', op: isLight ? 0.26 : 0.16 },
      { x: 150, y: 298, r: 48, color: 'iris', op: isLight ? 0.20 : 0.15 }
    ],
    petals: [{ x: 1244, y: 294, scale: 0.68, rot: -20, op: isLight ? 0.42 : 0.28 }],
    stars: [{ x: 992, y: 39, r: 5.2, color: 'blush', op: 0.8 }]
  });

  const title = 'Tech Stack & Workflow';
  const subtitle = '16 tools · web, systems, 3D & AI';

  const tileW = 136;
  const tileH = 108;
  const gap = 14;
  const rowW = 8 * tileW + 7 * gap; // 1186
  const startX = Math.round((W - rowW) / 2);
  const startY = 82;

  const parts = [
    scene.background,
    renderStarGlint(startX + 7, 40, 7, palette.sapphire, 0.9),
    `<text class="f-serif" x="${startX + 24}" y="47" font-size="26" font-weight="700" fill="${palette.text}">${escapeXml(title)}</text>`,
    `<text class="f-sans" x="${W - startX}" y="45" text-anchor="end" font-size="13" font-weight="500" fill="${palette.secondary}">${escapeXml(subtitle)}</text>`,
    `<line x1="${startX}" y1="62" x2="${W - startX}" y2="62" stroke="${palette.border}" stroke-width="0.9"/>`
  ];

  let sansChars = subtitle;
  const cssRules = [];
  const highlightSet = new Set(['Claude', 'Antigravity', 'T3 Code', 'dbx']);

  tools.forEach((tool, idx) => {
    const row = Math.floor(idx / 8);
    const col = idx % 8;
    const x = startX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const isHL = highlightSet.has(tool.name);
    const iconColor = isHL ? palette.sapphire : palette.text;
    const tileFill = isHL
      ? (isLight ? '#F8F1FA' : '#211B38')
      : palette.elevated;
    const tileStroke = isHL ? palette.iris : palette.border;

    sansChars += tool.name;

    parts.push(
      `<g class="tile t${idx}">` +
      `<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="14" fill="${tileFill}" fill-opacity="${isLight ? '0.90' : '0.88'}" stroke="${tileStroke}" stroke-opacity="${isHL ? '0.52' : '0.90'}" stroke-width="1"/>` +
      // Subtle top frosted highlight rim
      `<line x1="${x + 18}" y1="${y + 1.2}" x2="${x + tileW - 18}" y2="${y + 1.2}" stroke="${isLight ? '#FFFFFF' : palette.sapphire}" stroke-opacity="${isLight ? '0.85' : '0.22'}" stroke-width="1"/>` +
      `<circle cx="${x + tileW - 13}" cy="${y + 13}" r="2.6" fill="${isHL ? palette.blush : palette.iris}" opacity="${isHL ? '0.85' : '0.48'}"/>` +
      renderIcon(tool.icon, x + Math.round((tileW - 32) / 2), y + 24, 32, iconColor) +
      `<text class="f-sans" x="${x + tileW / 2}" y="${y + 84}" text-anchor="middle" font-size="13" font-weight="600" fill="${palette.text}">${escapeXml(tool.name)}</text>` +
      `</g>`
    );

    const s = 2 + idx * 1.3;
    const e = s + 6;
    cssRules.push(
      `.t${idx} { animation: tileFlip${idx} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
      `@keyframes tileFlip${idx} { 0%,${s.toFixed(1)}%{opacity:0.08;transform:scaleX(0.2) scaleY(0.94)} ${e.toFixed(1)}%,90%{opacity:1;transform:scaleX(1) scaleY(1)} 97%,100%{opacity:0.08;transform:scaleX(0.2) scaleY(0.94)} }`
    );
  });

  const styleCss = `
  .tile { transform-box: fill-box; transform-origin: center; }
  @media (prefers-reduced-motion: no-preference) {
    ${cssRules.join('\n    ')}
  }
  ${animeAmbientCss(12, 'skan')}`;

  const fontCss = await buildFontFaceCss({ serif: title, sans: sansChars });
  return svgShell({
    width: W,
    height: H,
    title: 'Tech Stack & Workflow',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD (630 x 340) — Smooth anime capsule towers (log scale), 12s loop
// ---------------------------------------------------------------------------
async function renderStatsCard(data, palette, mode) {
  const W = 630;
  const H = 340;
  const isLight = mode === 'light';
  const id = `sts-${mode}`;
  const title = 'GitHub Stats';
  const metrics = [
    { key: 'Commits', value: data.stats.commits },
    { key: 'PRs', value: data.stats.prs },
    { key: 'Issues', value: data.stats.issues },
    { key: 'Stars', value: data.stats.stars },
    { key: 'Repos', value: data.stats.repos }
  ];

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr'],
    prefix: 'stan',
    bokeh: [
      { x: 560, y: 92, r: 52, color: 'sunlight', op: isLight ? 0.28 : 0.16 },
      { x: 64, y: 120, r: 42, color: 'blush', op: isLight ? 0.22 : 0.14 }
    ],
    stars: [{ x: 578, y: 82, r: 5, color: 'sunlight', op: 0.8 }]
  });

  let sansChars = 'log scale';
  let monoBold = '';

  const parts = [
    scene.background,
    renderStarGlint(35, 38, 6.2, palette.sapphire, 0.9),
    `<text class="f-serif" x="50" y="44" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(title)}</text>`
  ];

  if (data.isSample) {
    const badge = renderSampleBadge(W - 28, 25, palette, mode);
    sansChars += badge.text;
    parts.push(badge.svg);
  } else {
    parts.push(`<text class="f-sans" x="${W - 28}" y="42" text-anchor="end" font-size="12" font-weight="500" fill="${palette.secondary}">log scale</text>`);
  }

  parts.push(`<line x1="28" y1="60" x2="${W - 28}" y2="60" stroke="${palette.border}" stroke-width="0.9"/>`);

  // Smooth rounded capsule segments stacking upward (iris -> sapphire -> blush)
  const ramp = isLight
    ? ['#E8DCF6', '#C9BBF0', '#A9A2EC', '#7F8FEA', '#5574E8', '#3D5FD9', '#6768DE', '#B082D4', '#E298B5', '#F2A7B8']
    : ['#2E254D', '#3D326B', '#4E4490', '#5E58B5', '#6A8FFF', '#7BA0FF', '#99A3FF', '#C4A1EE', '#E49BC2', '#F09BB0'];

  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const maxLog = Math.log10(maxVal + 1);
  const maxSegments = 10;
  const segW = 46;
  const segH = 11.5;
  const segGap = 4.8;
  const baseY = 278;
  const colSpacing = 112;
  const firstColX = 91;

  // Delicate baseline
  parts.push(`<line x1="36" y1="${baseY + 8}" x2="${W - 36}" y2="${baseY + 8}" stroke="${palette.border}" stroke-width="1"/>`);

  const cssRules = [];
  metrics.forEach((m, colIdx) => {
    const cx = firstColX + colIdx * colSpacing;
    const count = m.value <= 0
      ? 1
      : Math.max(1, Math.min(maxSegments, Math.round((Math.log10(m.value + 1) / maxLog) * maxSegments)));

    const numStr = formatNumber(m.value);
    monoBold += numStr;
    sansChars += m.key;

    for (let row = 0; row < count; row += 1) {
      const y = baseY - row * (segH + segGap) - segH;
      const fill = m.value <= 0 ? palette.calendar[0] : ramp[Math.min(ramp.length - 1, row)];
      const cls = `cap cp${colIdx}_${row}`;
      const s = 2 + colIdx * 2.6 + row * 1.1;
      const e = s + 4.5;
      cssRules.push(
        `.cp${colIdx}_${row} { animation: drop${colIdx}_${row} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
        `@keyframes drop${colIdx}_${row} { 0%,${s.toFixed(1)}%{opacity:0;transform:translateY(-16px)} ${e.toFixed(1)}%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0;transform:translateY(-16px)} }`
      );
      parts.push(
        `<rect class="${cls}" x="${cx - segW / 2}" y="${y.toFixed(1)}" width="${segW}" height="${segH}" rx="${(segH / 2).toFixed(1)}" fill="${fill}"/>` +
        // Delicate specular highlight along top edge of each capsule
        `<line class="${cls}" x1="${cx - segW / 2 + 8}" y1="${(y + 2.2).toFixed(1)}" x2="${cx + segW / 2 - 8}" y2="${(y + 2.2).toFixed(1)}" stroke="#FFFFFF" stroke-opacity="${isLight ? '0.45' : '0.24'}" stroke-width="1" stroke-linecap="round"/>`
      );
    }

    const topY = baseY - count * (segH + segGap) - 10;
    const ns = 12 + colIdx * 2.6;
    cssRules.push(
      `.tn${colIdx} { animation: tnIn${colIdx} 12s ease-out infinite; }` +
      `@keyframes tnIn${colIdx} { 0%,${ns.toFixed(1)}%{opacity:0;transform:translateY(4px)} ${(ns + 6).toFixed(1)}%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0;transform:translateY(4px)} }`
    );

    parts.push(
      `<text class="f-mono tn${colIdx}" x="${cx}" y="${topY.toFixed(1)}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(numStr)}</text>` +
      `<text class="f-sans" x="${cx}" y="${baseY + 32}" text-anchor="middle" font-size="13" font-weight="500" fill="${palette.secondary}">${escapeXml(m.key)}</text>`
    );
  });

  const styleCss = `
  @media (prefers-reduced-motion: no-preference) {
    ${cssRules.join('\n    ')}
  }
  ${animeAmbientCss(12, 'stan')}`;

  const fontCss = await buildFontFaceCss({ serif: title, sans: sansChars, monoBold });
  return svgShell({
    width: W,
    height: H,
    title: 'GitHub Stats',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD (630 x 340) — 10x10 rounded anime beads (1% each), 12s loop
// ---------------------------------------------------------------------------
async function renderLanguagesCard(data, config, palette, mode) {
  const W = 630;
  const H = 340;
  const isLight = mode === 'light';
  const id = `lng-${mode}`;
  const title = 'Languages';

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tl', 'br'],
    prefix: 'lnan',
    bokeh: [{ x: 560, y: 298, r: 58, color: 'blush', op: isLight ? 0.26 : 0.16 }],
    petals: [{ x: 586, y: 306, scale: 0.66, rot: 22, op: isLight ? 0.44 : 0.28 }],
    stars: [{ x: 268, y: 84, r: 4.5, color: 'sunlight', op: 0.78 }]
  });

  // Top 5 + Other summing strictly to 100 units
  const sorted = [...(data.languages ?? [])].filter((l) => l.size > 0);
  const topN = sorted.slice(0, 5);
  const restSize = sorted.slice(5).reduce((s, l) => s + l.size, 0);
  const buckets = [...topN];
  if (restSize > 0) buckets.push({ name: 'Other', size: restSize });

  const totalSize = Math.max(1, buckets.reduce((s, b) => s + b.size, 0));
  const rawShares = buckets.map((b) => (b.size / totalSize) * 100);
  const floors = rawShares.map((s) => Math.floor(s));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = rawShares
    .map((s, i) => ({ i, frac: s - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < order.length && remainder > 0; k += 1) {
    floors[order[k].i] += 1;
    remainder -= 1;
  }

  const langColors = config.languageColors[mode] ?? {};
  const fallback = [palette.sapphire, palette.blush, palette.iris, palette.sunlight, palette.calendar[3], palette.secondary];
  const entries = buckets.map((b, i) => ({
    name: b.name,
    pct: floors[i],
    color: langColors[b.name] ?? fallback[i % fallback.length]
  }));

  const cells = [];
  for (const e of entries) {
    for (let k = 0; k < e.pct; k += 1) cells.push(e.color);
  }
  while (cells.length < 100) cells.push(palette.calendar[0]);

  let sansChars = '1 unit = 1%';
  let monoBold = '';

  const parts = [
    scene.background,
    renderStarGlint(35, 38, 6.2, palette.blush, 0.9),
    `<text class="f-serif" x="50" y="44" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(title)}</text>`
  ];

  if (data.isSample) {
    const badge = renderSampleBadge(W - 28, 25, palette, mode);
    sansChars += badge.text;
    parts.push(badge.svg);
  } else {
    parts.push(`<text class="f-sans" x="${W - 28}" y="42" text-anchor="end" font-size="12" font-weight="500" fill="${palette.secondary}">1 unit = 1%</text>`);
  }
  parts.push(`<line x1="28" y1="60" x2="${W - 28}" y2="60" stroke="${palette.border}" stroke-width="0.9"/>`);

  // Left: 10x10 delicate rounded anime beads (circles with tiny specular glint)
  const gx = 46;
  const gy = 92;
  const step = 22;
  const rBead = 7.8;

  const cssRules = [];
  for (let b = 0; b < 20; b += 1) {
    const s = 2 + b * 0.9;
    const e = s + 5;
    cssRules.push(
      `.lw${b} { animation: lPop${b} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
      `@keyframes lPop${b} { 0%,${s.toFixed(1)}%{opacity:0.08;transform:scale(0.35)} ${e.toFixed(1)}%,90%{opacity:1;transform:scale(1)} 97%,100%{opacity:0.08;transform:scale(0.35)} }`
    );
  }

  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const cx = gx + c * step;
    const cy = gy + r * step;
    const bucket = Math.floor(i / 5);
    parts.push(
      `<g class="lbead lw${bucket}">` +
      `<circle cx="${cx}" cy="${cy}" r="${rBead}" fill="${cells[i]}"/>` +
      `<circle cx="${cx - 2.2}" cy="${cy - 2.2}" r="2" fill="#FFFFFF" opacity="${isLight ? '0.32' : '0.20'}"/>` +
      `</g>`
    );
  }

  // Right: clean editorial legend
  const lx = 294;
  const lyStart = 104;
  const rowStep = 36;
  entries.forEach((e, idx) => {
    const y = lyStart + idx * rowStep;
    const pctStr = `${e.pct}%`;
    sansChars += e.name;
    monoBold += pctStr;
    parts.push(
      `<circle cx="${lx + 6}" cy="${y - 4}" r="6" fill="${e.color}"/>` +
      `<text class="f-sans" x="${lx + 22}" y="${y + 1}" font-size="14" font-weight="500" fill="${palette.text}">${escapeXml(e.name)}</text>` +
      `<text class="f-mono" x="${W - 34}" y="${y + 1}" text-anchor="end" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(pctStr)}</text>`
    );
    if (idx < entries.length - 1) {
      parts.push(
        `<line x1="${lx}" y1="${y + 16}" x2="${W - 34}" y2="${y + 16}" stroke="${palette.border}" stroke-opacity="0.48" stroke-width="0.75"/>`
      );
    }
  });

  const styleCss = `
  .lbead { transform-box: fill-box; transform-origin: center; }
  @media (prefers-reduced-motion: no-preference) {
    ${cssRules.join('\n    ')}
  }
  ${animeAmbientCss(12, 'lnan')}`;

  const fontCss = await buildFontFaceCss({ serif: title, sans: sansChars, monoBold });
  return svgShell({
    width: W,
    height: H,
    title: 'Top Languages',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD (1280 x 320) — Full year graph + luminous longest streak, 14s loop
// ---------------------------------------------------------------------------
async function renderStreakCard(data, palette, mode) {
  const W = 1280;
  const H = 320;
  const isLight = mode === 'light';
  const id = `str-${mode}`;
  const title = 'Contribution Streak';

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr', 'bl'],
    prefix: 'stran',
    bokeh: [
      { x: 1140, y: 274, r: 66, color: 'blush', op: isLight ? 0.24 : 0.16 },
      { x: 1020, y: 82, r: 54, color: 'sunlight', op: isLight ? 0.24 : 0.15 }
    ],
    petals: [{ x: 1236, y: 282, scale: 0.66, rot: 28, op: isLight ? 0.44 : 0.28 }],
    stars: [{ x: 1226, y: 40, r: 5.5, color: 'sunlight', op: 0.82 }]
  });

  const weeks = data.calendar?.weeks ?? [];
  const longestDates = data.streaks?.longest?.dates ?? [];
  const longestSet = new Map();
  longestDates.forEach((d, idx) => longestSet.set(d, idx));

  const cell = 13;
  const gap = 3;
  const step = cell + gap;
  const gx = 64;
  const gy = 104;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let sansChars = 'Mon Wed Fri Less More Longest streak Total Contributions Current Streak past 12 months no active streak —' + months.join('');
  let monoBold = formatNumber(data.calendar.totalContributions) + formatNumber(data.streaks.current.length) + formatNumber(data.streaks.longest.length) + 'days';

  const parts = [
    scene.background,
    renderStarGlint(39, 38, 6.5, palette.sapphire, 0.9),
    `<text class="f-serif" x="56" y="44" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(title)}</text>`
  ];

  if (data.isSample) {
    const badge = renderSampleBadge(W - 32, 25, palette, mode);
    sansChars += badge.text;
    parts.push(badge.svg);
  }
  parts.push(`<line x1="32" y1="60" x2="${W - 32}" y2="60" stroke="${palette.border}" stroke-width="0.9"/>`);

  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (!first) return;
    const m = Number(first.date.slice(5, 7)) - 1;
    if (m !== lastMonth && wi > 0) {
      parts.push(`<text class="f-sans" x="${gx + wi * step}" y="${gy - 12}" font-size="10.5" font-weight="500" fill="${palette.secondary}">${months[m]}</text>`);
      lastMonth = m;
    } else if (wi === 0) {
      lastMonth = m;
    }
  });

  parts.push(
    `<text class="f-sans" x="34" y="${gy + 1 * step + 10}" font-size="10.5" font-weight="500" fill="${palette.secondary}">Mon</text>` +
    `<text class="f-sans" x="34" y="${gy + 3 * step + 10}" font-size="10.5" font-weight="500" fill="${palette.secondary}">Wed</text>` +
    `<text class="f-sans" x="34" y="${gy + 5 * step + 10}" font-size="10.5" font-weight="500" fill="${palette.secondary}">Fri</text>`
  );

  const weekBuckets = 14;
  const cssRules = [];
  for (let b = 0; b < weekBuckets; b += 1) {
    const s = 1 + b * 1.1;
    const e = s + 5;
    cssRules.push(
      `.sw${b} { animation: sWeek${b} 14s ease-out infinite; }` +
      `@keyframes sWeek${b} { 0%,${s.toFixed(1)}%{opacity:0.08;transform:scale(0.55)} ${e.toFixed(1)}%,90%{opacity:1;transform:scale(1)} 97%,100%{opacity:0.08;transform:scale(0.55)} }`
    );
  }

  const streakTotal = Math.max(1, longestDates.length);
  const streakBuckets = Math.min(16, streakTotal);
  const streakFill = palette.blush;
  const streakStroke = isLight ? '#D46A84' : palette.sunlight;

  for (let b = 0; b < streakBuckets; b += 1) {
    const s = 26 + b * 1.1;
    const peak = s + 2.8;
    cssRules.push(
      `.stk${b} { animation: stkLit${b} 14s ease-out infinite; }` +
      `@keyframes stkLit${b} {` +
      `0%, 16% { opacity: 0.12; fill: ${palette.calendar[2]}; stroke-opacity: 0; }` +
      `22%, ${s.toFixed(1)}% { opacity: 1; fill: ${palette.calendar[3]}; stroke-opacity: 0; }` +
      `${peak.toFixed(1)}%, 90% { opacity: 1; fill: ${streakFill}; stroke-opacity: 0.92; }` +
      `97%, 100% { opacity: 0.12; fill: ${palette.calendar[2]}; stroke-opacity: 0; }` +
      `}`
    );
  }

  weeks.forEach((week, wi) => {
    const bucket = Math.min(weekBuckets - 1, Math.floor((wi / Math.max(1, weeks.length - 1)) * weekBuckets));
    week.forEach((day, di) => {
      const x = gx + wi * step;
      const y = gy + di * step;
      const stkIdx = longestSet.get(day.date);
      if (stkIdx !== undefined) {
        const sb = Math.min(streakBuckets - 1, Math.floor((stkIdx / streakTotal) * streakBuckets));
        parts.push(
          `<rect class="scell stk${sb}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4.2" fill="${streakFill}" stroke="${streakStroke}" stroke-width="1"/>`
        );
      } else {
        const lvl = Math.max(0, Math.min(4, day.level ?? 0));
        parts.push(
          `<rect class="scell sw${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4.2" fill="${palette.calendar[lvl]}"/>`
        );
      }
    });
  });

  // Symmetrical legend
  const legY = gy + 7 * step + 28;
  parts.push(
    `<rect x="${gx}" y="${legY - 9}" width="11" height="11" rx="3.4" fill="${streakFill}" stroke="${streakStroke}" stroke-width="0.9"/>` +
    `<text class="f-sans" x="${gx + 18}" y="${legY + 0.5}" font-size="11" font-weight="500" fill="${palette.secondary}">Longest streak</text>`
  );
  const scaleRightX = gx + weeks.length * step - 4;
  parts.push(`<text class="f-sans" x="${scaleRightX}" y="${legY + 0.5}" text-anchor="end" font-size="11" font-weight="500" fill="${palette.secondary}">More</text>`);
  for (let i = 4; i >= 0; i -= 1) {
    const sx = scaleRightX - 36 - (4 - i) * 14 - 11;
    parts.push(`<rect x="${sx}" y="${legY - 9}" width="11" height="11" rx="3.4" fill="${palette.calendar[i]}"/>`);
  }
  parts.push(`<text class="f-sans" x="${scaleRightX - 110}" y="${legY + 0.5}" text-anchor="end" font-size="11" font-weight="500" fill="${palette.secondary}">Less</text>`);

  // Soft vertical divider
  const splitX = 936;
  parts.push(`<line x1="${splitX}" y1="84" x2="${splitX}" y2="282" stroke="${palette.border}" stroke-width="0.9"/>`);

  // Right summary panel
  const statX = splitX + 34;
  const curRange = data.streaks.current.length > 0
    ? `${formatDateShort(data.streaks.current.start)} – ${formatDateShort(data.streaks.current.end)}`
    : 'no active streak';
  const longRange = data.streaks.longest.length > 0
    ? `${formatDateShort(data.streaks.longest.start)} – ${formatDateShort(data.streaks.longest.end)}`
    : '—';

  const summaryItems = [
    { label: 'Total Contributions', val: formatNumber(data.calendar.totalContributions), sub: 'past 12 months', accent: palette.sapphire },
    { label: 'Current Streak', val: `${formatNumber(data.streaks.current.length)} days`, sub: curRange, accent: palette.iris },
    { label: 'Longest Streak', val: `${formatNumber(data.streaks.longest.length)} days`, sub: longRange, accent: palette.blush }
  ];

  summaryItems.forEach((item, idx) => {
    const y = 110 + idx * 66;
    sansChars += item.label + item.sub;
    monoBold += item.val;
    parts.push(
      `<rect x="${statX}" y="${y - 12}" width="5.5" height="42" rx="2.75" fill="${item.accent}" opacity="0.92"/>` +
      `<text class="f-sans" x="${statX + 18}" y="${y - 2}" font-size="11.5" font-weight="500" fill="${palette.secondary}">${escapeXml(item.label)}</text>` +
      `<text class="f-mono" x="${statX + 18}" y="${y + 22}" font-size="22" font-weight="700" fill="${palette.text}">${escapeXml(item.val)}</text>` +
      `<text class="f-sans" x="${W - 36}" y="${y + 19}" text-anchor="end" font-size="11" font-weight="500" fill="${palette.secondary}">${escapeXml(item.sub)}</text>`
    );
  });

  const styleCss = `
  .scell { transform-box: fill-box; transform-origin: center; }
  @media (prefers-reduced-motion: no-preference) {
    ${cssRules.join('\n    ')}
  }
  ${animeAmbientCss(14, 'stran')}`;

  const fontCss = await buildFontFaceCss({ serif: title, sans: sansChars, monoBold });
  return svgShell({
    width: W,
    height: H,
    title: 'Contribution Streak',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 7a. PROJECTS HEADER CARD (1280 x 86) — Anime chapter banner, 10s loop
// ---------------------------------------------------------------------------
async function renderProjectsHeaderCard(config, palette, mode) {
  const W = 1280;
  const H = 86;
  const isLight = mode === 'light';
  const id = `ph-${mode}`;
  const title = 'Featured Projects';
  const countText = `${config.projects.length} builds · 1 private chapter`;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr', 'bl'],
    prefix: 'phan',
    bokeh: [{ x: 960, y: 42, r: 58, color: 'sunlight', op: isLight ? 0.28 : 0.16 }],
    petals: [{ x: 904, y: 44, scale: 0.7, rot: 26, op: isLight ? 0.44 : 0.28 }],
    stars: [{ x: 944, y: 34, r: 5, color: 'blush', op: 0.8 }]
  });

  const parts = [
    scene.background,
    `<g class="ph-emblem">`,
    renderStarGlint(48, 43, 10, palette.sapphire, 0.9),
    renderStarGlint(60, 32, 4.5, palette.blush, 0.88),
    `</g>`,
    `<text class="f-serif" x="78" y="51" font-size="27" font-weight="700" fill="${palette.text}">${escapeXml(title)}</text>`,
    `<text class="f-sans" x="${W - 38}" y="48" text-anchor="end" font-size="13" font-weight="500" fill="${palette.secondary}">${escapeXml(countText)}</text>`
  ];

  const styleCss = `
  @media (prefers-reduced-motion: no-preference) {
    .ph-emblem { animation: phPulse 10s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  }
  @keyframes phPulse { 0%,8%{opacity:0.45;transform:scale(0.86)} 20%,88%{opacity:1;transform:scale(1)} 96%,100%{opacity:0.45;transform:scale(0.86)} }
  ${animeAmbientCss(10, 'phan')}`;

  const fontCss = await buildFontFaceCss({ serif: title, sans: countText });
  return svgShell({
    width: W,
    height: H,
    title: 'Featured Projects',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 7b. PROJECT CARD (630 x 214) — half-width stationery panel, 12s loop
// ---------------------------------------------------------------------------
async function renderProjectCard(project, config, palette, mode, index) {
  const W = 630;
  const H = 214;
  const isLight = mode === 'light';
  const isStealth = Boolean(project.stealth);
  const id = `pr-${project.slug}-${mode}`;
  const langColor = config.languageColors[mode]?.[project.language] ?? palette.sapphire;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    dashed: isStealth,
    flourishes: isStealth ? ['tr', 'bl'] : ['tr'],
    prefix: `p${index}an`,
    bokeh: [{ x: 560, y: 120, r: 58, color: isStealth ? 'blush' : 'sunlight', op: isLight ? 0.28 : 0.18 }],
    petals: isStealth
      ? [
          { x: 576, y: 112, scale: 0.72, rot: 26, op: isLight ? 0.50 : 0.34 },
          { x: 540, y: 146, scale: 0.58, rot: -20, op: isLight ? 0.40 : 0.26 }
        ]
      : [{ x: 582, y: 124, scale: 0.62, rot: 18, op: isLight ? 0.38 : 0.24 }],
    stars: [{ x: 586, y: 92, r: 4.5, color: isStealth ? 'blush' : 'sunlight', op: 0.76 }]
  });

  const descLines = wrapText(project.description, 58, 3);
  const padX = 28;
  const titleY = 46;

  const parts = [scene.background];

  if (isStealth) {
    parts.push(renderVectorLock(padX, titleY - 19, 19, palette.blush));
    parts.push(`<text class="f-serif" x="${padX + 27}" y="${titleY}" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>`);
    const pw = 80;
    parts.push(
      `<rect x="${W - padX - pw}" y="${titleY - 18}" width="${pw}" height="23" rx="11.5" fill="${isLight ? '#FCEEF2' : '#2C2038'}" stroke="${palette.blush}" stroke-width="0.95"/>` +
      `<circle cx="${W - padX - pw + 11}" cy="${titleY - 6.5}" r="2.8" fill="${palette.blush}"/>` +
      `<text class="f-mono" x="${W - padX - pw + 20}" y="${titleY - 2.8}" font-size="10.2" font-weight="700" fill="${palette.text}">PRIVATE</text>`
    );
  } else {
    parts.push(renderStarGlint(padX + 6, titleY - 8, 6.2, palette.sapphire, 0.9));
    parts.push(`<text class="f-serif" x="${padX + 22}" y="${titleY}" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>`);
    parts.push(renderVectorArrowUpRight(W - padX - 18, titleY - 16, 17, palette.secondary));
  }

  parts.push(`<line x1="${padX}" y1="62" x2="${W - padX}" y2="62" stroke="${palette.border}" stroke-width="0.85"/>`);

  descLines.forEach((line, li) => {
    parts.push(
      `<text class="f-sans pdesc pd${index}" x="${padX}" y="${89 + li * 21.5}" font-size="13.5" font-weight="400" fill="${palette.secondary}">${escapeXml(line)}</text>`
    );
  });

  // Bottom metadata row: circular language dot + name, right-aligned soft pill tags
  const footY = 179;
  parts.push(
    `<circle cx="${padX + 5.5}" cy="${footY - 4.5}" r="5.5" fill="${langColor}"/>` +
    `<text class="f-sans" x="${padX + 19}" y="${footY}" font-size="13" font-weight="600" fill="${palette.text}">${escapeXml(project.language)}</text>`
  );

  let tx = W - padX;
  for (let i = project.tags.length - 1; i >= 0; i -= 1) {
    const tag = project.tags[i];
    const tw = Math.max(50, Math.round(tag.length * 7.2 + 22));
    tx -= tw;
    const isPriv = isStealth && tag.toLowerCase() === 'private';
    parts.push(
      `<rect x="${tx}" y="${footY - 15}" width="${tw}" height="22" rx="11" fill="${isPriv ? (isLight ? '#FCEEF2' : '#2C2038') : palette.elevated}" stroke="${isPriv ? palette.blush : palette.border}" stroke-width="0.85"/>` +
      `<text class="f-mono" x="${tx + tw / 2}" y="${footY - 0.5}" text-anchor="middle" font-size="10.6" font-weight="400" fill="${palette.secondary}">${escapeXml(tag)}</text>`
    );
    tx -= 8;
  }

  const delayPct = index * 3.5;
  const styleCss = `
  @media (prefers-reduced-motion: no-preference) {
    .pd${index} { animation: projIn${index} 12s ease-out infinite; }
  }
  @keyframes projIn${index} { 0%,${delayPct.toFixed(1)}%{opacity:0.22;transform:translateY(5px)} ${(delayPct + 12).toFixed(1)}%,90%{opacity:1;transform:translateY(0)} 97%,100%{opacity:0.22;transform:translateY(5px)} }
  ${animeAmbientCss(12, `p${index}an`)}`;

  const fontCss = await buildFontFaceCss({
    serif: project.name,
    sans: descLines.join('') + project.language,
    monoRegular: project.tags.join(''),
    monoBold: isStealth ? 'PRIVATE' : ''
  });

  return svgShell({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARD (300 x 86) — Stationery bookmark buttons, 10s loop
// ---------------------------------------------------------------------------
async function renderLinkCard(link, palette, mode, index) {
  const W = 300;
  const H = 86;
  const isLight = mode === 'light';
  const id = `lk-${link.id}-${mode}`;
  const sheenId = `${id}-sheen`;
  const clipId = `${id}-lclip`;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tr'],
    prefix: `l${index}an`
  });

  const extraDefs = `<defs>
  <clipPath id="${clipId}"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="17"/></clipPath>
  <linearGradient id="${sheenId}" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${isLight ? palette.sunlight : palette.sapphire}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${isLight ? '#FFFFFF' : palette.sunlight}" stop-opacity="${isLight ? '0.52' : '0.18'}"/>
    <stop offset="100%" stop-color="${palette.blush}" stop-opacity="0"/>
  </linearGradient>
</defs>`;

  const parts = [
    scene.background,
    `<g class="lk l${index}">`,
    `<circle cx="46" cy="43" r="23" fill="${palette.elevated}" stroke="${palette.border}" stroke-width="0.95"/>`,
    renderIcon(link.icon, 34.5, 31.5, 23, palette.sapphire),
    `<text class="f-sans" x="82" y="39" font-size="15.5" font-weight="700" fill="${palette.text}">${escapeXml(link.label)}</text>`,
    `<text class="f-mono" x="82" y="58" font-size="11" font-weight="400" fill="${palette.secondary}">${escapeXml(link.handle)}</text>`,
    `</g>`,
    `<g clip-path="url(#${clipId})"><rect class="lsheen ls${index}" x="-90" y="0" width="70" height="${H}" transform="skewX(-18)" fill="url(#${sheenId})"/></g>`
  ];

  const s = index * 3.5;
  const sheenStart = 34 + index * 5;
  const styleCss = `
  .lsheen { opacity: 0; }
  @media (prefers-reduced-motion: no-preference) {
    .l${index} { animation: lkPop${index} 10s cubic-bezier(0.22, 1, 0.36, 1) infinite; transform-box: fill-box; transform-origin: center; }
    .ls${index} { animation: lkSheen${index} 10s ease-in-out infinite; }
  }
  @keyframes lkPop${index} { 0%,${s.toFixed(1)}%{opacity:0.2;transform:scaleX(0.75) translateY(3px)} ${(s + 12).toFixed(1)}%,88%{opacity:1;transform:scaleX(1) translateY(0)} 96%,100%{opacity:0.2;transform:scaleX(0.75) translateY(3px)} }
  @keyframes lkSheen${index} { 0%,${sheenStart}%{opacity:0;transform:skewX(-18deg) translateX(0)} ${sheenStart + 3}%{opacity:1} ${sheenStart + 14}%{opacity:0.9;transform:skewX(-18deg) translateX(460px)} ${sheenStart + 17}%,100%{opacity:0;transform:skewX(-18deg) translateX(460px)} }`;

  const fontCss = await buildFontFaceCss({ sans: link.label, monoRegular: link.handle });
  return svgShell({
    width: W,
    height: H,
    title: `${link.label} (${link.handle})`,
    defs: scene.defs + extraDefs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD (1280 x 124) — Serene anime end-card strip, 10s loop
// ---------------------------------------------------------------------------
async function renderFooterCard(config, palette, mode) {
  const W = 1280;
  const H = 124;
  const isLight = mode === 'light';
  const id = `ft-${mode}`;

  const scene = renderAnimeScene({
    id,
    width: W,
    height: H,
    palette,
    mode,
    flourishes: ['tl', 'br'],
    prefix: 'ftan',
    bokeh: [
      { x: 108, y: 62, r: 62, color: 'sunlight', op: isLight ? 0.28 : 0.16 },
      { x: 1170, y: 62, r: 64, color: 'blush', op: isLight ? 0.26 : 0.18 }
    ],
    petals: [
      { x: 138, y: 74, scale: 0.72, rot: -18, op: isLight ? 0.48 : 0.30 },
      { x: 1142, y: 48, scale: 0.78, rot: 32, op: isLight ? 0.48 : 0.30 }
    ],
    stars: [
      { x: 96, y: 38, r: 4.5, color: 'sunlight', op: 0.8 },
      { x: 1196, y: 78, r: 5, color: 'iris', op: 0.76 }
    ]
  });

  const cmd = '$ git push origin main';
  const status = 'Everything up-to-date';
  const attr = `${config.fullName || config.name} · ${config.location} · @${config.username}`;

  const barCount = 24;
  const segW = 24;
  const segGap = 6;
  const barW = barCount * (segW + segGap) - segGap;
  const barX = Math.round((W - barW) / 2);
  const barY = 54;

  const parts = [
    scene.background,
    `<text class="f-mono" x="${barX}" y="40" font-size="13" font-weight="400" fill="${palette.secondary}">${escapeXml(cmd)}</text>`,
    `<g class="done-status">` +
    renderVectorCheck(barX + barW - 188, 28, 15, palette.sapphire) +
    `<text class="f-mono" x="${barX + barW}" y="40" text-anchor="end" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(status)}</text>` +
    `</g>`
  ];

  // Segmented glowing rounded capsule progress bar (sapphire -> iris -> blush)
  const cssRules = [];
  const barColors = isLight
    ? ['#5574E8', '#3D5FD9', '#6768DE', '#9E8CE8', '#C690C9', '#F2A7B8']
    : ['#5A52AD', '#6A8FFF', '#7BA0FF', '#9FA2FF', '#C4A1EE', '#F09BB0'];

  for (let i = 0; i < barCount; i += 1) {
    const x = barX + i * (segW + segGap);
    const cIdx = Math.min(barColors.length - 1, Math.floor((i / (barCount - 1)) * barColors.length));
    const fill = barColors[cIdx];
    parts.push(
      `<rect x="${x}" y="${barY}" width="${segW}" height="12" rx="6" fill="${palette.calendar[0]}" opacity="0.8"/>` +
      `<rect class="fb fb${i}" x="${x}" y="${barY}" width="${segW}" height="12" rx="6" fill="${fill}"/>`
    );
    const s = 4 + i * 1.2;
    const e = s + 4.5;
    cssRules.push(
      `.fb${i} { animation: fbFill${i} 10s cubic-bezier(0.22, 1, 0.36, 1) infinite; }` +
      `@keyframes fbFill${i} { 0%,${s.toFixed(1)}%{opacity:0;transform:scale(0.55)} ${e.toFixed(1)}%,88%{opacity:1;transform:scale(1)} 96%,100%{opacity:0;transform:scale(0.55)} }`
    );
  }

  parts.push(
    renderStarGlint(barX - 18, barY + 6, 4.5, palette.sunlight, 0.85, 'ftan-star ftan-s0'),
    renderStarGlint(barX + barW + 18, barY + 6, 4.5, palette.blush, 0.85, 'ftan-star ftan-s1'),
    `<text class="f-serif" x="${W / 2}" y="98" text-anchor="middle" font-size="16" font-style="italic" font-weight="500" fill="${palette.secondary}">${escapeXml(attr)}</text>`
  );

  const styleCss = `
  .fb { transform-box: fill-box; transform-origin: center; }
  @media (prefers-reduced-motion: no-preference) {
    ${cssRules.join('\n    ')}
    .done-status { animation: doneIn 10s ease-out infinite; }
  }
  @keyframes doneIn { 0%,34%{opacity:0.15;transform:translateY(3px)} 44%,88%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0.15;transform:translateY(3px)} }
  ${animeAmbientCss(10, 'ftan')}`;

  const fontCss = await buildFontFaceCss({ monoRegular: cmd, monoBold: status, serifItalic: attr });
  return svgShell({
    width: W,
    height: H,
    title: 'Footer — git push origin main',
    defs: scene.defs,
    fontCss,
    styleCss,
    body: parts.join('\n')
  });
}

// ---------------------------------------------------------------------------
// README.md generator
// ---------------------------------------------------------------------------
function pictureTag(name, alt, width) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />`,
    `  <img width="${width}" alt="${escapeXml(alt)}" src="./profile/cards/${name}-light.svg" />`,
    `</picture>`
  ].join('\n');
}

function generateReadme(config) {
  const p = config.projects;
  const l = config.links;

  return `<div align="center">

${pictureTag('header', `${config.name} — ${config.role}`, '100%')}

<br/>

${pictureTag('about', 'About me — git log --graph timeline', '100%')}

<br/>

${pictureTag('stack', 'Tech stack and workflow — 16 tools', '100%')}

<br/>

${pictureTag('stats', 'GitHub stats — commits, PRs, issues, stars and repos', '49%')}
${pictureTag('languages', 'Top languages — 10x10 breakdown', '49%')}

<br/>

${pictureTag('streak', 'Contribution graph and longest streak', '100%')}

<br/>

${pictureTag('projects-header', 'Featured projects heading', '100%')}

<br/>

<a href="${p[0].url}">
${pictureTag(`project-${p[0].slug}`, `${p[0].name} (private): ${p[0].description}`, '49%')}
</a>
<a href="${p[1].url}">
${pictureTag(`project-${p[1].slug}`, `${p[1].name}: ${p[1].description}`, '49%')}
</a>

<br/>

<a href="${p[2].url}">
${pictureTag(`project-${p[2].slug}`, `${p[2].name}: ${p[2].description}`, '49%')}
</a>
<a href="${p[3].url}">
${pictureTag(`project-${p[3].slug}`, `${p[3].name}: ${p[3].description}`, '49%')}
</a>

<br/>

<a href="${l[0].url}">
${pictureTag(`link-${l[0].id}`, `${l[0].label} — ${l[0].handle}`, '23%')}
</a>
<a href="${l[1].url}">
${pictureTag(`link-${l[1].id}`, `${l[1].label} — ${l[1].handle}`, '23%')}
</a>
<a href="${l[2].url}">
${pictureTag(`link-${l[2].id}`, `${l[2].label} — ${l[2].handle}`, '23%')}
</a>
<a href="${l[3].url}">
${pictureTag(`link-${l[3].id}`, `${l[3].label} — ${l[3].handle}`, '23%')}
</a>

<br/>

${pictureTag('footer', 'Footer — git push origin main: Everything up-to-date', '100%')}

</div>
`;
}

// ---------------------------------------------------------------------------
// Main entrypoint
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  await loadFonts({
    monoRegular: resolve(__dirname, 'fonts', 'JetBrainsMono-Regular.ttf'),
    monoBold: resolve(__dirname, 'fonts', 'JetBrainsMono-Bold.ttf'),
    serif: resolve(__dirname, 'fonts', 'CormorantGaramond.ttf'),
    serifItalic: resolve(__dirname, 'fonts', 'CormorantGaramond-Italic.ttf'),
    sans: resolve(__dirname, 'fonts', 'PlusJakartaSans.ttf')
  });

  let data;
  if (existsSync(DATA_PATH)) {
    data = JSON.parse(await readFile(DATA_PATH, 'utf8'));
    console.log(`Using fetched GitHub data from ${DATA_PATH} (fetchedAt: ${data.fetchedAt})`);
  } else {
    data = buildSampleData(config.username);
    console.log('No profile/data/github.json found; rendering with sample data ("Sample data" labels enabled).');
  }

  const avatarPath = resolve(ROOT, config.avatar);
  const portrait = await buildPortraitDataUri(avatarPath, 320, 372);
  console.log(`Embedded portrait: ${portrait.width}x${portrait.height} JPEG (${Math.round(portrait.bytes / 1024)} KB)`);

  await mkdir(CARDS_DIR, { recursive: true });

  const modes = ['light', 'dark'];
  let fileCount = 0;
  const writtenFiles = new Set();

  const save = async (name, mode, content) => {
    const fileName = `${name}-${mode}.svg`;
    await writeFile(resolve(CARDS_DIR, fileName), content, 'utf8');
    writtenFiles.add(fileName);
    fileCount += 1;
  };

  for (const mode of modes) {
    const palette = config.theme[mode];
    await save('header', mode, await renderHeaderCard(config, palette, mode, portrait));
    await save('about', mode, await renderAboutCard(config, palette, mode));
    await save('stack', mode, await renderStackCard(config, palette, mode));
    await save('stats', mode, await renderStatsCard(data, palette, mode));
    await save('languages', mode, await renderLanguagesCard(data, config, palette, mode));
    await save('streak', mode, await renderStreakCard(data, palette, mode));
    await save('projects-header', mode, await renderProjectsHeaderCard(config, palette, mode));

    for (let i = 0; i < config.projects.length; i += 1) {
      const p = config.projects[i];
      await save(`project-${p.slug}`, mode, await renderProjectCard(p, config, palette, mode, i));
    }
    for (let i = 0; i < config.links.length; i += 1) {
      const l = config.links[i];
      await save(`link-${l.id}`, mode, await renderLinkCard(l, palette, mode, i));
    }
    await save('footer', mode, await renderFooterCard(config, palette, mode));
  }

  for (const existing of await readdir(CARDS_DIR)) {
    if (existing.endsWith('.svg') && !writtenFiles.has(existing)) {
      await unlink(resolve(CARDS_DIR, existing));
    }
  }

  await writeFile(README_PATH, generateReadme(config), 'utf8');
  console.log(`Rendered ${fileCount} SVGs to profile/cards/ and updated README.md (sample=${data.isSample}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
