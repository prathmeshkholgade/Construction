import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { commonMessages } from '@construction/shared';
import multer from 'multer';
import { env } from '../config/env.js';
import { ExpressError } from '../utils/ExpressError.js';

// The stored extension comes from this list, never from the client's file name.
const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

/**
 * createUpload({ allowedMimeTypes, maxSizeBytes }).single('photo')
 * Files get a random name in UPLOAD_DIR, which is never served as a static folder.
 * The MIME type is sent by the client: a module that serves files back must check their content.
 * `invalidTypeMessage` replaces the generic message, for example with the one of checkImage.
 */
export function createUpload({
  allowedMimeTypes,
  maxSizeBytes,
  maxFiles = 1,
  invalidTypeMessage = commonMessages.upload.invalidType,
}) {
  const unknown = allowedMimeTypes.filter((type) => !EXTENSIONS[type]);
  if (unknown.length > 0) throw new TypeError(`No extension defined for: ${unknown.join(', ')}`);

  const destination = path.resolve(env.UPLOAD_DIR);
  mkdirSync(destination, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination,
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
    }),
    limits: { fileSize: maxSizeBytes, files: maxFiles },
    fileFilter: (_req, file, cb) => {
      if (allowedMimeTypes.includes(file.mimetype)) return cb(null, true);
      const fields = { [file.fieldname]: [invalidTypeMessage] };
      return cb(new ExpressError('VALIDATION_ERROR', { fields }));
    },
  });
}
