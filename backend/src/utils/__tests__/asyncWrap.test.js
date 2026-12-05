import { asyncWrap } from '../asyncWrap.js';

const error = new Error('boom');

test.each([
  ['a rejected promise', async () => Promise.reject(error)],
  [
    'a synchronous throw',
    () => {
      throw error;
    },
  ],
])('passes %s to next', async (_name, handler) => {
  const next = jest.fn();
  await asyncWrap(handler)({}, {}, next);
  expect(next).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith(error);
});

test('calls the handler with req, res and next, and does not call next itself', async () => {
  const handler = jest.fn().mockResolvedValue();
  const [req, res, next] = [{}, {}, jest.fn()];
  await asyncWrap(handler)(req, res, next);
  expect(handler).toHaveBeenCalledWith(req, res, next);
  expect(next).not.toHaveBeenCalled();
});
