import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { server } from './server.js';

// findBy and waitFor wait 1 s by default. With every test file running at once on a laptop with
// 8 GB of memory, the next page can take longer to appear (AUTH-DEC-001).
configure({ asyncUtilTimeout: 5000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};
