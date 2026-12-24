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
const BRAND_DIR = path.join(ROOT, 'apps', 'web', 'public', 'brand');

const REFINED_LOGO_SVG = `
<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lg-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#154238"/>
      <stop offset="52%" stop-color="#0F2D27"/>
      <stop offset="100%" stop-color="#091E1A"/>
    </linearGradient>
    <radialGradient id="lg-glow" cx="32" cy="14" r="36" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lg-roof" x1="32" y1="11" x2="32" y2="27" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DCEAE5"/>
    </linearGradient>
    <linearGradient id="lg-b1" x1="19" y1="40.5" x2="19" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
    <linearGradient id="lg-b2" x1="32" y1="35" x2="32" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#0D9F6E"/>
    </linearGradient>
    <linearGradient id="lg-b3" x1="45" y1="29.5" x2="45" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6EE7B7"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#lg-bg)"/>
  <rect width="64" height="64" rx="14" fill="url(#lg-glow)"/>
  <rect x="0.5" y="0.5" width="63" height="63" rx="13.5" stroke="#6EE7B7" stroke-opacity="0.24" stroke-width="1"/>
  <path d="M12 25.5L32 13L52 25.5" stroke="url(#lg-roof)" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="14.5" y="40.5" width="9" height="11.5" rx="2.5" fill="url(#lg-b1)"/>
  <rect x="27.5" y="35" width="9" height="17" rx="2.5" fill="url(#lg-b2)"/>
  <rect x="40.5" y="29.5" width="9" height="22.5" rx="2.5" fill="url(#lg-b3)"/>
</svg>`;

const SHARED_CSS = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    overflow: hidden;
    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #071A16;
    color: #F4F7F6;
    -webkit-font-smoothing: antialiased;
  }
  .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
  .canvas {
    position: relative;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(ellipse 68% 72% at 72% 38%, rgba(16, 185, 129, 0.16), transparent 65%),
      radial-gradient(ellipse 55% 60% at 18% 82%, rgba(52, 211, 153, 0.10), transparent 62%),
      linear-gradient(135deg, #0E2C26 0%, #091E1A 52%, #061512 100%);
    overflow: hidden;
  }
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(167, 243, 208, 0.045) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(167, 243, 208, 0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse 85% 85% at 50% 50%, black 35%, transparent 100%);
  }
  .glass-card {
    background: linear-gradient(160deg, rgba(20, 56, 48, 0.72), rgba(9, 28, 24, 0.88));
    border: 1px solid rgba(110, 231, 183, 0.22);
    box-shadow:
      0 24px 54px -16px rgba(0, 0, 0, 0.65),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(12px);
  }
`;

function wrapHtml({ width, height, body }) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    ${SHARED_CSS}
    html, body { width: ${width}px; height: ${height}px; }
  </style>
</head>
<body>${body}</body>
</html>`;
}

/**
 * 1. User Guide Cover Illustration (1920x1080)
 */
