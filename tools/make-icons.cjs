// Generates the extension icons (16/32/48/128 px) as PNGs with no external deps.
// A white "merge / pull-request" glyph on a rounded blue tile, anti-aliased via
// 4x4 supersampling. Run: `node tools/make-icons.cjs`
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

// ---- tiny PNG encoder (RGBA, 8-bit) -----------------------------------------
const crcTable = (() => {
  const t = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---- geometry (normalized 0..1 space) ---------------------------------------
const R = 0.082; // node radius
const TH = 0.04; // half line thickness
const A_TOP = [0.32, 0.27]; // left branch, top node
const A_BOT = [0.32, 0.73]; // left branch, bottom (merge point)
const B_TOP = [0.68, 0.27]; // right branch, top node

function sdSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const apx = px - ax, apy = py - ay;
  let t = (apx * abx + apy * aby) / (abx * abx + aby * aby);
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}
function glyphInside(u, v) {
  const dCircle = Math.min(
    Math.hypot(u - A_TOP[0], v - A_TOP[1]) - R,
    Math.hypot(u - A_BOT[0], v - A_BOT[1]) - R,
    Math.hypot(u - B_TOP[0], v - B_TOP[1]) - R
  );
  const dLine = Math.min(
    sdSeg(u, v, A_TOP[0], A_TOP[1], A_BOT[0], A_BOT[1]) - TH, // left vertical branch
    sdSeg(u, v, B_TOP[0], B_TOP[1], A_BOT[0], A_BOT[1]) - TH  // diagonal merge
  );
  return Math.min(dCircle, dLine) <= 0;
}
function bgInside(u, v) {
  // rounded square, full bleed, corner radius 0.22
  const r = 0.22;
  const qx = Math.abs(u - 0.5) - (0.5 - r);
  const qy = Math.abs(v - 0.5) - (0.5 - r);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  return d <= 0;
}
// vertical gradient: top #2BA7F5 -> bottom #0A6CBF
function bg(v) {
  const top = [43, 167, 245], bot = [10, 108, 191];
  return [0, 1, 2].map((i) => Math.round(top[i] + (bot[i] - top[i]) * v));
}

function render(size) {
  const SS = 4; // supersampling factor
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          if (!bgInside(u, v)) continue;
          sa++;
          if (glyphInside(u, v)) { sr += 255; sg += 255; sb += 255; }
          else { const c = bg(v); sr += c[0]; sg += c[1]; sb += c[2]; }
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      out[i] = sa ? Math.round(sr / sa) : 0;
      out[i + 1] = sa ? Math.round(sg / sa) : 0;
      out[i + 2] = sa ? Math.round(sb / sa) : 0;
      out[i + 3] = Math.round((sa / n) * 255);
    }
  }
  return encodePNG(size, size, out);
}

const dir = path.join(__dirname, "..", "icons");
fs.mkdirSync(dir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const file = path.join(dir, `icon${size}.png`);
  fs.writeFileSync(file, render(size));
  console.log("wrote", path.relative(path.join(__dirname, ".."), file));
}
