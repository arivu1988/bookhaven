import express from 'express';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { asyncHandler } from './async-handler';
import { HttpError } from './errors';

const directory = path.resolve(process.env.BOOK_COVER_DIR || 'uploads/covers');
export const serveCovers = express.static(directory, {
  index: false, immutable: true, maxAge: '1y',
  setHeaders: res => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
});

const types = ['image/jpeg', 'image/png', 'image/webp'];
export const readCover = express.raw({ type: types, limit: '5mb', inflate: false });

export const uploadCover = asyncHandler(async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !req.body.length) {
    throw new HttpError(415, 'Choose a JPEG, PNG or WebP image.');
  }
  let output: Buffer;
  try {
    const image = sharp(req.body, { limitInputPixels: 24000000, failOn: 'warning' });
    const info = await image.metadata();
    if (!types.includes('image/' + info.format) || !req.is('image/' + info.format) || (info.pages ?? 1) > 1) {
      throw new HttpError(415, 'Choose a still JPEG, PNG or WebP image matching its file type.');
    }
    output = await image.rotate().resize(800, 1200, { fit: 'contain', background: '#ffffff' })
      .webp({ quality: 88 }).toBuffer();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Choose a valid image up to 24 megapixels.');
  }
  const filename = createHash('sha256').update(output).digest('hex') + '.webp';
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), output);
  res.status(201).json({ filename });
});
