import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import type { ConversionOptions, ResamplingFilter } from './shared/types.ts';
import { decodeBmpToPng, encodeBmpFromRgba, encodeIcoFromPng, extractIcoFrames } from './server/encoders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

app.use(express.json());

function mapResamplingKernel(filter: ResamplingFilter): keyof sharp.KernelEnum {
  switch (filter) {
    case 'point':
    case 'box':
      return 'nearest';
    case 'triangle':
    case 'hermite':
    case 'quadratic':
    case 'cubic':
    case 'catrom':
      return 'cubic';
    case 'hanning':
    case 'hamming':
    case 'blackman':
    case 'gaussian':
    case 'mitchell':
      return 'mitchell';
    case 'lanczos':
    case 'bessel':
    case 'sinc':
    case 'automatic':
    default:
      return 'lanczos3';
  }
}

async function normalizeInputBuffer(buffer: Buffer, originalName: string): Promise<Buffer> {
  const ext = path.extname(originalName).toLowerCase();
  if (ext === '.bmp') {
    const { png } = await decodeBmpToPng(buffer);
    return png;
  }
  if (ext === '.ico' || ext === '.icon') {
    const frames = await extractIcoFrames(buffer);
    if (frames.length === 0) {
      throw new Error('No readable icon frames found in ICO file');
    }
    const largest = frames.reduce((best, cur) =>
      cur.width * cur.height > best.width * best.height ? cur : best
    );
    return largest.pngBuffer;
  }
  return buffer;
}

app.post('/api/inspect', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }

    const inputBuffer = await normalizeInputBuffer(req.file.buffer, req.file.originalname);
    const image = sharp(inputBuffer);
    const meta = await image.metadata();

    const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
    const browserNative = ['png', 'jpg', 'jpeg', 'jfif', 'webp', 'gif', 'svg', 'avif'].includes(ext);

    let previewDataUrl: string | undefined;
    if (!browserNative) {
      const thumb = await sharp(inputBuffer)
        .rotate()
        .resize({ width: 640, height: 480, fit: 'inside', withoutEnlargement: true })
        .png()
        .toBuffer();
      previewDataUrl = `data:image/png;base64,${thumb.toString('base64')}`;
    }

    res.json({
      width: meta.width ?? 0,
      height: meta.height ?? 0,
      densityX: meta.density ?? 0,
      densityY: meta.density ?? 0,
      format: (meta.format || ext || 'unknown').toUpperCase(),
      hasAlpha: Boolean(meta.hasAlpha),
      previewDataUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to inspect image';
    res.status(422).json({ error: message });
  }
});

