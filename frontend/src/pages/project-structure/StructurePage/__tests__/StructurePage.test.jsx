import { ERROR_CODES, projectStructureMessages as m } from '@construction/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { makeStructure } from '../../../../components/project-structure/__fixtures__/structure.js';
import { AppRoutes } from '../../../../routes/AppRoutes.jsx';
import { renderWithProviders } from '../../../../test/renderWithProviders.jsx';
import { apiUrl, errorResponse, server } from '../../../../test/server.js';
import { makeSession } from '../../../../test/session.js';

const MANAGE = 'project_structure.manage';
const draft = (items = []) =>
  makeStructure({ status: 'draft', publishedAt: null, items, itemCount: items.length });

/** Answers GET /projects/7/structure with each body in turn (the last one repeats). */
function answerStructure(...bodies) {
  let call = 0;
  server.use(
    http.get(apiUrl('/projects/:id/structure'), () => {
      const body = bodies[Math.min(call, bodies.length - 1)];
      call += 1;
      return typeof body === 'function' ? body() : HttpResponse.json({ success: true, data: body });
    }),
  );
}
const open = (path, permissions = ['projects.view', MANAGE]) =>
  renderWithProviders(<AppRoutes />, {
    path,
    preloadedState: { auth: makeSession({ permissions }) },
  });
const card = () => screen.getByRole('region', { name: 'Project structure' });

describe('the structure page', () => {
  test('without items: the empty state, and Create Project Structure opens the editor', async () => {
    answerStructure(draft());
    open('/projects/7/structure');
    expect(
      await screen.findByRole('heading', { name: 'Build your project structure' }),
    ).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();
    expect(screen.getByText('Unconfigured work breakdown structure (WBS)')).toBeVisible();
    expect(
      screen.getByText('You can add, rename, reorder or remove items at any time.'),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('link', { name: 'Create Project Structure' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Create Project Structure' }),
    ).toBeVisible();
    expect(within(card()).getByText('ABC Residential Tower')).toBeVisible();
    expect(within(card()).getByRole('button', { name: 'Add Level' })).toBeVisible();
  });

  test('a user who cannot manage sees the empty state without the button, with the reason', async () => {
    answerStructure(draft());
    open('/projects/7/structure', ['projects.view']);
    expect(
      await screen.findByRole('heading', { name: 'Build your project structure' }),
    ).toBeVisible();
    expect(screen.getByText('The project structure has not been published yet.')).toBeVisible();
    expect(
      screen.queryByRole('link', { name: 'Create Project Structure' }),
    ).not.toBeInTheDocument();
  });

  test('a manager with a draft that has items goes straight to the editor', async () => {
    answerStructure(draft(makeStructure().items));
    open('/projects/7/structure');
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Create Project Structure' }),
    ).toBeVisible();
    expect(within(card()).getByText('Tower A')).toBeVisible();
  });

  test('published: the counts, the tree with level 1 open, and the footer', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure');
    expect(await screen.findByText('Hierarchy is published.')).toBeVisible();
    expect(within(card()).getByText('3 Levels')).toBeVisible();
    expect(within(card()).getByText('10 Nodes Total')).toBeVisible();
    // Level 1 rows start open: their children show, the level 3 rows do not.
    expect(within(card()).getByText('Floor 01')).toBeVisible();
    expect(within(card()).queryByText('Unit 101')).not.toBeInTheDocument();
    expect(within(card()).getByRole('button', { name: 'Actions for Tower A' })).toBeVisible();
    expect(screen.getByText('Drag to reorder · Use ⋯ for item actions')).toBeVisible();
  });

  test('Expand All and Collapse All', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure');
    await screen.findByText('Hierarchy is published.');
    await userEvent.click(screen.getByRole('button', { name: 'Expand All' }));
    expect(within(card()).getByText('Unit 201')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(within(card()).queryByText('Floor 01')).not.toBeInTheDocument();
    expect(within(card()).getByText('Tower A')).toBeVisible();
    await userEvent.click(within(card()).getByRole('button', { name: 'Expand Tower B' }));
    expect(within(card()).getByText('Floor B1')).toBeVisible();
  });

  test('search shows matches with their ancestors, marked; no match offers Clear search', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure');
    await screen.findByText('Hierarchy is published.');
    const search = screen.getByRole('searchbox', { name: 'Search structure' });

    await userEvent.type(search, 'unit 102');
    expect(within(card()).getByText('Tower A')).toBeVisible();
    expect(within(card()).getByText('Floor 01')).toBeVisible();
    expect(within(card()).getByText('Unit 102', { selector: 'mark' })).toBeVisible();
    expect(within(card()).queryByText('Unit 101')).not.toBeInTheDocument();
    expect(within(card()).queryByText('Tower B')).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(within(card()).getByText(/No items match ‘zzz’\./)).toBeVisible();
    await userEvent.click(within(card()).getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(within(card()).getByText('Tower B')).toBeVisible();
  });

  test('a reader of a published structure: no menus, no Add Level, no drag hint', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure', ['projects.view']);
    await screen.findByText('Hierarchy is published.');
    expect(within(card()).queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
    expect(within(card()).queryByRole('button', { name: 'Add Level' })).not.toBeInTheDocument();
    expect(screen.queryByText('Drag to reorder · Use ⋯ for item actions')).not.toBeInTheDocument();
  });

  test('a load that fails shows the reason and Try again loads it again', async () => {
    answerStructure(() => errorResponse(ERROR_CODES.INTERNAL_ERROR), makeStructure());
    open('/projects/7/structure');
    expect(await screen.findByText(ERROR_CODES.INTERNAL_ERROR.message)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Hierarchy is published.')).toBeVisible();
  });

  test('a project that is gone shows Project not found', async () => {
    answerStructure(() => errorResponse(ERROR_CODES.NOT_FOUND));
    open('/projects/7/structure');
    expect(await screen.findByRole('heading', { name: 'Project not found' })).toBeVisible();
  });

  test('while loading: a spinner in the card', async () => {
    let release;
    answerStructure(
      () =>
        new Promise((resolve) => {
          release = () => resolve(HttpResponse.json({ success: true, data: makeStructure() }));
        }),
    );
    open('/projects/7/structure');
    expect(await screen.findByText('Loading project structure…')).toBeInTheDocument();
    release();
    expect(await screen.findByText('Hierarchy is published.')).toBeVisible();
  });
});

describe('the editor', () => {
  test('a draft: row buttons, Add Level 1, and the bar; leaving goes to the Dashboard', async () => {
    answerStructure(draft(makeStructure().items));
    open('/projects/7/structure/edit');
    await screen.findByRole('heading', { level: 2, name: 'Create Project Structure' });
    expect(within(card()).getByRole('button', { name: 'Add Level 1' })).toBeVisible();
    expect(within(card()).getByRole('button', { name: 'Edit Tower A' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish Structure' })).toBeEnabled();
    for (const name of ['Back to the dashboard', 'Back', 'Save as draft']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/projects/7/dashboard');
    }
    await userEvent.click(screen.getByRole('link', { name: 'Save as draft' }));
    expect(
      await screen.findByRole('heading', { name: 'Start With Project Structure' }),
    ).toBeVisible();
  });

  test('a published structure: leaving goes back to the structure page', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure/edit');
    await screen.findByRole('heading', { level: 2, name: 'Create Project Structure' });
    await screen.findByText('Tower A');
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/projects/7/structure',
    );
    await userEvent.click(screen.getByRole('link', { name: 'Back to the structure' }));
    expect(await screen.findByText('Hierarchy is published.')).toBeVisible();
  });

  test('a user who cannot manage is sent to the structure page', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure/edit', ['projects.view']);
    expect(await screen.findByText('Hierarchy is published.')).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'Create Project Structure' }),
    ).not.toBeInTheDocument();
  });

  test('a load that fails shows the reason with Try again', async () => {
    answerStructure(() => errorResponse(ERROR_CODES.INTERNAL_ERROR), draft());
    open('/projects/7/structure/edit');
    expect(await screen.findByText(ERROR_CODES.INTERNAL_ERROR.message)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await within(card()).findByRole('button', { name: 'Add Level' })).toBeVisible();
  });
});

