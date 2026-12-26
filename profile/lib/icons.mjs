import * as si from 'simple-icons';

const bySlug = new Map(
  Object.values(si)
    .filter((v) => v && typeof v === 'object' && typeof v.slug === 'string' && typeof v.path === 'string')
    .map((v) => [v.slug, v])
);

/**
 * Minimalist 24x24 line icons matching card ink stroke for tools/links absent from simple-icons.
 */
function customIcon(key, color) {
  switch (key) {
    case 'csharp':
      return `<g fill="none" stroke="${color}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">` +
        `<path d="M12.2 6.8A6.2 6.2 0 1 0 12.2 17.2"/>` +
        `<path d="M15.6 8.5v7M19.1 8.5v7M13.9 10.6h6.9M13.9 13.4h6.9"/>` +
        `</g>`;
    case 'antigravity':
      return `<g fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
        `<path d="M5.5 18.5C7.2 10.2 9.8 6 12 6s4.8 4.2 6.5 12.5"/>` +
        `<path d="M8.4 14.3c1.2-.8 2.4-1.2 3.6-1.2s2.4.4 3.6 1.2"/>` +
        `</g>` +
        `<circle cx="12" cy="3.3" r="1.4" fill="${color}"/>`;
    case 't3code':
      return `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
        `<rect x="3" y="4.5" width="18" height="15" rx="3.5"/>` +
        `<path d="M6.6 9.5h4.8M9 9.5v5.5"/>` +
        `<path d="M13.6 9.5h3.5l-2 2.6a1.7 1.7 0 1 1-1.6 2.8"/>` +
        `</g>`;
    case 'dbx':
      return `<g fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
        `<ellipse cx="12" cy="6.2" rx="7" ry="2.8"/>` +
        `<path d="M5 6.2v5.4c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6.2"/>` +
        `<path d="M5 11.6v5.6c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-5.6"/>` +
        `</g>` +
        `<circle cx="12" cy="16.9" r="1.2" fill="${color}"/>`;
    case 'linkedin':
      return `<g fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
        `<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/>` +
        `<path d="M8.2 10.6v5.6M11.8 16.2v-3.2a2.1 2.1 0 0 1 4.2 0v3.2"/>` +
        `</g>` +
        `<circle cx="8.2" cy="8.1" r="1.1" fill="${color}"/>`;
    case 'email':
      return `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
        `<rect x="3" y="5.5" width="18" height="13" rx="3"/>` +
        `<path d="M4.2 7.2 12 12.8l7.8-5.6"/>` +
        `</g>`;
    default:
      return `<circle cx="12" cy="12" r="7" fill="none" stroke="${color}" stroke-width="1.75"/>`;
  }
}

export function renderIcon(slug, x, y, size, color) {
  const icon = bySlug.get(slug);
  const scale = (size / 24).toFixed(4);
  if (icon) {
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${icon.path}" fill="${color}"/></g>`;
  }
  return `<g transform="translate(${x},${y}) scale(${scale})">${customIcon(slug, color)}</g>`;
}

export function renderVectorPin(x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M12 21s-6.5-5.6-6.5-10.8a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/>` +
    `<circle cx="12" cy="10.2" r="2.3"/>` +
    `</g>`;
}

export function renderVectorLock(x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
    `<rect x="4.5" y="10.5" width="15" height="10" rx="3"/>` +
    `<path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>` +
    `<circle cx="12" cy="15.5" r="1.2" fill="${color}" stroke="none"/>` +
    `</g>`;
}

export function renderVectorCheck(x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M4.5 12.5l5 5 10-10.5"/>` +
    `</g>`;
}

export function renderVectorArrowUpRight(x, y, size, color) {
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${color}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M7.5 16.5L16.5 7.5"/>` +
    `<path d="M9.5 7.5h7v7"/>` +
    `</g>`;
}

/**
 * Concave 4-point anime starlight glint sparkle.
 */
export function renderStarGlint(cx, cy, r, color, opacity = 0.85, cls = '') {
  const inner = (r * 0.24).toFixed(2);
  const d =
    `M${cx},${(cy - r).toFixed(1)}` +
    `Q${(cx + Number(inner)).toFixed(1)},${(cy - Number(inner)).toFixed(1)} ${(cx + r).toFixed(1)},${cy}` +
    `Q${(cx + Number(inner)).toFixed(1)},${(cy + Number(inner)).toFixed(1)} ${cx},${(cy + r).toFixed(1)}` +
    `Q${(cx - Number(inner)).toFixed(1)},${(cy + Number(inner)).toFixed(1)} ${(cx - r).toFixed(1)},${cy}` +
    `Q${(cx - Number(inner)).toFixed(1)},${(cy - Number(inner)).toFixed(1)} ${cx},${(cy - r).toFixed(1)}Z`;
  return `<path${cls ? ` class="${cls}"` : ''} d="${d}" fill="${color}" opacity="${opacity}"/>`;
}

/**
 * Translucent CloverWorks-style sakura petal with subtle soft curve notch.
 */
export function renderSakuraPetal(x, y, scale, rotate, fill, opacity = 0.55, cls = '') {
  const d = 'M0,-10 C5.5,-8.5 8,-1.5 4.2,5.5 C2.2,9 0.8,9.8 0,7.2 C-0.8,9.8 -2.2,9 -4.2,5.5 C-8,-1.5 -5.5,-8.5 0,-10 Z';
  return `<g${cls ? ` class="${cls}"` : ''}>` +
    `<g transform="translate(${x},${y}) rotate(${rotate}) scale(${scale})">` +
    `<path d="${d}" fill="${fill}" opacity="${opacity}"/>` +
    `</g>` +
    `</g>`;
}
