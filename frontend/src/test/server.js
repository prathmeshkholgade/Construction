import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const apiUrl = (path) => `http://localhost/api${path}`;

export const server = setupServer(
  http.get(apiUrl('/health'), () =>
    HttpResponse.json({ success: true, data: { status: 'ok', database: 'up' } }),
  ),
  // Many tests end on the project list: by default it is empty.
  http.get(apiUrl('/projects'), () =>
    HttpResponse.json({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, activeCount: 0 },
    }),
  ),
  // Opening or creating a project ends on its dashboard, which loads the project.
  http.get(apiUrl('/projects/:id'), ({ params }) =>
    HttpResponse.json({
      success: true,
      data: { id: Number(params.id), code: 'PRJ-001', name: 'Example Project', status: 'planning' },
    }),
  ),
  // The Project Structure page loads the structure: by default a draft without items.
  http.get(apiUrl('/projects/:id/structure'), ({ params }) =>
    HttpResponse.json({
      success: true,
      data: {
        projectId: Number(params.id),
        projectName: 'Example Project',
        projectCode: 'PRJ-001',
        wbsId: 'WBS-PRJ-001',
        status: 'draft',
        publishedAt: null,
        itemCount: 0,
        levelCount: 0,
        items: [],
      },
    }),
  ),
  // The project page loads its partners and milestones: by default there are none.
  http.get(apiUrl('/projects/:id/partners'), () =>
    HttpResponse.json({ success: true, data: [], meta: { total: 0, activeCount: 0 } }),
  ),
  http.get(apiUrl('/projects/:id/milestones'), () =>
    HttpResponse.json({ success: true, data: [], meta: { total: 0 } }),
  ),
);

/** A response in the API's standard error shape; pass an entry of ERROR_CODES. */
export const errorResponse = ({ code, status, message }, fields) =>
  HttpResponse.json(
    { success: false, error: { code, message, ...(fields && { fields }) } },
    { status },
  );
