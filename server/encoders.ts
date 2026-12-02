import sharp from 'sharp';

/**
 * Encodes raw RGBA pixels into an uncompressed 32-bit BGRA Windows BMP buffer.
 */
export function encodeBmpFromRgba(rgba: Buffer, width: number, height: number): Buffer {
  const headerSize = 14;
  const dibSize = 40;
  const rowSize = width * 4;
  const pixelDataSize = rowSize * height;
  const fileSize = headerSize + dibSize + pixelDataSize;

  const out = Buffer.alloc(fileSize);

  // BITMAPFILEHEADER
  out.write('BM', 0, 'ascii');
  out.writeUInt32LE(fileSize, 2);
  out.writeUInt32LE(0, 6);
  out.writeUInt32LE(headerSize + dibSize, 10);

  // BITMAPINFOHEADER
  out.writeUInt32LE(dibSize, 14);
  out.writeInt32LE(width, 18);
  out.writeInt32LE(height, 22); // positive = bottom-up
  out.writeUInt16LE(1, 26); // planes
  out.writeUInt16LE(32, 28); // bpp
  out.writeUInt32LE(0, 30); // BI_RGB
  out.writeUInt32LE(pixelDataSize, 34);
  out.writeInt32LE(2835, 38); // ~72 dpi X
  out.writeInt32LE(2835, 42); // ~72 dpi Y
  out.writeUInt32LE(0, 46);
  out.writeUInt32LE(0, 50);

  const pixelOffset = headerSize + dibSize;
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * rowSize;
    const dstRow = pixelOffset + y * rowSize;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4;
      const d = dstRow + x * 4;
      out[d] = rgba[s + 2];     // B
      out[d + 1] = rgba[s + 1]; // G
      out[d + 2] = rgba[s];     // R
      out[d + 3] = rgba[s + 3]; // A
    }
  }

  return out;
}

/**
 * Decodes an uncompressed 24-bit or 32-bit Windows BMP buffer into a Sharp-readable PNG buffer.
 */
export async function decodeBmpToPng(bmp: Buffer): Promise<{ png: Buffer; width: number; height: number }> {
  if (bmp.length < 54 || bmp.toString('ascii', 0, 2) !== 'BM') {
    throw new Error('Invalid BMP file signature');
  }

  const dataOffset = bmp.readUInt32LE(10);
  const width = bmp.readInt32LE(18);
  const rawHeight = bmp.readInt32LE(22);
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  const bpp = bmp.readUInt16LE(28);
  const compression = bmp.readUInt32LE(30);

  if (width <= 0 || height <= 0 || (bpp !== 24 && bpp !== 32) || (compression !== 0 && compression !== 3)) {
    throw new Error(`Unsupported BMP format (${bpp}bpp, compression=${compression})`);
  }

  const rgba = Buffer.alloc(width * height * 4);
  const bytesPerPixel = bpp / 8;
  const paddedRowSize = Math.floor((bpp * width + 31) / 32) * 4;

  for (let y = 0; y < height; y++) {
    const srcY = topDown ? y : height - 1 - y;
    const srcRow = dataOffset + srcY * paddedRowSize;
    const dstRow = y * width * 4;

    for (let x = 0; x < width; x++) {
      const s = srcRow + x * bytesPerPixel;
      const d = dstRow + x * 4;
      if (s + bytesPerPixel > bmp.length) break;
      rgba[d] = bmp[s + 2];
      rgba[d + 1] = bmp[s + 1];
      rgba[d + 2] = bmp[s];
      rgba[d + 3] = bpp === 32 ? bmp[s + 3] : 255;
    }
  }

  const png = await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
  return { png, width, height };
}

/**
 * Wraps a PNG buffer (<= 256x256) inside a standard single-image Windows .ICO container.
 */
export function encodeIcoFromPng(pngBuffer: Buffer, width: number, height: number): Buffer {
  const header = Buffer.alloc(6 + 16);
  // ICONDIR
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(1, 4); // count = 1

  // ICONDIRENTRY
  header.writeUInt8(width >= 256 ? 0 : width, 6);
  header.writeUInt8(height >= 256 ? 0 : height, 7);
  header.writeUInt8(0, 8); // color palette
  header.writeUInt8(0, 9); // reserved
  header.writeUInt16LE(1, 10); // color planes
  header.writeUInt16LE(32, 12); // bpp
  header.writeUInt32LE(pngBuffer.length, 14);
  header.writeUInt32LE(22, 18); // offset

  return Buffer.concat([header, pngBuffer]);
}

