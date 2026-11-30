// PNG signature, IHDR, IDAT and IEND, with CRC-32 and scanline filter 0.
// zlib is the only compressor; every byte is derived from the shared game framebuffer.
import { deflateSync } from 'node:zlib';

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type,'ascii'),data]);
  const out = Buffer.alloc(data.length+12);
  out.writeUInt32BE(data.length,0);
  body.copy(out,4);
  out.writeUInt32BE(crc32(body),out.length-4);
  return out;
}
export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  if (rgba.length !== width*height*4) throw new Error('PNG: incorrect framebuffer size');
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width,0);
  ihdr.writeUInt32BE(height,4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width*4;
  const scanlines = Buffer.alloc((stride+1)*height);
  for (let y = 0; y < height; y++) scanlines.set(rgba.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',ihdr),
    chunk('IDAT',deflateSync(scanlines,{ level: 9 })),
    chunk('IEND',Buffer.alloc(0)),
  ]);
}
