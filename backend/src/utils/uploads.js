import { rm } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { ExpressError } from './ExpressError.js';
import { logger } from './logger.js';

// Only names that upload.js generates (db.md, "Images"), so a stored value never leaves the folder.
const STORED_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;
const IMAGE_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

const uploadRoot = () => path.resolve(env.UPLOAD_DIR);

/** Deletes a stored file. A failure is only logged: an unused file is harmless (db.md, "Images"). */
export async function deleteUpload(fileName) {
  if (!STORED_NAME.test(fileName ?? '')) return;
  try {
    await rm(path.join(uploadRoot(), fileName), { force: true });
  } catch (err) {
    logger.warn({ err }, 'Could not delete an uploaded file');
  }
}

/**
 * Sends a stored image with its real type. helmet's nosniff stops the browser from guessing
 * another one. 404 when the name is not one of ours or the file is gone.
 */
export function sendImage(res, fileName) {
  const match = STORED_NAME.exec(fileName ?? '');
  if (!match) return Promise.reject(new ExpressError('NOT_FOUND'));
  const headers = { 'Content-Type': IMAGE_TYPES[match[1]], 'Cache-Control': 'private, no-cache' };
  return new Promise((resolve, reject) => {
    res.sendFile(fileName, { root: uploadRoot(), headers }, (err) => {
      if (!err) resolve();
      else reject(err.status === 404 ? new ExpressError('NOT_FOUND') : err);
    });
  });
}
