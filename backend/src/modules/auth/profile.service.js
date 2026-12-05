import { ExpressError } from '../../utils/ExpressError.js';
import { inTransaction } from '../../utils/inTransaction.js';
import { deleteUpload } from '../../utils/uploads.js';
import { assertVerifiedEmail } from '../../middlewares/requireVerifiedEmail.js';
import * as authRepository from './auth.repository.js';
import * as profileRepository from './profile.repository.js';
import { presentChangedUser } from './session.service.js';

/**
 * Saves the profile and completes the profile step. `photoFile` is the name of a new photo that
 * is already stored, or undefined. The old photo is deleted only after the row is saved; a new
 * one is deleted by uploadImage when this fails (db.md, "Images").
 */
export async function saveProfile(auth, { removePhoto, ...fields }, photoFile) {
  const { session, oldFile, newFile } = await inTransaction(async (transaction) => {
    const user = await authRepository.lockUser(auth.user.id, transaction);
    if (user?.status !== 'active') throw new ExpressError('UNAUTHORIZED');
    assertVerifiedEmail(user);
    const kept = removePhoto ? null : user.photoFile;
    const changes = {
      ...fields,
      photoFile: photoFile ?? kept,
      profileCompletedAt: user.profileCompletedAt ?? new Date(),
    };
    const previous = user.photoFile;
    await profileRepository.updateProfile(user, changes, transaction);
    return {
      session: await presentChangedUser(user, auth, transaction),
      oldFile: previous,
      newFile: changes.photoFile,
    };
  });
  if (oldFile && oldFile !== newFile) await deleteUpload(oldFile);
  return session;
}
