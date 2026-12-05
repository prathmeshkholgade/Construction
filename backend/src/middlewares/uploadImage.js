import { open } from 'node:fs/promises';
import { commonMessages, IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from '@construction/shared';
import multer from 'multer';
import { ExpressError } from '../utils/ExpressError.js';
import { deleteUpload } from '../utils/uploads.js';
import { createUpload } from './upload.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// The first bytes of each type, because the type a browser sends can be false.
const SIGNATURES = {
  'image/jpeg': (start) => start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff,
  'image/png': (start) => start.subarray(0, 8).equals(PNG),
  'image/webp': (start) =>
    start.toString('latin1', 0, 4) === 'RIFF' && start.toString('latin1', 8, 12) === 'WEBP',
};

async function readStart(filePath) {
  const handle = await open(filePath, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

const imageError = (field, message) =>
  new ExpressError('VALIDATION_ERROR', { fields: { [field]: [message] } });

/**
 * One optional image in `field`, checked like checkImage in shared: JPG, PNG or WebP, at most
 * 5 MB, with the same messages. The content must match the type. Sets req.file.
 * The new file is deleted when the request does not succeed (db.md, "Images").
 */
export function uploadImage(field) {
  const { invalidType, tooLarge } = commonMessages.image;
  const upload = createUpload({
    allowedMimeTypes: IMAGE_MIME_TYPES,
    maxSizeBytes: IMAGE_MAX_BYTES,
    invalidTypeMessage: invalidType,
  }).single(field);

  return async function receiveImage(req, res, next) {
    res.on('close', () => {
      const failed = res.statusCode >= 400 || !res.writableFinished;
      if (req.file && failed) deleteUpload(req.file.filename);
    });
    const error = await new Promise((resolve) => upload(req, res, resolve));
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(imageError(field, tooLarge));
    }
    if (error) return next(error);
    try {
      if (req.file && !SIGNATURES[req.file.mimetype](await readStart(req.file.path))) {
        return next(imageError(field, invalidType));
      }
    } catch (err) {
      return next(err);
    }
    return next();
  };
}
