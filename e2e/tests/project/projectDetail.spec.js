import {
  createAssignedPerson,
  createMembership,
  createMilestone,
  createOrganization,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { expect, PASSWORD, test } from '../../fixtures/test.js';
import { LoginPage } from '../../pages/auth/Login.page.js';

// The project of the Figma frames "Project detail" (2019:34598 filled, 2019:34387 empty).
const FIGMA_PROJECT = {
  codeNumber: 1,
  name: 'ABC Residential Tower',
  type: 'residential',
  location: 'Bhopal, Madhya Pradesh',
  value: '250000000.00',
  startDate: '2026-10-01',
  expectedCompletionDate: '2028-09-30',
  status: 'in_progress',
  clientName: 'ABC Enterprise',
  projectManagerName: 'Rahul Sharma',
  executionStage: 'substructure_works',
  description:
    'Construction of a multi-storey residential development including residential towers, common facilities, parking, and supporting infrastructure.',
};

async function addOwner(addUser, projectChanges) {
  const user = await addUser({ firstName: 'Marcus', lastName: 'Vance' });
  const organization = await createOrganization(undefined, user);
  const role = await findBuiltInRole(undefined, 'Super Administrator');
  await createMembership(undefined, user, organization, role);
  const project = await createProject(undefined, organization, user, {
    ...FIGMA_PROJECT,
    ...projectChanges,
  });
  return { user, organization, project };
}

/** The three partners and four milestones of the filled frame. */
async function addFigmaRows({ user, organization, project }) {
  const partners = [
    ['ABC Construction', 'contractor', 'main_contractor', 4],
    ['BuildRight', 'subcontractor', 'subcontractor', 2],
    ['Delta Consultants', 'consultant', 'structural_consultant', 2],
  ];
  for (const [i, [name, type, partnerRole, people]] of partners.entries()) {
    const partner = await createPartner(
      undefined,
      organization,
      user,
      { codeNumber: i + 1, name, type },
      { fullName: 'Rahul Sharma', email: `rahulsharma${i}@gmail.com` },
    );
    const projectPartner = await createProjectPartner(undefined, project, partner, {
      partnerRole,
    });
    await createAssignedPerson(undefined, projectPartner, { id: partner.primaryContactId });
    for (let n = 1; n < people; n += 1) {
      const contact = await createPartnerContact(undefined, partner, { fullName: `Person ${n}` });
      await createAssignedPerson(undefined, projectPartner, contact);
    }
  }
  const milestones = [
    [
      'Foundation Completion',
      'Foundation work completed and certified by structural engineer',
      '2026-11-30',
    ],
    [
      'Ground Floor Completion',
      'Ground floor slab and columns completed and inspected',
      '2027-01-15',
    ],
    [
      'Structure Completion',
      'Main building superstructure completed up to roof level',
      '2027-06-30',
    ],
    ['Project Handover', 'Final handover of the completed project to the client', '2028-09-30'],
  ];
  for (const [i, [name, description, plannedDate]] of milestones.entries()) {
    await createMilestone(undefined, project, {
      gateNumber: i + 1,
      name,
      description,
      plannedDate,
      criticalPathGate: true,
    });
  }
  await project.update({ lastGateNumber: milestones.length });
}

async function openProject(page, user, project) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
  await page.goto(`/projects/${project.id}`);
  await expect(
    page.getByRole('heading', { level: 2, name: 'ABC Residential Tower' }),
  ).toBeVisible();
}

test('the filled project page matches Figma at every size', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  await addFigmaRows(owner);
  await openProject(page, owner.user, owner.project);

  await expect(page.getByText('3 assigned partner entities and prime trade firms')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ABC Construction' })).toBeVisible();
  await expect(page.getByText('Showing 4 of 4 milestone checkpoints')).toBeVisible();

  // The countdown changes every day.
  const mask = [page.getByText(/^(in \d+ days?|today|\d+ days? ago)$/)];
  for (const size of sizes(1380)) {
    await checkLook(page, 'project-detail', size, { canScroll: true, mask });
  }
});

test('the empty project page matches Figma at every size', async ({ page, addUser }) => {
  const owner = await addOwner(addUser, { executionStage: 'planning' });
  await openProject(page, owner.user, owner.project);
  await expect(page.getByRole('heading', { name: 'No Organizations Added' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No Milestone Added' })).toBeVisible();
  for (const size of sizes(1269)) {
    await checkLook(page, 'project-detail-empty', size, { canScroll: true });
  }
});