describe('publishing', () => {
  /** Answers POST .../publish; returns how many were sent. */
  function answerPublish(respond) {
    const sent = [];
    server.use(
      http.post(apiUrl('/projects/:id/structure/publish'), ({ params }) => {
        sent.push(Number(params.id));
        return respond();
      }),
    );
    return sent;
  }
  const openPublish = async () => {
    open('/projects/7/structure/edit');
    await screen.findByRole('heading', { level: 2, name: 'Create Project Structure' });
    await userEvent.click(await screen.findByRole('button', { name: 'Publish Structure' }));
    return screen.getByRole('dialog', { name: 'Publish the structure?' });
  };

  test('asks first; Cancel publishes nothing', async () => {
    answerStructure(draft(makeStructure().items));
    const sent = answerPublish(() => HttpResponse.json({ success: true, data: makeStructure() }));
    const dialog = await openPublish();
    expect(dialog).toHaveTextContent(
      'Everyone who can view this project will see it. You can still change it after publishing.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  test('Publish: the published page with "Structure published."', async () => {
    answerStructure(draft(makeStructure().items), makeStructure());
    const sent = answerPublish(() => HttpResponse.json({ success: true, data: makeStructure() }));
    const dialog = await openPublish();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Structure published.')).toBeVisible();
    expect(screen.getByText('Structure published.')).toHaveAttribute('role', 'status');
    expect(sent).toEqual([7]);
    expect(screen.getByText('Hierarchy is published.')).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Project Structure' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('without items: the shared publishEmpty message stays in the dialog', async () => {
    answerStructure(draft());
    answerPublish(() => errorResponse({ ...ERROR_CODES.CONFLICT, message: m.publishEmpty }));
    const dialog = await openPublish();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));
    expect(await within(dialog).findByText(m.publishEmpty)).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Create Project Structure' }),
    ).toBeVisible();
  });

  test('the structure page without coming from Publish has no message', async () => {
    answerStructure(makeStructure());
    open('/projects/7/structure');
    await screen.findByText('Hierarchy is published.');
    expect(screen.queryByText('Structure published.')).not.toBeInTheDocument();
  });
});
