// Original 5x7 lettering. Raster primitives are shared by browser and hand-in.
const GLYPHS = {
  A: ['01110','11011','11011','11111','11011','11011','11011'],
  B: ['11110','11011','11011','11110','11011','11011','11110'],
  C: ['01111','11000','11000','11000','11000','11000','01111'],
  D: ['11110','11011','11011','11011','11011','11011','11110'],
  E: ['11111','11000','11000','11110','11000','11000','11111'],
  F: ['11111','11000','11000','11110','11000','11000','11000'],
  G: ['01111','11000','11000','11011','11011','11011','01111'],
  H: ['11011','11011','11011','11111','11011','11011','11011'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00011','00011','00011','11011','11011','01110'],
  K: ['11011','11010','11100','11100','11110','11011','11011'],
  L: ['11000','11000','11000','11000','11000','11000','11111'],
  M: ['11011','11111','11111','11011','11011','11011','11011'],
  N: ['11011','11111','11111','11111','11011','11011','11011'],
  O: ['01110','11011','11011','11011','11011','11011','01110'],
  P: ['11110','11011','11011','11110','11000','11000','11000'],
  Q: ['01110','11011','11011','11011','11111','01110','00011'],
  R: ['11110','11011','11011','11110','11100','11010','11011'],
  S: ['01111','11000','11000','01110','00011','00011','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['11011','11011','11011','11011','11011','11011','01110'],
  V: ['11011','11011','11011','11011','11011','01110','00100'],
  W: ['11011','11011','11011','11011','11111','11111','11011'],
  X: ['11011','11011','01110','00100','01110','11011','11011'],
  Y: ['11011','11011','01110','00100','00100','00100','00100'],
  Z: ['11111','00011','00110','01100','11000','11000','11111'],
  0: ['01110','11011','11111','11111','11011','11011','01110'],
  1: ['00100','01100','00100','00100','00100','00100','01110'],
  2: ['01110','11011','00011','00110','01100','11000','11111'],
  3: ['11110','00011','00011','01110','00011','00011','11110'],
  4: ['11011','11011','11011','11111','00011','00011','00011'],
  5: ['11111','11000','11000','11110','00011','11011','01110'],
  6: ['01110','11000','11000','11110','11011','11011','01110'],
  7: ['11111','00011','00110','00110','01100','01100','01100'],
  8: ['01110','11011','11011','01110','11011','11011','01110'],
  9: ['01110','11011','11011','01111','00011','00011','01110'],
  '.': ['00000','00000','00000','00000','00000','00110','00110'],
  ':': ['00000','00110','00110','00000','00110','00110','00000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '/': ['00001','00011','00110','00100','01100','11000','10000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '>': ['10000','01000','00100','00010','00100','01000','10000'],
  '<': ['00001','00010','00100','01000','00100','00010','00001'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','11011','00011','00110','00100','00000','00100'],
  '%': ['11001','11011','00010','00100','01000','11011','10011'],
};

const colors = new Map();
export function color(hex) {
  if (typeof hex === 'number') return hex;
  if (colors.has(hex)) return colors.get(hex);
  const n = parseInt(hex.replace('#', ''), 16);
  const packed = (0xff000000 | ((n & 255) << 16) | (n & 65280) | ((n >>> 16) & 255)) >>> 0;
  colors.set(hex, packed);
  return packed;
}

export class PixelCanvas {
  constructor(width = 640, height = 400) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint32Array(width * height);
  }
  clear(c) { this.pixels.fill(color(c)); }
  rect(x, y, w, h, c) {
    const left = Math.max(0, Math.round(x));
    const top = Math.max(0, Math.round(y));
    const right = Math.min(this.width, Math.round(x + w));
    const bottom = Math.min(this.height, Math.round(y + h));
    const ink = color(c);
    for (let row = top; row < bottom; row++) if (right > left) this.pixels.fill(ink, row * this.width + left, row * this.width + right);
  }
  line(x0, y0, x1, y1, c, width = 1) {
    const count = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (let i = 0; i <= count; i++) {
      const t = count ? i / count : 0;
      this.rect(x0 + (x1 - x0) * t - width / 2, y0 + (y1 - y0) * t - width / 2, width, width, c);
    }
  }
  dashed(x0, y0, x1, y1, c, width = 1, dash = 6) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i < n; i += dash * 2) {
      const a = i / n, b = Math.min(1, (i + dash) / n);
      this.line(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, c, width);
    }
  }
  poly(points, c) {
    const minY = Math.max(0, Math.floor(Math.min(...points.map(p => p[1]))));
    const maxY = Math.min(this.height - 1, Math.ceil(Math.max(...points.map(p => p[1]))));
    for (let y = minY; y <= maxY; y++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) cuts.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) this.rect(Math.ceil(cuts[i]), y, Math.floor(cuts[i + 1]) - Math.ceil(cuts[i]) + 1, 1, c);
    }
  }
  circle(x, y, r, c) {
    for (let dy = -Math.ceil(r); dy <= r; dy++) {
      const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
      this.rect(x - dx, y + dy, dx * 2 + 1, 1, c);
    }
  }
  ellipse(x, y, rx, ry, c) {
    for (let dy = -Math.ceil(ry); dy <= ry; dy++) {
      const dx = rx * Math.sqrt(Math.max(0, 1 - dy * dy / (ry * ry)));
      this.rect(x - dx, y + dy, dx * 2 + 1, 1, c);
    }
  }
  ring(x, y, r, c, width = 1) {
    for (let i = 0; i < 120; i++) {
      const a = i * Math.PI / 60, b = (i + 1) * Math.PI / 60;
      this.line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, c, width);
    }
  }
  text(str, x, y, scale = 1, c = '#fff0ce', spacing = 1) {
    let cursor = Math.round(x);
    for (const letter of String(str).toUpperCase()) {
      const glyph = GLYPHS[letter];
      if (glyph) for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) if (glyph[row][col] === '1') this.rect(cursor + col * scale, y + row * scale, scale, scale, c);
      cursor += (5 + spacing) * scale;
    }
    return cursor;
  }
  center(str, x, y, scale = 1, c = '#fff0ce') { this.text(str, x - String(str).length * 3 * scale + scale / 2, y, scale, c); }
  rgba(scale = 2) {
    const out = new Uint8Array(this.width * this.height * scale * scale * 4);
    const src = new Uint8Array(this.pixels.buffer);
    const stride = this.width * scale * 4;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const from = (y * this.width + x) * 4;
        for (let dx = 0; dx < scale; dx++) out.set(src.subarray(from, from + 4), y * scale * stride + (x * scale + dx) * 4);
      }
      for (let dy = 1; dy < scale; dy++) out.copyWithin((y * scale + dy) * stride, y * scale * stride, (y * scale + 1) * stride);
    }
    return out;
  }
}
