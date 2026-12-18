import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcePath =
  process.argv[2] ||
  '/Users/manmeet/Workdir/Prominence-systems/assets/logos/thumbnail.jpeg';
const outDir = path.resolve(__dirname, '..', 'public');
const imagesDir = path.join(outDir, 'images');

await fs.mkdir(imagesDir, { recursive: true });

// Get metadata so we crop tightly around the centered shield emblem
const meta = await sharp(sourcePath).metadata();
const size = Math.min(meta.width ?? 1024, meta.height ?? 1024);
const trimMargin = Math.round(size * 0.08);
const cropSize = size - trimMargin * 2;
const left = Math.round(((meta.width ?? size) - cropSize) / 2);
const top = Math.round(((meta.height ?? size) - cropSize) / 2);

const emblemBuffer = await sharp(sourcePath)
  .extract({ left, top, width: cropSize, height: cropSize })
  .toBuffer();

// 1. Header / About brand mark (WebP + PNG fallback)
await sharp(emblemBuffer)
  .resize(192, 192, { fit: 'cover' })
  .webp({ quality: 88 })
  .toFile(path.join(imagesDir, 'logo-mark.webp'));

await sharp(emblemBuffer)
  .resize(192, 192, { fit: 'cover' })
  .png({ compressionLevel: 9 })
  .toFile(path.join(imagesDir, 'logo-mark.png'));

// 2. Favicons & Apple Touch Icon
await sharp(emblemBuffer)
  .resize(32, 32, { fit: 'cover' })
  .png({ compressionLevel: 9 })
  .toFile(path.join(outDir, 'favicon-32x32.png'));

await sharp(emblemBuffer)
  .resize(180, 180, { fit: 'cover' })
  .png({ compressionLevel: 9 })
  .toFile(path.join(outDir, 'apple-touch-icon.png'));

// Minimal single-image PNG-in-ICO container (widely supported in modern & legacy browsers)
const ico32 = await sharp(emblemBuffer)
  .resize(32, 32, { fit: 'cover' })
  .png({ compressionLevel: 9 })
  .toBuffer();
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0); // Reserved
icoHeader.writeUInt16LE(1, 2); // Icon type
icoHeader.writeUInt16LE(1, 4); // Image count
icoHeader.writeUInt8(32, 6); // Width
icoHeader.writeUInt8(32, 7); // Height
icoHeader.writeUInt8(0, 8); // Palette
icoHeader.writeUInt8(0, 9); // Reserved
icoHeader.writeUInt16LE(1, 10); // Color planes
icoHeader.writeUInt16LE(32, 12); // Bits per pixel
icoHeader.writeUInt32LE(ico32.length, 14); // Data length
icoHeader.writeUInt32LE(22, 18); // Offset
await fs.writeFile(path.join(outDir, 'favicon.ico'), Buffer.concat([icoHeader, ico32]));

// 3. 1200x630 OpenGraph card
const ogEmblem = await sharp(emblemBuffer)
  .resize(360, 360, { fit: 'cover' })
  .png()
  .toBuffer();

// Rounded mask for smooth blend into obsidian slate canvas
const maskSvg = Buffer.from(
  `<svg width="360" height="360" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="fade" cx="50%" cy="50%" r="54%">
        <stop offset="82%" stop-color="#fff" stop-opacity="1"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="360" height="360" fill="url(#fade)"/>
  </svg>`
);

const maskedEmblem = await sharp(ogEmblem)
  .composite([{ input: maskSvg, blend: 'dest-in' }])
  .png()
  .toBuffer();

const ogOverlaySvg = Buffer.from(
  `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="glow" cx="80%" cy="50%" r="48%">
        <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.20"/>
        <stop offset="100%" stop-color="#0b1116" stop-opacity="0"/>
      </radialGradient>
      <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#1e2d3b" stroke-width="1" opacity="0.45"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="#0b1116"/>
    <rect width="1200" height="630" fill="url(#grid)"/>
    <rect width="1200" height="630" fill="url(#glow)"/>
    <rect x="0" y="0" width="1200" height="4" fill="#38bdf8"/>
    <rect x="56" y="64" width="1088" height="502" rx="16" fill="none" stroke="#223240" stroke-width="1.5"/>
    <text x="96" y="156" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" letter-spacing="3.5" fill="#38bdf8" font-weight="600">PROMINENCE SYSTEMS</text>
    <text x="96" y="248" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="50" fill="#e6edf3" font-weight="700">Hardware-Enforced</text>
    <text x="96" y="310" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="50" fill="#e6edf3" font-weight="700">Containment &amp; Telemetry</text>
    <text x="96" y="372" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="50" fill="#38bdf8" font-weight="700">for Autonomous AI</text>
    <text x="96" y="446" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="22" fill="#9fb0be">Execution isolation &#183; Outer-proxy credential brokering &#183; Behavioral evals</text>
    <line x1="96" y1="494" x2="720" y2="494" stroke="#223240" stroke-width="1"/>
    <text x="96" y="530" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="17" fill="#7c93a6">prominence-systems.com   &#183;   Bothell, WA</text>
  </svg>`
);

await sharp(ogOverlaySvg)
  .composite([{ input: maskedEmblem, left: 770, top: 135 }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(imagesDir, 'og-default.png'));

console.log('Generated brand assets in public/ and public/images/');