app.post('/api/ico/extract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No ICO file provided' });
      return;
    }
    const frames = await extractIcoFrames(req.file.buffer);
    res.json({
      frames: frames.map((f) => ({
        index: f.index,
        width: f.width,
        height: f.height,
        bitDepth: f.bitDepth,
        pngDataUrl: `data:image/png;base64,${f.pngBuffer.toString('base64')}`,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to extract ICO frames';
    res.status(422).json({ error: message });
  }
});

app.post('/api/convert', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }

    const options: ConversionOptions = JSON.parse(req.body.options || '{}');
    const originalExt = path.extname(req.file.originalname).replace('.', '').toLowerCase() || 'png';
    const rawTarget = options.outputFormat === 'keep' ? originalExt : options.outputFormat;
    const targetFormat = rawTarget === 'jfif' ? 'jpg' : rawTarget === 'tif' ? 'tiff' : rawTarget;

    const normalizedInput = await normalizeInputBuffer(req.file.buffer, req.file.originalname);

    const isAnimatedOutput = targetFormat === 'gif' || targetFormat === 'webp';
    let pipeline = sharp(normalizedInput, { animated: isAnimatedOutput });

    // Auto-orient EXIF unless ignored
    pipeline = pipeline.rotate();

    const baseMeta = await sharp(normalizedInput).rotate().metadata();
    const origW = baseMeta.width || 1;
    const origH = baseMeta.height || 1;

    // 1. Scale / Resize (matching Converseen's converter.cpp)
    if (options.scaleEnabled) {
      const kernel = mapResamplingKernel(options.quality?.resamplingFilter || 'automatic');
      let targetW = options.scaleWidth;
      let targetH = options.scaleHeight;

      if (options.scaleUnit === '%') {
        targetW = targetW > 0 ? Math.max(1, Math.round(origW * (targetW / 100))) : 0;
        targetH = targetH > 0 ? Math.max(1, Math.round(origH * (targetH / 100))) : 0;
      } else {
        targetW = targetW > 0 ? Math.round(targetW) : 0;
        targetH = targetH > 0 ? Math.round(targetH) : 0;
      }

      if (targetW > 0 || targetH > 0) {
        if (options.maintainAspectRatio) {
          if (targetW > 0 && targetH === 0) {
            pipeline = pipeline.resize({ width: targetW, kernel });
          } else if (targetH > 0 && targetW === 0) {
            pipeline = pipeline.resize({ height: targetH, kernel });
          } else {
            pipeline = pipeline.resize({
              width: targetW,
              height: targetH,
              fit: 'inside',
              withoutEnlargement: false,
              kernel,
            });
          }
        } else {
          pipeline = pipeline.resize({
            width: targetW || origW,
            height: targetH || origH,
            fit: 'fill',
            kernel,
          });
        }
      }
    }

    // 2. Rotate
    if (options.rotation) {
      const angle = options.rotation === -90 ? 270 : options.rotation;
      pipeline = pipeline.rotate(angle);
    }

    // 3. Flip
    if (options.flip === 'horizontal') {
      pipeline = pipeline.flop();
    } else if (options.flip === 'vertical') {
      pipeline = pipeline.flip();
    }

    // 4. Transparency / Background Color replacement
    const alphaExcludedFormats = ['jpg', 'jpeg', 'bmp'];
    if (options.replaceTransparency || alphaExcludedFormats.includes(targetFormat)) {
      pipeline = pipeline.flatten({ background: options.backgroundColor || '#ffffff' });
    }

    // 5. Metadata & Density
    if (!options.quality?.removeMetadata) {
      pipeline = pipeline.keepMetadata();
    }
    if (options.resolutionEnabled && options.densityX > 0) {
      pipeline = pipeline.withMetadata({ density: Math.round(options.densityX) });
    }

    // 6. Encode target format
    let outBuffer: Buffer;
    let outMime = 'application/octet-stream';
    const q = options.quality;

    switch (targetFormat) {
      case 'jpg':
      case 'jpeg': {
        outBuffer = await pipeline.jpeg({ quality: q?.jpegQuality ?? 75 }).toBuffer();
        outMime = 'image/jpeg';
        break;
      }
      case 'png': {
        outBuffer = await pipeline.png({ compressionLevel: q?.pngQuality ?? 7 }).toBuffer();
        outMime = 'image/png';
        break;
      }
      case 'webp': {
        outBuffer = await pipeline
          .webp({
            lossless: Boolean(q?.webpLossless),
            effort: q?.webpMethod ?? 4,
            quality: q?.webpQuality ?? 75,
            smartSubsample: !q?.webpDithering,
          })
          .toBuffer();
        outMime = 'image/webp';
        break;
      }
      case 'avif': {
        outBuffer = await pipeline.avif({ quality: 80, effort: 4 }).toBuffer();
        outMime = 'image/avif';
        break;
      }
      case 'tiff': {
        outBuffer = await pipeline.tiff({ quality: q?.jpegQuality ?? 80 }).toBuffer();
        outMime = 'image/tiff';
        break;
      }
      case 'gif': {
        outBuffer = await pipeline.gif().toBuffer();
        outMime = 'image/gif';
        break;
      }
      case 'bmp': {
        const { data, info } = await pipeline.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        outBuffer = encodeBmpFromRgba(data, info.width, info.height);
        outMime = 'image/bmp';
        break;
      }
      case 'ico': {
        const { data, info } = await pipeline
          .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
          .png()
          .toBuffer({ resolveWithObject: true });
        outBuffer = encodeIcoFromPng(data, info.width, info.height);
        outMime = 'image/x-icon';
        break;
      }
      default: {
        outBuffer = await pipeline.png().toBuffer();
        outMime = 'image/png';
        break;
      }
    }

    let finalW = origW;
    let finalH = origH;
    if (targetFormat === 'bmp') {
      finalW = outBuffer.readInt32LE(18);
      finalH = Math.abs(outBuffer.readInt32LE(22));
    } else if (targetFormat === 'ico') {
      finalW = outBuffer.readUInt8(6) || 256;
      finalH = outBuffer.readUInt8(7) || 256;
    } else {
      const outMeta = await sharp(outBuffer).metadata();
      finalW = outMeta.width ?? origW;
      finalH = outMeta.height ?? origH;
    }

    res.setHeader('Content-Type', outMime);
    res.setHeader('X-Output-Width', String(finalW));
    res.setHeader('X-Output-Height', String(finalH));
    res.setHeader('X-Output-Format', targetFormat);
    res.setHeader('X-Output-Size', String(outBuffer.length));
    res.send(outBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Conversion failed';
    res.status(422).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Converseen Web running on http://localhost:${PORT}/`);
  });

  app.post('/api/shutdown', (_req, res) => {
    res.json({ ok: true });
    setTimeout(() => {
      httpServer.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 500);
    }, 150);
  });
}

startServer();
