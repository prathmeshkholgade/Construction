import { commonMessages, ERROR_CODES } from '@construction/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../test/server.js';

test('Home shows that the API is connected', async () => {
  renderWithProviders(<AppRoutes />);
  expect(screen.getByRole('heading', { name: 'Construction' })).toBeInTheDocument();
  expect(await screen.findByText('API connected')).toBeInTheDocument();
});

test('Home shows the API error message and can try again', async () => {
  server.use(
    http.get(apiUrl('/health'), () => errorResponse(ERROR_CODES.SERVICE_UNAVAILABLE), {
      once: true,
    }),
  );
  renderWithProviders(<AppRoutes />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    ERROR_CODES.SERVICE_UNAVAILABLE.message,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('API connected')).toBeInTheDocument();
});

test('Home shows the network message when the server cannot be reached', async () => {
  server.use(http.get(apiUrl('/health'), () => HttpResponse.error()));
  renderWithProviders(<AppRoutes />);
  expect(await screen.findByRole('alert')).toHaveTextContent(commonMessages.networkError);
});

test('an unknown address shows the not-found page', () => {
  renderWithProviders(<AppRoutes />, { path: '/nope' });
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
});