function buildGuideCoverHtml() {
  return wrapHtml({
    width: 1920,
    height: 1080,
    body: `
    <div class="canvas" style="display:flex;align-items:center;justify-content:center;">
      <div class="grid-overlay"></div>

      <!-- Precision architectural rings & crosshairs -->
      <svg viewBox="0 0 1920 1080" style="position:absolute;inset:0;width:100%;height:100%;" fill="none">
        <defs>
          <radialGradient id="gc-center" cx="960" cy="540" r="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#10B981" stop-opacity="0.22"/>
            <stop offset="65%" stop-color="#10B981" stop-opacity="0.04"/>
            <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="960" cy="540" r="460" fill="url(#gc-center)"/>
        <circle cx="960" cy="540" r="395" stroke="#6EE7B7" stroke-opacity="0.22" stroke-width="1.5"/>
        <circle cx="960" cy="540" r="310" stroke="#34D399" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="6 10"/>
        <circle cx="960" cy="540" r="215" stroke="#6EE7B7" stroke-opacity="0.14" stroke-width="1"/>
        <!-- Orbital accent node -->
        <circle cx="1239" cy="261" r="12" fill="#F59E0B"/>
        <circle cx="1239" cy="261" r="24" stroke="#F59E0B" stroke-opacity="0.35" stroke-width="2"/>
        <!-- Subtle architectural guide lines -->
        <line x1="960" y1="60" x2="960" y2="1020" stroke="#A7F3D0" stroke-opacity="0.09" stroke-width="1.5"/>
        <line x1="260" y1="540" x2="1660" y2="540" stroke="#A7F3D0" stroke-opacity="0.09" stroke-width="1.5"/>
        <!-- Connector lines to satellite cards -->
        <path d="M 650 340 L 760 420" stroke="#34D399" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 6"/>
        <path d="M 1270 740 L 1160 660" stroke="#34D399" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 6"/>
        <path d="M 620 740 L 760 640" stroke="#F59E0B" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="5 6"/>
      </svg>

      <!-- Top-Left Card: Rent Collection Rate -->
      <div class="glass-card" style="position:absolute;top:175px;left:180px;width:470px;border-radius:26px;padding:30px 32px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
          <span style="font-size:18px;font-weight:600;color:#A7F3D0;letter-spacing:0.06em;text-transform:uppercase;">Rent Collection</span>
          <span class="mono" style="font-size:16px;font-weight:700;color:#34D399;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.3);padding:5px 14px;border-radius:999px;">96.4% Paid</span>
        </div>
        <div class="mono" style="font-size:40px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">405,000 EGP</div>
        <div style="margin-top:20px;height:12px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;">
          <div style="width:92%;height:100%;border-radius:999px;background:linear-gradient(90deg,#059669,#34D399,#6EE7B7);"></div>
        </div>
      </div>

      <!-- Bottom-Left Card: Isolated Security Deposit Vault -->
      <div class="glass-card" style="position:absolute;bottom:165px;left:210px;width:430px;border-radius:24px;padding:26px 30px;border-color:rgba(245,158,11,0.32);">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
          <div style="width:42px;height:42px;border-radius:12px;background:rgba(245,158,11,0.16);border:1px solid rgba(251,191,36,0.35);display:flex;align-items:center;justify-content:center;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="5" y="11" width="14" height="10" rx="2.5" stroke="#FBBF24" stroke-width="2"/>
              <path d="M8 11V8C8 5.8 9.8 4 12 4C14.2 4 16 5.8 16 8V11" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div>
            <div style="font-size:17px;font-weight:700;color:#FEF3C7;">Isolated Deposit Vault</div>
            <div style="font-size:14px;color:#FCD34D;opacity:0.85;">0% distortion on net profit</div>
          </div>
        </div>
        <div class="mono" style="font-size:30px;font-weight:700;color:#FFFFFF;">72,000 EGP <span style="font-size:15px;color:#FBBF24;font-weight:600;">HELD</span></div>
      </div>

      <!-- Center Hero Emblem -->
      <div style="position:relative;z-index:5;width:300px;height:300px;border-radius:68px;box-shadow:0 36px 90px -18px rgba(0,0,0,0.75), 0 0 80px -10px rgba(16,185,129,0.38);">
        ${REFINED_LOGO_SVG}
      </div>

      <!-- Bottom-Right Card: Monthly Net Cash Flow -->
      <div class="glass-card" style="position:absolute;bottom:175px;right:175px;width:490px;border-radius:26px;padding:30px 32px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <span style="font-size:18px;font-weight:600;color:#A7F3D0;letter-spacing:0.06em;text-transform:uppercase;">Net Cash Flow</span>
          <span class="mono" style="font-size:16px;font-weight:700;color:#6EE7B7;">+24.8% YoY</span>
        </div>
        <div class="mono" style="font-size:38px;font-weight:700;color:#34D399;margin-bottom:18px;">+393,350 EGP</div>
        <svg viewBox="0 0 420 96" style="width:100%;height:96px;" fill="none">
          <defs>
            <linearGradient id="area-cf" x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#34D399" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#34D399" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path d="M 8 78 L 88 64 L 168 68 L 252 40 L 336 28 L 412 12 L 412 94 L 8 94 Z" fill="url(#area-cf)"/>
          <path d="M 8 78 L 88 64 L 168 68 L 252 40 L 336 28 L 412 12" stroke="#34D399" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="412" cy="12" r="6" fill="#6EE7B7" stroke="#091E1A" stroke-width="3"/>
        </svg>
      </div>

      <!-- Top-Right Pill: Portfolio Readiness -->
      <div class="glass-card" style="position:absolute;top:210px;right:210px;border-radius:20px;padding:20px 28px;display:flex;align-items:center;gap:16px;">
        <div style="width:14px;height:14px;border-radius:999px;background:#34D399;box-shadow:0 0 18px #34D399;"></div>
        <div>
          <div style="font-size:18px;font-weight:700;color:#FFFFFF;">FIFO Auto-Allocation</div>
          <div style="font-size:14px;color:#A7F3D0;">Oldest arrears cleared first</div>
        </div>
      </div>
    </div>`,
  });
}

