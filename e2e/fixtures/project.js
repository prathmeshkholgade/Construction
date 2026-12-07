import {
  createAssignedPerson,
  createMembership,
  createOrganization,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
  findBuiltInRole,
} from '../../backend/src/test/factories.js';
import { LoginPage } from '../pages/auth/Login.page.js';
import { expect, PASSWORD } from './test.js';

// The project of the Figma frames "Project detail" (2019:34598 filled, 2019:34387 empty).
export const FIGMA_PROJECT = {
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

/** A Super Administrator of a new organization with the Figma project. */
export async function addOwner(addUser, projectChanges) {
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

/** Logs in and opens the project page. */
export async function openProject(page, user, project) {
  const login = new LoginPage(page);
  await login.open();
  await login.logIn(user.email, PASSWORD);
  await expect(page).toHaveURL('/projects');
  await page.goto(`/projects/${project.id}`);
  await expect(
    page.getByRole('heading', { level: 2, name: 'ABC Residential Tower' }),
  ).toBeVisible();
}

/** The organization of Figma 2019:35008 with its four members, the first one primary. */
export async function addFigmaOrganization({ user, organization, project }) {
  const partner = await createPartner(
    undefined,
    organization,
    user,
    {
      name: 'ABC Construction',
      type: 'contractor',
      email: 'contact@abcconstruction.com',
      phoneCountry: 'IN',
      phoneNumber: '7894561238',
      city: 'Mumbai',
      country: 'IN',
    },
    {
      fullName: 'Rahul Sharma',
      email: 'rahul@abcconstruction.com',
      phoneCountry: 'IN',
      phoneNumber: '98765 43210',
      designation: 'Consultant',
    },
  );
  const projectPartner = await createProjectPartner(undefined, project, partner, {
    partnerRole: 'main_contractor',
  });
  await createAssignedPerson(
    undefined,
    projectPartner,
    { id: partner.primaryContactId },
    { projectRole: 'Project Manager' },
  );
  const others = [
    ['Amit Verma', 'amit', 'Site Engineer'],
    ['Priya Singh', 'priya', 'Site Supervisor'],
    ['Vikram Patel', 'vikram', 'Engineer'],
  ];
  for (const [fullName, mail, projectRole] of others) {
    const contact = await createPartnerContact(undefined, partner, {
      fullName,
      email: `${mail}@abcconstruction.com`,
    });
    await createAssignedPerson(undefined, projectPartner, contact, { projectRole });
  }
  return partner;
}

/**
 * Opens a row menu ("⋮"). The button is scrolled into view first and the scroll is let settle:
 * a click in the same frame lets the scroll event arrive after the menu opened, and any scroll
 * closes the menu (RowMenu).
 */
export async function openRowMenu(page, label) {
  const button = page.getByRole('button', { name: label });
  await button.scrollIntoViewIfNeeded();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await button.click();
  await expect(page.getByRole('menu')).toBeVisible();
}
