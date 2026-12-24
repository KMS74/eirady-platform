import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

function findBrowserExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'No Chromium-based browser found. Set CHROME_PATH to chrome.exe or msedge.exe.',
  );
}

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, 'apps', 'web', 'src', 'app');
const BRAND_DIR = path.join(ROOT, 'apps', 'web', 'public', 'brand');
const LOGO_DIR = path.join(BRAND_DIR, 'logo');

fs.mkdirSync(LOGO_DIR, { recursive: true });

/**
 * Shared geometric master definitions for the Eirady emblem (64x64 viewBox).
 * Deep Nile Spruce (#0F2D27), Warm Alabaster roofline, and 3 ascending
 * luminous emerald financial ledger bars.
 */
function buildMarkSvg({
  background = 'rounded', // 'square' | 'rounded' | 'none'
  theme = 'dark', // 'dark' | 'light' (used when background === 'none')
  idPrefix = 'eirady',
} = {}) {
  const isBadge = background === 'square' || background === 'rounded';
  const rx = background === 'rounded' ? 14 : 0;

  const roofStops =
    isBadge || theme === 'dark'
      ? `<stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DCEAE5"/>`
      : `<stop offset="0%" stop-color="#154238"/>
      <stop offset="100%" stop-color="#0B221D"/>`;

  const bar1Stops =
    isBadge || theme === 'dark'
      ? `<stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#059669"/>`
      : `<stop offset="0%" stop-color="#0F9F72"/>
      <stop offset="100%" stop-color="#047857"/>`;

  const bar2Stops =
    isBadge || theme === 'dark'
      ? `<stop offset="0%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#0D9F6E"/>`
      : `<stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#059669"/>`;

  const bar3Stops =
    isBadge || theme === 'dark'
      ? `<stop offset="0%" stop-color="#6EE7B7"/>
      <stop offset="100%" stop-color="#10B981"/>`
      : `<stop offset="0%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#0D9F6E"/>`;

  const bgDefs = isBadge
    ? `
    <linearGradient id="${idPrefix}-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#154238"/>
      <stop offset="52%" stop-color="#0F2D27"/>
      <stop offset="100%" stop-color="#091E1A"/>
    </linearGradient>
    <radialGradient id="${idPrefix}-glow" cx="32" cy="14" r="36" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>`
    : '';

  const bgLayers = isBadge
    ? `
  <rect width="64" height="64"${rx ? ` rx="${rx}"` : ''} fill="url(#${idPrefix}-bg)"/>
  <rect width="64" height="64"${rx ? ` rx="${rx}"` : ''} fill="url(#${idPrefix}-glow)"/>${
    background === 'rounded'
      ? `
  <rect x="0.5" y="0.5" width="63" height="63" rx="13.5" stroke="#6EE7B7" stroke-opacity="0.16" stroke-width="1"/>`
      : ''
  }`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>${bgDefs}
    <linearGradient id="${idPrefix}-roof" x1="32" y1="11" x2="32" y2="27" gradientUnits="userSpaceOnUse">
      ${roofStops}
    </linearGradient>
    <linearGradient id="${idPrefix}-bar1" x1="19" y1="40.5" x2="19" y2="52" gradientUnits="userSpaceOnUse">
      ${bar1Stops}
    </linearGradient>
    <linearGradient id="${idPrefix}-bar2" x1="32" y1="35" x2="32" y2="52" gradientUnits="userSpaceOnUse">
      ${bar2Stops}
    </linearGradient>
    <linearGradient id="${idPrefix}-bar3" x1="45" y1="29.5" x2="45" y2="52" gradientUnits="userSpaceOnUse">
      ${bar3Stops}
    </linearGradient>
  </defs>${bgLayers}
  <path d="M12 25.5L32 13L52 25.5" stroke="url(#${idPrefix}-roof)" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="14.5" y="40.5" width="9" height="11.5" rx="2.5" fill="url(#${idPrefix}-bar1)"/>
  <rect x="27.5" y="35" width="9" height="17" rx="2.5" fill="url(#${idPrefix}-bar2)"/>
  <rect x="40.5" y="29.5" width="9" height="22.5" rx="2.5" fill="url(#${idPrefix}-bar3)"/>
</svg>
`;
}

/**
 * Horizontal lockup SVG (520x160 viewBox) for English (LTR) and Arabic (RTL).
 */
function buildLockupSvg({ locale = 'en', surface = 'light' }) {
  const isAr = locale === 'ar';
  const textColor = surface === 'dark' ? '#F4F7F6' : '#0F2D27';
  const subColor = surface === 'dark' ? '#6EE7B7' : '#059669';
  const idPrefix = `eirady-${locale}-${surface}`;

  // Embed the rounded emblem scaled to 116x116 inside the 520x160 canvas
  const iconInner = buildMarkSvg({
    background: 'rounded',
    idPrefix,
  })
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');

  const iconX = isAr ? 376 : 28;
  const iconY = 22;
  const scale = 116 / 64;

  if (isAr) {
    // In SVG with direction="rtl", text-anchor="start" anchors the RIGHT edge at x
    // and flows text cleanly to the LEFT away from the icon.
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 160" fill="none">
  <g transform="translate(${iconX}, ${iconY}) scale(${scale.toFixed(6)})">
    ${iconInner.trim()}
  </g>
  <text x="348" y="80" text-anchor="start" direction="rtl" fill="${textColor}" font-family="'Noto Sans Arabic', 'Tahoma', 'Arial', sans-serif" font-size="62" font-weight="800">إيرادي</text>
  <text x="346" y="133" text-anchor="start" direction="rtl" fill="${subColor}" font-family="'Noto Sans Arabic', 'Tahoma', 'Arial', sans-serif" font-size="21" font-weight="600">إدارة عقاراتك برؤية مالية</text>
</svg>
`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 160" fill="none">
  <g transform="translate(${iconX}, ${iconY}) scale(${scale.toFixed(6)})">
    ${iconInner.trim()}
  </g>
  <text x="172" y="92" fill="${textColor}" font-family="'Outfit', 'Segoe UI', system-ui, sans-serif" font-size="70" font-weight="700" letter-spacing="-2.2">Eirady</text>
  <text x="175" y="125" fill="${subColor}" font-family="'Outfit', 'Segoe UI', system-ui, sans-serif" font-size="18.5" font-weight="600" letter-spacing="1.6">FINANCIAL PROPERTY OS</text>
</svg>
`;
}

/**
 * Render an SVG string to a crisp PNG using headless Chrome/Edge.
 * Supports true alpha transparency via --default-background-color=00000000.
 */
function renderSvgToPng({
  browserExe,
  svgContent,
  width,
  height,
  outputPath,
  loadFonts = false,
  transparent = true,
}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eirady-brand-'));
  const htmlPath = path.join(tmpDir, 'render.html');

  const fontLinks = loadFonts
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@600;800&family=Outfit:wght@600;700&display=swap" rel="stylesheet">`
    : '';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  ${fontLinks}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: ${transparent ? 'transparent' : '#0F2D27'};
    }
    svg {
      display: block;
      width: ${width}px;
      height: ${height}px;
    }
  </style>
