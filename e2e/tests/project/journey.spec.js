import {
  authMessages,
  milestoneMessages,
  partnerContactMessages,
  partnerMessages,
  projectMessages,
} from '@construction/shared';
import {
  createMembership,
  createPartner,
  findBuiltInRole,
} from '../../../backend/src/test/factories.js';
import {
  addFigmaOrganization,
  addOwner,
  openProject,
  openRowMenu,
} from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

/**
 * PROJ-018: the whole module in one browser session, 1 worker, against the seeded test database.
 * Every form first submits invalid input and shows the shared message on screen (parity).
 */
test('a Super Administrator runs the project journey', async ({ page, addUser }) => {
  test.setTimeout(120_000);
  const owner = await addOwner(addUser);
  const { project } = owner;
  // A partner of the organization that is not on the project yet, for "choose an existing one".
  await createPartner(undefined, owner.organization, owner.user, {
    codeNumber: 1,
    name: 'Delta Consultants',
    type: 'consultant',
  });
  await openProject(page, owner.user, project);
  const save = (name) => page.getByRole('button', { name, exact: true }).click();

  await test.step('edit the project', async () => {
    await page.getByRole('link', { name: 'Edit Project' }).click();
    await page.getByLabel('Project Name').fill('');
    await save('Save Changes');
    await expect(page.getByText(projectMessages.name.required)).toBeVisible();
    await page.getByLabel('Project Name').fill('ABC Residential Tower');
    await page.getByLabel('Location').fill('Indore, Madhya Pradesh');
    await save('Save Changes');
    await expect(page).toHaveURL(`/projects/${project.id}`);
    await expect(page.getByText('Indore, Madhya Pradesh')).toBeVisible();
  });

  await test.step('add a new organization', async () => {
    await page.getByRole('button', { name: '+ Add Organization' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Organization' });
    await dialog.getByRole('link', { name: 'Add a new organization' }).click();
    await expect(
      page.getByRole('heading', { level: 3, name: 'Organization Information' }),
    ).toBeVisible();
    await save('Add Organization');
    await expect(page.getByText(partnerMessages.name.required)).toBeVisible();
    await page.getByLabel('Organization Name').fill('Apex Infra');
    await page.getByLabel('Organization Type').selectOption('contractor');
    await page.getByLabel('Organization Role').selectOption('main_contractor');
    await page.getByLabel('Company Email').fill('contact@apexinfra.test');
    await page.getByLabel('City').fill('Bhopal');
    await page.getByLabel('Full Name').fill('Rajesh Kumar');
    await page.getByLabel('Email Address').fill('rajesh@apexinfra.test');
    await save('Add Organization');
    await expect(page).toHaveURL(`/projects/${project.id}`);
    await expect(page.getByRole('link', { name: 'Apex Infra' })).toBeVisible();
  });

  await test.step('choose an existing organization', async () => {
    await page.getByRole('button', { name: '+ Add Organization' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Organization' });
    await expect(dialog.getByRole('radio', { name: /Delta Consultants/ })).toBeVisible();
    await dialog.getByRole('button', { name: 'Add Organization' }).click();
    await expect(dialog.getByText(partnerMessages.partnerId.invalid)).toBeVisible();
    // The radio is hidden behind its card (PartnerPicker): click the card, as a user does.
    await dialog.getByText('Delta Consultants').click();
    await dialog.getByLabel('Organization Role').selectOption('structural_consultant');
    await dialog.getByRole('button', { name: 'Add Organization' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('link', { name: 'Delta Consultants' })).toBeVisible();
  });

  await test.step('edit the organization', async () => {
    await page.getByRole('link', { name: 'Apex Infra' }).click();
    await page.getByRole('link', { name: 'Edit Organization' }).click();
    await expect(page.getByLabel('Organization Name')).toHaveValue('Apex Infra');
    await page.getByLabel('City').fill('');
    await save('Save Changes');
    await expect(page.getByText(partnerMessages.city.required)).toBeVisible();
    await page.getByLabel('City').fill('Pune');
    await save('Save Changes');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Organization Detail' }),
    ).toBeVisible();
    await expect(page.getByText('Pune, India')).toBeVisible();
  });

  const members = page.locator('section', {
    has: page.getByRole('heading', { name: 'Project Members' }),
  });

  await test.step('add a member', async () => {
    await page.getByRole('button', { name: 'Add Member' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Member' });
    await expect(dialog.getByText(/Enter a new person/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Add Member' }).click();
    await expect(dialog.getByText(partnerContactMessages.fullName.required)).toBeVisible();
    await expect(dialog.getByText(authMessages.email.required)).toBeVisible();
    await dialog.getByLabel('Full Name').fill('Neha Joshi');
    await dialog.getByLabel('Email Address').fill('neha@apexinfra.test');
    await dialog.getByLabel('Project Role').fill('Architect');
    await dialog.getByRole('button', { name: 'Add Member' }).click();
    await expect(dialog).toBeHidden();
    await expect(members.getByRole('row', { name: /Neha Joshi/ })).toContainText('Architect');
  });

  await test.step('edit the member', async () => {
    await openRowMenu(page, 'Actions for Neha Joshi');
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit Member' });
    await dialog.getByLabel('Project Role').fill('');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog.getByText(partnerContactMessages.projectRole.required)).toBeVisible();
    await dialog.getByLabel('Project Role').fill('Lead Architect');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toBeHidden();
    await expect(members.getByRole('row', { name: /Neha Joshi/ })).toContainText('Lead Architect');
  });

  await test.step('deactivate the organization on this project', async () => {
    await page.getByRole('button', { name: 'Deactivate', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Deactivate Apex Infra?' })
      .getByRole('button', { name: 'Deactivate' })
      .click();
    await expect(page.getByRole('button', { name: 'Activate', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add Member' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Back to project' }).click();
    const row = page.getByRole('row', { name: /Apex Infra/ });
    await expect(row.getByText('INACTIVE')).toBeVisible();
  });

  const milestones = page.locator('section', {
    has: page.getByRole('heading', { level: 3, name: 'Milestone' }),
  });

  await test.step('add a milestone', async () => {
    await page.getByRole('button', { name: '+ Add Milestone' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Milestone' });
    await dialog.getByRole('button', { name: 'Add Milestone' }).click();
    await expect(dialog.getByText(milestoneMessages.name.required)).toBeVisible();
    await dialog.getByLabel('Milestone Name').fill('Foundation Completion');
    await dialog.getByLabel('Planned Start').fill('2999-11-30');
    await dialog.getByRole('button', { name: 'Add Milestone' }).click();
    await expect(dialog).toBeHidden();
    await expect(milestones.getByRole('row', { name: /Foundation Completion/ })).toContainText(
      'GATE-01',
    );
  });

  await test.step('edit the milestone', async () => {
    await openRowMenu(page, 'Actions for Foundation Completion');
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit Milestone' });
    await dialog.getByLabel('Milestone Name').fill('');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog.getByText(milestoneMessages.name.required)).toBeVisible();
    await dialog.getByLabel('Milestone Name').fill('Raft Foundation');
    await dialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(dialog).toBeHidden();
    await expect(milestones.getByRole('row', { name: /Raft Foundation/ })).toContainText('GATE-01');
  });

  await test.step('delete the milestone', async () => {
    await openRowMenu(page, 'Actions for Raft Foundation');
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page
      .getByRole('dialog', { name: 'Delete Raft Foundation (GATE-01)?' })
      .getByRole('button', { name: 'Delete' })
      .click();
    await expect(page.getByRole('heading', { name: 'No Milestone Added' })).toBeVisible();
  });
});

test('a Member sees the project but none of the change buttons', async ({ page, addUser }) => {
  const owner = await addOwner(addUser);
  const partner = await addFigmaOrganization(owner);
  const member = await addUser({ firstName: 'Priya', lastName: 'Nair' });
  const role = await findBuiltInRole(undefined, 'Member');
  await createMembership(undefined, member, owner.organization, role);
  await openProject(page, member, owner.project);

  await expect(page.getByRole('link', { name: 'ABC Construction' })).toBeVisible();
  for (const name of [/Add Organization/, /Add Milestone/]) {
    await expect(page.getByRole('button', { name })).toHaveCount(0);
  }
  await expect(page.getByRole('link', { name: 'Edit Project' })).toHaveCount(0);
  // The partner row menu keeps only View Details.
  await openRowMenu(page, 'Actions for ABC Construction');
  await expect(page.getByRole('menuitem')).toHaveText(['View Details']);
  await page.getByRole('menuitem', { name: 'View Details' }).click();

  await expect(page).toHaveURL(`/projects/${owner.project.id}/organizations/${partner.id}`);
  await expect(page.getByRole('heading', { level: 3, name: 'Project Members' })).toBeVisible();
  for (const name of ['Edit Organization']) {
    await expect(page.getByRole('link', { name })).toHaveCount(0);
  }
  for (const name of ['Deactivate', 'Add Member', /^Actions for/]) {
    await expect(page.getByRole('button', { name })).toHaveCount(0);
  }
});
