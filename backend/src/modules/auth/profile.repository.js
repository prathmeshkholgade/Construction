/** Saves the profile fields on a user row that the transaction has locked. */
export function updateProfile(user, changes, transaction) {
  return user.update(changes, { transaction });
}
