import { expect, test } from '@playwright/test';

test('the app opens and reaches the API and database', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));

  await page.goto('/');
  const heading = page.getByRole('heading', { name: 'Construction' });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('font-weight', '700'); // Tailwind is loaded
  await expect(page.getByText('API connected')).toBeVisible();
  // The app asks for the session of a visitor, and browsers write each 401 to the console.
  expect(problems.filter((problem) => !problem.includes('401'))).toEqual([]);
});

test('GET /api/health answers through the web server proxy', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    success: true,
    data: { status: 'ok', database: 'up' },
  });
});

test('an unknown address shows the not-found page', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