/**
 * 2. Open Graph Social Preview (1200x630)
 */
function buildOgSocialPreviewHtml() {
  return wrapHtml({
    width: 1200,
    height: 630,
    body: `
    <div class="canvas" style="display:flex;align-items:center;justify-content:space-between;padding:56px 64px;gap:48px;">
      <div class="grid-overlay"></div>

      <!-- Left Editorial Brand Column -->
      <div style="position:relative;z-index:2;flex:1;max-width:575px;display:flex;flex-direction:column;justify-content:center;">
        <div style="display:flex;align-items:center;gap:18px;margin-bottom:30px;">
          <div style="width:68px;height:68px;border-radius:16px;box-shadow:0 16px 36px -8px rgba(16,185,129,0.4);">
            ${REFINED_LOGO_SVG}
          </div>
          <div>
            <div style="font-size:44px;font-weight:800;letter-spacing:-0.03em;line-height:1;color:#FFFFFF;">Eirady</div>
            <div style="font-size:13px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#6EE7B7;margin-top:6px;">Financial Property OS</div>
          </div>
        </div>

        <h1 style="font-size:52px;font-weight:800;line-height:1.08;letter-spacing:-0.03em;color:#FFFFFF;margin-bottom:20px;">
          Rental Portfolios<br/>Built on <span style="color:#34D399;">Financial<br/>Precision</span>
        </h1>

        <p style="font-size:19px;line-height:1.5;color:#CBE0D9;margin-bottom:28px;max-width:500px;">
          Track expected rent, FIFO cash collections, isolated deposits, and real net profit in EGP.
        </p>

        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <span style="font-size:15px;font-weight:600;color:#A7F3D0;background:rgba(16,185,129,0.14);border:1px solid rgba(110,231,183,0.3);padding:8px 18px;border-radius:999px;">Rent Schedules</span>
          <span style="font-size:15px;font-weight:600;color:#A7F3D0;background:rgba(16,185,129,0.14);border:1px solid rgba(110,231,183,0.3);padding:8px 18px;border-radius:999px;">Net Cash Flow</span>
          <span style="font-size:15px;font-weight:600;color:#A7F3D0;background:rgba(16,185,129,0.14);border:1px solid rgba(110,231,183,0.3);padding:8px 18px;border-radius:999px;">EGP &bull; Arabic RTL</span>
        </div>
      </div>

      <!-- Right Studio Financial Bento Showcase -->
      <div style="position:relative;z-index:2;width:470px;display:flex;flex-direction:column;gap:18px;">
        <!-- Main Net Profit Card -->
        <div class="glass-card" style="border-radius:22px;padding:24px 26px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <span style="font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#A7F3D0;">Portfolio Net Profit</span>
            <span class="mono" style="font-size:13px;font-weight:700;color:#34D399;background:rgba(16,185,129,0.16);padding:4px 10px;border-radius:999px;">+90.2% Margin</span>
          </div>
          <div class="mono" style="font-size:36px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">393,350 EGP</div>
          <!-- Mini ascending chart -->
          <div style="display:flex;align-items:flex-end;gap:10px;height:86px;margin-top:18px;padding-top:8px;border-top:1px solid rgba(110,231,183,0.12);">
            <div style="flex:1;height:42%;border-radius:6px 6px 2px 2px;background:rgba(16,185,129,0.42);"></div>
            <div style="flex:1;height:56%;border-radius:6px 6px 2px 2px;background:rgba(16,185,129,0.58);"></div>
            <div style="flex:1;height:50%;border-radius:6px 6px 2px 2px;background:rgba(16,185,129,0.52);"></div>
            <div style="flex:1;height:72%;border-radius:6px 6px 2px 2px;background:rgba(52,211,153,0.78);"></div>
            <div style="flex:1;height:84%;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,#6EE7B7,#10B981);"></div>
            <div style="flex:1;height:100%;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,#A7F3D0,#10B981);box-shadow:0 0 22px rgba(52,211,153,0.35);"></div>
          </div>
        </div>

        <!-- Bottom 2-Column Split -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">
          <div class="glass-card" style="border-radius:20px;padding:20px;">
            <div style="font-size:12px;font-weight:600;color:#A7F3D0;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">Rent Collected</div>
            <div class="mono" style="font-size:22px;font-weight:700;color:#FFFFFF;">405,000</div>
            <div style="margin-top:10px;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#34D399;">
              <span style="width:8px;height:8px;border-radius:999px;background:#34D399;"></span> 12 Active Units
            </div>
          </div>
          <div class="glass-card" style="border-radius:20px;padding:20px;border-color:rgba(245,158,11,0.32);">
            <div style="font-size:12px;font-weight:600;color:#FDE68A;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">Deposit Vault</div>
            <div class="mono" style="font-size:22px;font-weight:700;color:#FFFFFF;">72,000</div>
            <div style="margin-top:10px;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#FBBF24;">
              <span style="width:8px;height:8px;border-radius:999px;background:#FBBF24;"></span> Fully Isolated
            </div>
          </div>
        </div>
      </div>
    </div>`,
  });
}