/**
 * Extracts individual icon images from a Windows .ICO file into PNG data URLs.
 */
export async function extractIcoFrames(icoBuffer: Buffer): Promise<
  Array<{ index: number; width: number; height: number; bitDepth: number; pngBuffer: Buffer }>
> {
  if (icoBuffer.length < 6) {
    throw new Error('Invalid ICO header');
  }

  const reserved = icoBuffer.readUInt16LE(0);
  const type = icoBuffer.readUInt16LE(2);
  const count = icoBuffer.readUInt16LE(4);

  if (reserved !== 0 || (type !== 1 && type !== 2) || count === 0) {
    throw new Error('Not a valid Windows ICO/CUR file');
  }

  const frames: Array<{ index: number; width: number; height: number; bitDepth: number; pngBuffer: Buffer }> = [];

  for (let i = 0; i < count; i++) {
    const entryOffset = 6 + i * 16;
    if (entryOffset + 16 > icoBuffer.length) break;

    const rawW = icoBuffer.readUInt8(entryOffset);
    const rawH = icoBuffer.readUInt8(entryOffset + 1);
    const bitCount = icoBuffer.readUInt16LE(entryOffset + 6);
    const bytesInRes = icoBuffer.readUInt32LE(entryOffset + 8);
    const imageOffset = icoBuffer.readUInt32LE(entryOffset + 12);

    if (imageOffset + bytesInRes > icoBuffer.length) continue;
    const payload = icoBuffer.subarray(imageOffset, imageOffset + bytesInRes);

    // Check PNG signature (89 50 4E 47)
    const isPng =
      payload.length >= 8 &&
      payload[0] === 0x89 &&
      payload[1] === 0x50 &&
      payload[2] === 0x4e &&
      payload[3] === 0x47;

    if (isPng) {
      const meta = await sharp(payload).metadata();
      frames.push({
        index: i,
        width: meta.width || (rawW === 0 ? 256 : rawW),
        height: meta.height || (rawH === 0 ? 256 : rawH),
        bitDepth: bitCount || 32,
        pngBuffer: Buffer.from(payload),
      });
    } else if (payload.length >= 40) {
      // DIB / BITMAPINFOHEADER inside ICO (height is doubled for XOR + AND masks)
      const dibHeaderSize = payload.readUInt32LE(0);
      const w = payload.readInt32LE(4);
      const h = Math.floor(Math.abs(payload.readInt32LE(8)) / 2);
      const bpp = payload.readUInt16LE(14);

      if (w > 0 && h > 0 && bpp === 32) {
        const pixelStart = dibHeaderSize;
        const rgba = Buffer.alloc(w * h * 4);
        for (let y = 0; y < h; y++) {
          const srcY = h - 1 - y;
          const srcRow = pixelStart + srcY * w * 4;
          const dstRow = y * w * 4;
          for (let x = 0; x < w; x++) {
            const s = srcRow + x * 4;
            const d = dstRow + x * 4;
            if (s + 4 > payload.length) break;
            rgba[d] = payload[s + 2];
            rgba[d + 1] = payload[s + 1];
            rgba[d + 2] = payload[s];
            rgba[d + 3] = payload[s + 3];
          }
        }
        const pngBuffer = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
          .png()
          .toBuffer();
        frames.push({
          index: i,
          width: w,
          height: h,
          bitDepth: bpp,
          pngBuffer,
        });
      } else if (w > 0 && h > 0 && bpp === 24) {
        const pixelStart = dibHeaderSize;
        const rowStride = Math.floor((24 * w + 31) / 32) * 4;
        const rgba = Buffer.alloc(w * h * 4);
        for (let y = 0; y < h; y++) {
          const srcY = h - 1 - y;
          const srcRow = pixelStart + srcY * rowStride;
          const dstRow = y * w * 4;
          for (let x = 0; x < w; x++) {
            const s = srcRow + x * 3;
            const d = dstRow + x * 4;
            if (s + 3 > payload.length) break;
            rgba[d] = payload[s + 2];
            rgba[d + 1] = payload[s + 1];
            rgba[d + 2] = payload[s];
            rgba[d + 3] = 255;
          }
        }
        const pngBuffer = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
          .png()
          .toBuffer();
        frames.push({
          index: i,
          width: w,
          height: h,
          bitDepth: bpp,
          pngBuffer,
        });
      }
    }
  }

  return frames;
}
