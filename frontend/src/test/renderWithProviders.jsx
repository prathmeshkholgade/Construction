import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { makeStore } from '../app/store.js';
import { setupInterceptors } from '../services/setupInterceptors.js';

let removeInterceptors = null;
afterEach(() => {
  removeInterceptors?.();
  removeInterceptors = null;
});

/** withInterceptors: the Axios interceptors of the app, as in main.jsx, removed after the test. */
export function renderWithProviders(ui, { path = '/', preloadedState, withInterceptors } = {}) {
  const store = makeStore(preloadedState);
  if (withInterceptors) removeInterceptors = setupInterceptors(store);
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </Provider>,
  );
  return { store, ...view };
}
