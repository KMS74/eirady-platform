import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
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

const baseUrl = process.env.GUIDE_BASE_URL ?? 'http://localhost:3000';
const outputDir = path.resolve(
  process.cwd(),
  'apps',
  'web',
  'public',
  'docs',
);

fs.mkdirSync(outputDir, { recursive: true });

const browserExe = findBrowserExecutable();

const targets = [
  {
    lang: 'ar',
    url: `${baseUrl}/guide?lang=ar`,
    outputFile: path.join(outputDir, 'eirady-user-guide-ar.pdf'),
  },
  {
    lang: 'en',
    url: `${baseUrl}/guide?lang=en`,
    outputFile: path.join(outputDir, 'eirady-user-guide-en.pdf'),
  },
];

for (const target of targets) {
  console.log(`Rendering ${target.lang.toUpperCase()} PDF from ${target.url}...`);
  const result = spawnSync(
    browserExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      '--virtual-time-budget=8000',
      `--print-to-pdf=${target.outputFile}`,
      target.url,
    ],
    {
      stdio: 'inherit',
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `Failed to generate ${target.outputFile} (exit code ${result.status ?? 'unknown'})`,
    );
  }

  const stat = fs.statSync(target.outputFile);
  const header = fs.readFileSync(target.outputFile).subarray(0, 8).toString('utf8');
  if (!header.startsWith('%PDF-') || stat.size < 10_000) {
    throw new Error(
      `Generated file ${target.outputFile} is not a valid PDF (size=${stat.size}, header=${header})`,
    );
  }
  console.log(`Generated ${target.outputFile} (${(stat.size / 1024).toFixed(1)} KB)`);
}
