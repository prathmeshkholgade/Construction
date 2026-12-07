import {
  createAssignedPerson,
  createMilestone,
  createPartner,
  createPartnerContact,
  createProjectPartner,
} from '../../../backend/src/test/factories.js';
import { checkLook, sizes } from '../../fixtures/checkLook.js';
import { addOwner, openProject, openRowMenu } from '../../fixtures/project.js';
import { expect, test } from '../../fixtures/test.js';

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

test('at 1280 px (the default window) the Organizations row menu opens and View Details works', async ({
  page,
  addUser,
}) => {
  const owner = await addOwner(addUser);
  await addFigmaRows(owner);
  await page.setViewportSize({ width: 1280, height: 720 });
  await openProject(page, owner.user, owner.project);
  await openRowMenu(page, 'Actions for Delta Consultants');
  await expect(page.getByRole('menuitem', { name: 'Deactivate' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'View Details' }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${owner.project.id}/organizations/\\d+$`));
  await expect(page.getByRole('heading', { level: 3, name: 'Delta Consultants' })).toBeVisible();
});