</head>
<body>${svgContent}</body>
</html>`;

  fs.writeFileSync(htmlPath, html, 'utf8');

  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${width},${height}`,
    ...(transparent ? ['--default-background-color=00000000'] : []),
    ...(loadFonts ? ['--virtual-time-budget=4000'] : []),
    `--screenshot=${outputPath}`,
    `file:///${htmlPath.replace(/\\/g, '/')}`,
  ];

  const result = spawnSync(browserExe, args, { stdio: 'pipe' });
  fs.rmSync(tmpDir, { recursive: true, force: true });

  if (result.status !== 0 || !fs.existsSync(outputPath)) {
    const stderr = result.stderr?.toString() ?? '';
    throw new Error(
      `Failed to render ${path.basename(outputPath)} (exit ${result.status}): ${stderr}`,
    );
  }
}

/**
 * Pack an array of PNG buffers into a standard multi-size Windows .ico file.
 * Modern ICO files embed PNG frames directly (supported by all browsers & OSes).
 */
function buildIcoFromPngs(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;

  for (const { size, data } of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(size >= 256 ? 0 : size, 0);
    dir.writeUInt8(size >= 256 ? 0 : size, 1);
    dir.writeUInt8(0, 2); // Color palette
    dir.writeUInt8(0, 3); // Reserved
    dir.writeUInt16LE(1, 4); // Color planes
    dir.writeUInt16LE(32, 6); // Bits per pixel
    dir.writeUInt32LE(data.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirEntries.push(dir);
    offset += data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.data)]);
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error(`Invalid PNG file: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

function main() {
  const browserExe = findBrowserExecutable();
  console.log(`Using browser: ${browserExe}`);

  // 1. Write master SVG files
  const svgs = {
    square: buildMarkSvg({ background: 'square', idPrefix: 'eirady-sq' }),
    rounded: buildMarkSvg({ background: 'rounded', idPrefix: 'eirady-rd' }),
    markOnDark: buildMarkSvg({
      background: 'none',
      theme: 'dark',
      idPrefix: 'eirady-md',
    }),
    markOnLight: buildMarkSvg({
      background: 'none',
      theme: 'light',
      idPrefix: 'eirady-ml',
    }),
    lockupEnDark: buildLockupSvg({ locale: 'en', surface: 'dark' }),
    lockupEnLight: buildLockupSvg({ locale: 'en', surface: 'light' }),
    lockupArDark: buildLockupSvg({ locale: 'ar', surface: 'dark' }),
    lockupArLight: buildLockupSvg({ locale: 'ar', surface: 'light' }),
  };

  const svgFiles = [
    [path.join(LOGO_DIR, 'eirady-logo-square.svg'), svgs.square],
    [path.join(LOGO_DIR, 'eirady-logo-rounded.svg'), svgs.rounded],
    [path.join(LOGO_DIR, 'eirady-mark-on-dark.svg'), svgs.markOnDark],
    [path.join(LOGO_DIR, 'eirady-mark-on-light.svg'), svgs.markOnLight],
    [path.join(LOGO_DIR, 'eirady-lockup-en-dark.svg'), svgs.lockupEnDark],
    [path.join(LOGO_DIR, 'eirady-lockup-en-light.svg'), svgs.lockupEnLight],
    [path.join(LOGO_DIR, 'eirady-lockup-ar-dark.svg'), svgs.lockupArDark],
    [path.join(LOGO_DIR, 'eirady-lockup-ar-light.svg'), svgs.lockupArLight],
    // Next.js App Router SVG icon
    [path.join(APP_DIR, 'icon.svg'), svgs.rounded],
  ];

  for (const [filePath, content] of svgFiles) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Wrote SVG: ${path.relative(ROOT, filePath)}`);
  }

  // 2. Render all PNG assets
  const pngJobs = [
    // Social media & marketing kit
    {
      svg: svgs.square,
      width: 2048,
      height: 2048,
      transparent: false,
      out: path.join(LOGO_DIR, 'eirady-logo-square-2048.png'),
    },
    {
      svg: svgs.rounded,
      width: 1024,
      height: 1024,
      transparent: true,
      out: path.join(LOGO_DIR, 'eirady-logo-rounded-1024.png'),
    },
    {
      svg: svgs.markOnDark,
      width: 1024,
      height: 1024,
      transparent: true,
      out: path.join(LOGO_DIR, 'eirady-mark-on-dark-1024.png'),
    },
    {
      svg: svgs.markOnLight,
      width: 1024,
      height: 1024,
      transparent: true,
      out: path.join(LOGO_DIR, 'eirady-mark-on-light-1024.png'),
    },
    {
      svg: svgs.lockupEnDark,
      width: 2080,
      height: 640,
      transparent: true,
      loadFonts: true,
      out: path.join(LOGO_DIR, 'eirady-lockup-en-dark-2080.png'),
    },
    {
      svg: svgs.lockupEnLight,
      width: 2080,
      height: 640,
      transparent: true,
      loadFonts: true,
      out: path.join(LOGO_DIR, 'eirady-lockup-en-light-2080.png'),
    },
    {
      svg: svgs.lockupArDark,
      width: 2080,
      height: 640,
      transparent: true,
      loadFonts: true,
      out: path.join(LOGO_DIR, 'eirady-lockup-ar-dark-2080.png'),
    },
    {
      svg: svgs.lockupArLight,
      width: 2080,
      height: 640,
      transparent: true,
      loadFonts: true,
      out: path.join(LOGO_DIR, 'eirady-lockup-ar-light-2080.png'),
    },
    // PWA & SEO icons
    {
      svg: svgs.square,
      width: 192,
      height: 192,
      transparent: false,
      out: path.join(BRAND_DIR, 'eirady-icon-192.png'),
    },
    {
      svg: svgs.square,
      width: 512,
      height: 512,
      transparent: false,
      out: path.join(BRAND_DIR, 'eirady-icon-512.png'),
    },
    // Next.js App Router raster icons
    {
      svg: svgs.rounded,
      width: 512,
      height: 512,
      transparent: true,
      out: path.join(APP_DIR, 'icon.png'),
    },
    {
      svg: svgs.square,
      width: 180,
      height: 180,
      transparent: false,
      out: path.join(APP_DIR, 'apple-icon.png'),
    },
  ];

  for (const job of pngJobs) {
    renderSvgToPng({
      browserExe,
      svgContent: job.svg,
      width: job.width,
      height: job.height,
      outputPath: job.out,
      loadFonts: Boolean(job.loadFonts),
      transparent: job.transparent,
    });
    const meta = readPngDimensions(job.out);
    console.log(
      `Rendered PNG: ${path.relative(ROOT, job.out)} (${meta.width}x${meta.height}, ${(meta.bytes / 1024).toFixed(1)} KB)`,
    );
  }

  // 3. Render multi-size favicon.ico (16, 32, 48)
  const icoTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eirady-ico-'));
  const icoEntries = [];
  for (const size of [16, 32, 48]) {
    const tmpPng = path.join(icoTmpDir, `favicon-${size}.png`);
    renderSvgToPng({
      browserExe,
      svgContent: svgs.rounded,
      width: size,
      height: size,
      outputPath: tmpPng,
      transparent: true,
    });
    icoEntries.push({ size, data: fs.readFileSync(tmpPng) });
  }
  const icoBuffer = buildIcoFromPngs(icoEntries);
  const faviconPath = path.join(APP_DIR, 'favicon.ico');
  fs.writeFileSync(faviconPath, icoBuffer);
  fs.rmSync(icoTmpDir, { recursive: true, force: true });
  console.log(
    `Generated ICO: ${path.relative(ROOT, faviconPath)} (${(icoBuffer.length / 1024).toFixed(1)} KB, 16/32/48px)`,
  );

  // 4. Write Brand Asset Kit README
  const readme = `# Eirady Brand Logo Assets

High-resolution vector (\`.svg\`) and raster (\`.png\`) logo assets for **Eirady (إيرادي)**, ready for social media, marketing creatives, pitch decks, and product use.

## Quick Guide

| File | Dimensions | Background | Best For |
| --- | --- | --- | --- |
| \`eirady-logo-square-2048.png\` | 2048 × 2048 | Deep Nile Spruce | Social media profile avatars (LinkedIn, X, Instagram, Facebook, WhatsApp Business) |
| \`eirady-logo-rounded-1024.png\` | 1024 × 1024 | Transparent corners | App icon mockups, landing pages, pitch decks |
| \`eirady-mark-on-dark-1024.png\` | 1024 × 1024 | Transparent | Watermark / overlay on dark social posts & videos |
| \`eirady-mark-on-light-1024.png\` | 1024 × 1024 | Transparent | Watermark / overlay on light social posts & documents |
| \`eirady-lockup-en-dark-2080.png\` | 2080 × 640 | Transparent | English horizontal logo on dark backgrounds |
| \`eirady-lockup-en-light-2080.png\` | 2080 × 640 | Transparent | English horizontal logo on light backgrounds |
| \`eirady-lockup-ar-dark-2080.png\` | 2080 × 640 | Transparent | Arabic (\`إيرادي\`) horizontal logo on dark backgrounds |
| \`eirady-lockup-ar-light-2080.png\` | 2080 × 640 | Transparent | Arabic (\`إيرادي\`) horizontal logo on light backgrounds |

Matching scalable \`.svg\` masters are included alongside every PNG for print, Figma, Illustrator, and Canva.

## Brand Palette

- **Deep Nile Spruce:** \`#0F2D27\` (gradient \`#154238\` → \`#091E1A\`)
- **Luminous Emerald:** \`#10B981\` / \`#34D399\` / \`#6EE7B7\`
- **Warm Alabaster:** \`#F4F7F6\` / \`#FFFFFF\`

## Regenerating Assets

\`\`\`bash
node scripts/generate-brand-assets.mjs
\`\`\`
`;
  fs.writeFileSync(path.join(LOGO_DIR, 'README.md'), readme, 'utf8');
  console.log(`Wrote README: ${path.relative(ROOT, path.join(LOGO_DIR, 'README.md'))}`);
}

main();
