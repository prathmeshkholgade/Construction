import { ExpressError } from '../ExpressError.js';
import { refreshCookieOptions } from '../cookies.js';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../jwt.js';
import { comparePassword, hashPassword } from '../password.js';

describe('password (bcrypt)', () => {
  test('hashes and compares', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toContain('correct horse');
    expect(await comparePassword('correct horse', hash)).toBe(true);
    expect(await comparePassword('wrong', hash)).toBe(false);
  });

  test('does not silently cut passwords longer than 72 bytes', async () => {
    const hash = await hashPassword('a'.repeat(72));
    await expect(hashPassword('a'.repeat(73))).rejects.toThrow(RangeError);
    expect(await comparePassword('a'.repeat(73), hash)).toBe(false);
  });
});

describe('refresh token', () => {
  test('is unique, verifiable and reports its id and expiry', () => {
    const first = signRefreshToken({ userId: 9 });
    const payload = verifyRefreshToken(first.token);
    expect(payload).toMatchObject({ sub: '9', jti: first.jti });
    expect(first.expiresAt.getTime()).toBe(payload.exp * 1000);
    expect(signRefreshToken({ userId: 9 }).token).not.toBe(first.token);
  });

  test('an access token is not accepted as a refresh token', () => {
    expect(() => verifyRefreshToken(signAccessToken({ userId: 9 }))).toThrow();
  });

  test('is stored as a SHA-256 hash and sent in an httpOnly cookie', () => {
    expect(hashToken('abc')).toMatch(/^[0-9a-f]{64}$/);
    expect(refreshCookieOptions()).toMatchObject({
      httpOnly: true,
      sameSite: 'strict',
      path: '/api/auth',
    });
  });
});

test('ExpressError rejects unknown codes', () => {
  expect(() => new ExpressError('NOPE')).toThrow(TypeError);
});
