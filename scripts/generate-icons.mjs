import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });

// Write crisp SVG favicon
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#0ea5e9"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <path d="M96 420 L205 260 L307 260 L416 420 Z" fill="#0f172a" opacity="0.35"/>
  <line x1="256" y1="275" x2="256" y2="310" stroke="#facc15" stroke-width="12" stroke-linecap="round"/>
  <line x1="256" y1="345" x2="256" y2="395" stroke="#facc15" stroke-width="14" stroke-linecap="round"/>
  <circle cx="256" cy="175" r="88" fill="#ffffff" opacity="0.16"/>
  <text x="256" y="218" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="144" fill="#ffffff">?</text>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svg, 'utf8');

// Pure JS PNG generator using Node's built-in zlib
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function generateQuizIconPng(size) {
  // RGBA raw scanlines (filter byte 0 per scanline)
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // filter None
    const ny = y / size;

    for (let x = 0; x < size; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const nx = x / size;

      // Rounded rect mask (keep solid background for iOS compatibility, subtle dark corner blend)
      let inside = true;
      const cx = x < radius ? radius : x > size - radius ? size - radius : x;
      const cy = y < radius ? radius : y > size - radius ? size - radius : y;
      const distCorner = Math.hypot(x - cx, y - cy);
      if (distCorner > radius) inside = false;

      // Indigo (#4f46e5) -> Sky (#0ea5e9) diagonal gradient
      const t = (nx + ny) * 0.5;
      let r = Math.round(79 * (1 - t) + 14 * t);
      let g = Math.round(70 * (1 - t) + 165 * t);
      let b = Math.round(229 * (1 - t) + 233 * t);

      // Perspective road trapezoid on bottom half
      if (ny > 0.54) {
        const roadProgress = (ny - 0.54) / 0.46;
        const halfWidth = 0.08 + roadProgress * 0.30;
        if (Math.abs(nx - 0.5) < halfWidth) {
          r = Math.round(r * 0.35 + 15 * 0.65);
          g = Math.round(g * 0.35 + 23 * 0.65);
          b = Math.round(b * 0.35 + 42 * 0.65);

          // Yellow dashed road center line
          const dashPhase = Math.floor(roadProgress * 5) % 2 === 0;
          if (dashPhase && Math.abs(nx - 0.5) < 0.018 + roadProgress * 0.008) {
            r = 250;
            g = 204;
            b = 21;
          }
        }
      }

      // Crisp white '?' emblem in upper-center badge
      const qx = (nx - 0.5) / 0.24;
      const qy = (ny - 0.31) / 0.24;
      const ringDist = Math.hypot(qx, qy + 0.15);
      // Soft halo circle
      const haloDist = Math.hypot(nx - 0.5, ny - 0.32);
      if (haloDist < 0.21) {
        r = Math.min(255, Math.round(r * 0.82 + 255 * 0.18));
        g = Math.min(255, Math.round(g * 0.82 + 255 * 0.18));
        b = Math.min(255, Math.round(b * 0.82 + 255 * 0.18));
      }

      let isQuestionMark = false;
      // Top hook of '?'
      const angle = Math.atan2(qy + 0.22, qx);
      const hookDist = Math.hypot(qx, qy + 0.22);
      if (hookDist >= 0.24 && hookDist <= 0.46 && angle >= -Math.PI * 0.92 && angle <= Math.PI * 0.32) {
        isQuestionMark = true;
      }
      // Stem of '?'
      if (Math.abs(qx) <= 0.11 && qy >= 0.08 && qy <= 0.36) {
        isQuestionMark = true;
      }
      // Dot of '?'
      if (Math.hypot(qx, qy - 0.58) <= 0.125) {
        isQuestionMark = true;
      }

      if (isQuestionMark) {
        r = 255;
        g = 255;
        b = 255;
      }

      if (!inside) {
        r = 15;
        g = 23;
        b = 42;
      }

      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = 255;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generateQuizIconPng(180));
fs.writeFileSync(path.join(publicDir, 'icon-192.png'), generateQuizIconPng(192));
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), generateQuizIconPng(512));
console.log('Generated PWA icons in public/');