/**
 * 3. Hero Portfolio Blueprint (1920x1080)
 */
function buildHeroBlueprintHtml() {
  return wrapHtml({
    width: 1920,
    height: 1080,
    body: `
    <div class="canvas" style="display:flex;align-items:center;justify-content:center;padding:80px;">
      <div class="grid-overlay"></div>

      <svg viewBox="0 0 1920 1080" style="position:absolute;inset:0;width:100%;height:100%;" fill="none">
        <!-- Connecting circuit flow lines aligned to card centers -->
        <path d="M 670 540 C 730 540, 730 395, 790 395" stroke="#34D399" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="7 7"/>
        <path d="M 670 540 L 790 540" stroke="#10B981" stroke-opacity="0.65" stroke-width="3"/>
        <path d="M 670 540 C 730 540, 730 685, 790 685" stroke="#F59E0B" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="7 7"/>
        <path d="M 1150 395 C 1210 395, 1210 540, 1270 540" stroke="#34D399" stroke-opacity="0.5" stroke-width="3"/>
        <path d="M 1150 540 L 1270 540" stroke="#34D399" stroke-opacity="0.65" stroke-width="3"/>
        <path d="M 1150 685 C 1210 685, 1210 540, 1270 540" stroke="#34D399" stroke-opacity="0.5" stroke-width="3"/>
      </svg>

      <!-- Left Architectural Property Stack -->
      <div class="glass-card" style="position:relative;z-index:2;width:460px;border-radius:30px;padding:38px;">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:28px;">
          <div style="width:50px;height:50px;border-radius:12px;">${REFINED_LOGO_SVG}</div>
          <div>
            <div style="font-size:22px;font-weight:700;color:#FFFFFF;">Al-Maadi Residence</div>
            <div style="font-size:15px;color:#A7F3D0;">12 Units &bull; 3 Floors</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
          ${Array.from({ length: 9 })
            .map((_, idx) => {
              const status = idx === 7 ? 'amber' : idx === 8 ? 'vacant' : 'paid';
              const bg =
                status === 'paid'
                  ? 'linear-gradient(160deg,rgba(16,185,129,0.34),rgba(5,150,105,0.18))'
                  : status === 'amber'
                    ? 'linear-gradient(160deg,rgba(245,158,11,0.32),rgba(217,119,6,0.16))'
                    : 'rgba(255,255,255,0.03)';
              const border =
                status === 'paid'
                  ? 'rgba(52,211,153,0.45)'
                  : status === 'amber'
                    ? 'rgba(251,191,36,0.5)'
                    : 'rgba(148,163,184,0.28)';
              return `<div style="height:76px;border-radius:14px;background:${bg};border:1.5px solid ${border};padding:12px;display:flex;flex-direction:column;justify-content:space-between;">
                <span class="mono" style="font-size:13px;font-weight:700;color:#E2F2EC;">U-10${idx + 1}</span>
                <span style="font-size:12px;font-weight:600;color:${status === 'paid' ? '#6EE7B7' : status === 'amber' ? '#FCD34D' : '#94A3B8'};">${status === 'paid' ? 'Paid' : status === 'amber' ? 'Partial' : 'Vacant'}</span>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <!-- Center 3 Ledger Engine Modules -->
      <div style="position:relative;z-index:2;width:360px;margin:0 120px;display:flex;flex-direction:column;gap:40px;">
        <div class="glass-card" style="border-radius:22px;padding:24px 28px;">
          <div style="font-size:14px;font-weight:600;color:#6EE7B7;text-transform:uppercase;letter-spacing:0.08em;">01 &bull; Schedules</div>
          <div style="font-size:22px;font-weight:700;color:#FFFFFF;margin-top:6px;">Auto Monthly Rent</div>
        </div>
        <div class="glass-card" style="border-radius:22px;padding:24px 28px;border-color:rgba(52,211,153,0.48);">
          <div style="font-size:14px;font-weight:600;color:#34D399;text-transform:uppercase;letter-spacing:0.08em;">02 &bull; Allocation</div>
          <div style="font-size:22px;font-weight:700;color:#FFFFFF;margin-top:6px;">FIFO Payment Engine</div>
        </div>
        <div class="glass-card" style="border-radius:22px;padding:24px 28px;border-color:rgba(245,158,11,0.38);">
          <div style="font-size:14px;font-weight:600;color:#FBBF24;text-transform:uppercase;letter-spacing:0.08em;">03 &bull; Liability</div>
          <div style="font-size:22px;font-weight:700;color:#FFFFFF;margin-top:6px;">Isolated Deposit Vault</div>
        </div>
      </div>

      <!-- Right Net Yield Bars -->
      <div class="glass-card" style="position:relative;z-index:2;width:440px;border-radius:30px;padding:38px;">
        <div style="font-size:15px;font-weight:600;color:#A7F3D0;text-transform:uppercase;letter-spacing:0.08em;">Real Net Yield</div>
        <div class="mono" style="font-size:44px;font-weight:700;color:#34D399;margin:10px 0 28px;">+393,350 EGP</div>
        <div style="display:flex;align-items:flex-end;gap:18px;height:210px;">
          <div style="flex:1;height:40%;border-radius:12px 12px 4px 4px;background:linear-gradient(180deg,#10B981,#059669);opacity:0.75;"></div>
          <div style="flex:1;height:58%;border-radius:12px 12px 4px 4px;background:linear-gradient(180deg,#10B981,#059669);opacity:0.88;"></div>
          <div style="flex:1;height:76%;border-radius:12px 12px 4px 4px;background:linear-gradient(180deg,#34D399,#0D9F6E);"></div>
          <div style="flex:1;height:100%;border-radius:12px 12px 4px 4px;background:linear-gradient(180deg,#6EE7B7,#10B981);box-shadow:0 0 36px rgba(52,211,153,0.35);"></div>
        </div>
      </div>
    </div>`,
  });
}

/**
 * 4. Auth Workflow Diagram (1920x1080)
 */
function buildAuthWorkflowHtml() {
  return wrapHtml({
    width: 1920,
    height: 1080,
    body: `
    <div class="canvas" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px;gap:56px;">
      <div class="grid-overlay"></div>

      <div style="position:relative;z-index:2;display:flex;align-items:center;gap:22px;">
        <div style="width:76px;height:76px;border-radius:18px;box-shadow:0 16px 40px -8px rgba(16,185,129,0.4);">${REFINED_LOGO_SVG}</div>
        <div>
          <div style="font-size:44px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">Eirady Financial Workflow</div>
          <div style="font-size:19px;color:#A7F3D0;">From signed lease to verified cash flow in three automated steps</div>
        </div>
      </div>

      <div style="position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:36px;width:100%;max-width:1620px;">
        <div class="glass-card" style="border-radius:28px;padding:38px;">
          <div class="mono" style="font-size:16px;font-weight:700;color:#6EE7B7;margin-bottom:14px;">STEP 01</div>
          <div style="font-size:28px;font-weight:700;color:#FFFFFF;margin-bottom:12px;">Properties &amp; Leases</div>
          <div style="font-size:18px;line-height:1.55;color:#CBE0D9;margin-bottom:28px;">Register buildings, units, and lease terms once to auto-generate monthly schedules.</div>
          <div style="height:10px;border-radius:999px;background:rgba(16,185,129,0.2);overflow:hidden;">
            <div style="width:100%;height:100%;background:linear-gradient(90deg,#059669,#34D399);"></div>
          </div>
        </div>

        <div class="glass-card" style="border-radius:28px;padding:38px;border-color:rgba(52,211,153,0.45);">
          <div class="mono" style="font-size:16px;font-weight:700;color:#6EE7B7;margin-bottom:14px;">STEP 02</div>
          <div style="font-size:28px;font-weight:700;color:#FFFFFF;margin-bottom:12px;">FIFO Rent &amp; Vault</div>
          <div style="font-size:18px;line-height:1.55;color:#CBE0D9;margin-bottom:28px;">Clear oldest arrears first while keeping security deposits strictly isolated from profit.</div>
          <div style="height:10px;border-radius:999px;background:rgba(16,185,129,0.2);overflow:hidden;">
            <div style="width:100%;height:100%;background:linear-gradient(90deg,#10B981,#6EE7B7);"></div>
          </div>
        </div>

        <div class="glass-card" style="border-radius:28px;padding:38px;">
          <div class="mono" style="font-size:16px;font-weight:700;color:#6EE7B7;margin-bottom:14px;">STEP 03</div>
          <div style="font-size:28px;font-weight:700;color:#FFFFFF;margin-bottom:12px;">Receipts &amp; Net Profit</div>
          <div style="font-size:18px;line-height:1.55;color:#CBE0D9;margin-bottom:28px;">Share instant WhatsApp receipts, track expenses, and export 6 live Excel reports.</div>
          <div style="height:10px;border-radius:999px;background:rgba(16,185,129,0.2);overflow:hidden;">
            <div style="width:100%;height:100%;background:linear-gradient(90deg,#34D399,#A7F3D0);"></div>
          </div>
        </div>
      </div>
    </div>`,
  });
}

function renderHtmlToPng({ browserExe, html, width, height, outputPath }) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eirady-illus-'));
  const htmlPath = path.join(tmpDir, 'scene.html');
  fs.writeFileSync(htmlPath, html, 'utf8');

  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${width},${height}`,
    '--virtual-time-budget=4000',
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

function main() {
  const browserExe = findBrowserExecutable();
  console.log(`Using browser: ${browserExe}`);

  const jobs = [
    {
      name: 'guide-cover-illustration.png',
      width: 1920,
      height: 1080,
      html: buildGuideCoverHtml(),
      out: path.join(BRAND_DIR, 'guide-cover-illustration.png'),
    },
    {
      name: 'og-social-preview.png',
      width: 1200,
      height: 630,
      html: buildOgSocialPreviewHtml(),
      out: path.join(BRAND_DIR, 'og-social-preview.png'),
    },
    {
      name: 'hero-portfolio-blueprint.png',
      width: 1920,
      height: 1080,
      html: buildHeroBlueprintHtml(),
      out: path.join(BRAND_DIR, 'hero-portfolio-blueprint.png'),
    },
    {
      name: 'auth-workflow-diagram.png',
      width: 1920,
      height: 1080,
      html: buildAuthWorkflowHtml(),
      out: path.join(BRAND_DIR, 'auth-workflow-diagram.png'),
    },
  ];

  for (const job of jobs) {
    renderHtmlToPng({
      browserExe,
      html: job.html,
      width: job.width,
      height: job.height,
      outputPath: job.out,
    });
    const stat = fs.statSync(job.out);
    console.log(
      `Rendered: ${path.relative(ROOT, job.out)} (${job.width}x${job.height}, ${(stat.size / 1024).toFixed(1)} KB)`,
    );
  }
}

main();
