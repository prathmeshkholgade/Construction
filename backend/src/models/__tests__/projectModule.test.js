import {
  createAssignedPerson,
  createMilestone,
  createOrganization,
  createPartner,
  createPartnerContact,
  createProject,
  createProjectPartner,
  createUser,
} from '../../test/factories.js';
import {
  AssignedPerson,
  Milestone,
  Partner,
  PartnerContact,
  Project,
  sequelize,
} from '../index.js';

// Database rules of the project module (docs/modules/project/db.md). Every test runs in one
// transaction that is rolled back, so nothing is left behind.
let t;
beforeEach(async () => {
  t = await sequelize.transaction();
});
afterEach(() => t.rollback());
afterAll(() => sequelize.close());

const UNIQUE = { name: 'SequelizeUniqueConstraintError' };
const FOREIGN_KEY = { name: 'SequelizeForeignKeyConstraintError' };
const mysqlError = (code, text = '') => ({
  parent: expect.objectContaining({ code, sqlMessage: expect.stringContaining(text) }),
});
const check = (constraint) => mysqlError('ER_CHECK_CONSTRAINT_VIOLATED', constraint);
const missingParent = (constraint) => mysqlError('ER_NO_REFERENCED_ROW_2', constraint);
const duplicate = (key) => mysqlError('ER_DUP_ENTRY', key);
const sql = (query, replacements) => sequelize.query(query, { replacements, transaction: t });

async function createOrganizationWithProject() {
  const owner = await createUser(t);
  const organization = await createOrganization(t, owner);
  const project = await createProject(t, organization, owner);
  return { owner, organization, project };
}

describe('projects (new columns)', () => {
  test('a new project is in the planning stage, has no gates, client or manager', async () => {
    const { project } = await createOrganizationWithProject();
    await project.reload({ transaction: t });
    expect(project).toMatchObject({
      executionStage: 'planning',
      lastGateNumber: 0,
      clientName: null,
      projectManagerName: null,
    });
  });

  test('the gate counter cannot be NULL', async () => {
    const { project } = await createOrganizationWithProject();
    await expect(
      sql('UPDATE projects SET last_gate_number = NULL WHERE id = :id', { id: project.id }),
    ).rejects.toMatchObject(mysqlError('ER_BAD_NULL_ERROR', 'last_gate_number'));
  });
});

describe('partners', () => {
  // The service's rule "never without a primary contact" is tested with the partner API (stage 5).
  test('the creating sequence (partner, contact, pointer) is accepted by the keys', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    const saved = await Partner.findByPk(partner.id, {
      include: ['primaryContact', 'contacts'],
      transaction: t,
    });
    expect(saved.primaryContact.partnerId).toBe(partner.id);
    expect(saved.contacts).toHaveLength(1);
  });

  test('the primary contact cannot be a contact of another partner', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const first = await createPartner(t, organization, owner, { codeNumber: 1 });
    const second = await createPartner(t, organization, owner, { codeNumber: 2 });
    await expect(
      first.update({ primaryContactId: second.primaryContactId }, { transaction: t }),
    ).rejects.toMatchObject(missingParent('fk_partners_partner_contacts'));
  });

  test('the primary contact can be switched to another contact of the same partner', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    const second = await createPartnerContact(t, partner);
    await partner.update({ primaryContactId: second.id }, { transaction: t });
    await partner.reload({ transaction: t });
    expect(partner.primaryContactId).toBe(second.id);
  });

  test('the database would accept a NULL pointer after creation, so services must not', async () => {
    // Pins the gap that the service and the Joi rule close (db.md, rule 2).
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    await sql('UPDATE partners SET primary_contact_id = NULL WHERE id = :id', { id: partner.id });
    await partner.reload({ transaction: t });
    expect(partner.primaryContactId).toBeNull();
  });

  test('a code number is unique inside its organization only', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const other = await createOrganization(t, owner);
    await createPartner(t, organization, owner);
    await createPartner(t, other, owner);
    await expect(createPartner(t, organization, owner)).rejects.toMatchObject(
      duplicate('uq_partners_organization_id_code_number'),
    );
  });

  test('a name is unique inside its organization, ignoring case and accents', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const other = await createOrganization(t, owner);
    await createPartner(t, organization, owner, { name: 'Apex Builders' });
    await createPartner(t, other, owner, { name: 'Apex Builders' });
    await expect(
      createPartner(t, organization, owner, { codeNumber: 2, name: 'APEX BUILDERS' }),
    ).rejects.toMatchObject(duplicate('uq_partners_organization_id_name'));
    await expect(
      createPartner(t, organization, owner, { codeNumber: 3, name: 'Apéx Builders' }),
    ).rejects.toMatchObject(duplicate('uq_partners_organization_id_name'));
  });

  test.each([[{ phoneCountry: 'IN' }], [{ phoneNumber: '9876543210' }]])(
    'chk_partners_phone refuses half a phone %o',
    async (overrides) => {
      const { owner, organization } = await createOrganizationWithProject();
      await expect(createPartner(t, organization, owner, overrides)).rejects.toMatchObject(
        check('chk_partners_phone'),
      );
    },
  );

  test('a partner with a contact cannot be deleted', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    await expect(partner.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('an organization or a creator with a partner cannot be deleted', async () => {
    const owner = await createUser(t);
    const organization = await createOrganization(t, owner);
    const creator = await createUser(t);
    await createPartner(t, organization, creator);
    await expect(organization.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
    await expect(creator.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('partner contacts', () => {
  test('an email is unique inside its partner only, whatever its case', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const first = await createPartner(t, organization, owner, { codeNumber: 1 });
    const second = await createPartner(t, organization, owner, { codeNumber: 2 });
    await createPartnerContact(t, first, { email: 'site@partner.test' });
    await createPartnerContact(t, second, { email: 'site@partner.test' });
    await expect(
      createPartnerContact(t, first, { email: 'SITE@partner.test' }),
    ).rejects.toMatchObject(duplicate('uq_partner_contacts_partner_id_email'));
  });

  test('chk_partner_contacts_phone refuses half a phone', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    await expect(createPartnerContact(t, partner, { phoneCountry: 'IN' })).rejects.toMatchObject(
      check('chk_partner_contacts_phone'),
    );
  });

  test('the primary contact cannot be deleted', async () => {
    const { owner, organization } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    const contact = await PartnerContact.findByPk(partner.primaryContactId, { transaction: t });
    await expect(contact.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('project partners', () => {
  test('a new project partner is active, and a partner is on a project only once', async () => {
    const { owner, organization, project } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    const projectPartner = await createProjectPartner(t, project, partner);
    await projectPartner.reload({ transaction: t });
    expect(projectPartner.status).toBe('active');
    await expect(createProjectPartner(t, project, partner)).rejects.toMatchObject(UNIQUE);
  });

  test('a partner of another organization cannot join the project', async () => {
    const { owner, project } = await createOrganizationWithProject();
    const otherOrganization = await createOrganization(t, owner);
    const partner = await createPartner(t, otherOrganization, owner);
    // Copied organization is the project's: the partner side of the key refuses it.
    await expect(createProjectPartner(t, project, partner)).rejects.toMatchObject(
      missingParent('fk_project_partners_partners'),
    );
    // Copied organization is the partner's: the project side refuses it.
    await expect(
      createProjectPartner(t, project, partner, { organizationId: otherOrganization.id }),
    ).rejects.toMatchObject(missingParent('fk_project_partners_projects'));
  });

  test('a project with a partner or a milestone cannot be deleted', async () => {
    const { owner, organization, project } = await createOrganizationWithProject();
    await createProjectPartner(t, project, await createPartner(t, organization, owner));
    await expect(project.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);

    const second = await createProject(t, organization, owner, { codeNumber: 2 });
    await createMilestone(t, second);
    await expect(second.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });
});

describe('assigned people', () => {
  async function createProjectPartnerWithContact() {
    const { owner, organization, project } = await createOrganizationWithProject();
    const partner = await createPartner(t, organization, owner);
    const projectPartner = await createProjectPartner(t, project, partner);
    const contact = await PartnerContact.findByPk(partner.primaryContactId, { transaction: t });
    return { owner, organization, project, partner, projectPartner, contact };
  }

  test('a new assigned person is active, without a project role, and assigned once', async () => {
    const { projectPartner, contact } = await createProjectPartnerWithContact();
    const person = await createAssignedPerson(t, projectPartner, contact);
    await person.reload({ transaction: t });
    expect(person).toMatchObject({ status: 'active', projectRole: null });
    await expect(createAssignedPerson(t, projectPartner, contact)).rejects.toMatchObject(UNIQUE);
  });

  test('a contact of another partner cannot be assigned', async () => {
    const { owner, organization, projectPartner } = await createProjectPartnerWithContact();
    const otherPartner = await createPartner(t, organization, owner, { codeNumber: 2 });
    const stranger = await createPartnerContact(t, otherPartner);
    // Copied partner is the project partner's: the contact side refuses it.
    await expect(createAssignedPerson(t, projectPartner, stranger)).rejects.toMatchObject(
      missingParent('fk_assigned_people_partner_contacts'),
    );
    // Copied partner is the contact's: the project partner side refuses it.
    await expect(
      createAssignedPerson(t, projectPartner, stranger, { partnerId: otherPartner.id }),
    ).rejects.toMatchObject(missingParent('fk_assigned_people_project_partners'));
  });

  test('an assigned contact or its project partner cannot be deleted', async () => {
    const { partner, projectPartner } = await createProjectPartnerWithContact();
    const contact = await createPartnerContact(t, partner);
    await createAssignedPerson(t, projectPartner, contact);
    await expect(contact.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
    await expect(projectPartner.destroy({ transaction: t })).rejects.toMatchObject(FOREIGN_KEY);
  });

  test('a project loads its partners, their contacts and assigned people', async () => {
    const { project, projectPartner, contact } = await createProjectPartnerWithContact();
    await createAssignedPerson(t, projectPartner, contact, { projectRole: 'Site Engineer' });
    const loaded = await Project.findByPk(project.id, {
      include: [
        {
          association: 'projectPartners',
          include: [
            { association: 'partner', include: ['primaryContact'] },
            { association: 'assignedPeople', include: ['contact'] },
          ],
        },
      ],
      transaction: t,
    });
    const [loadedPartner] = loaded.projectPartners;
    expect(loadedPartner.partner.primaryContact.id).toBe(contact.id);
    expect(loadedPartner.assignedPeople[0].contact.id).toBe(contact.id);
    expect(loadedPartner.assignedPeople[0].projectRole).toBe('Site Engineer');
    const assignments = await AssignedPerson.count({
      where: { partnerContactId: contact.id },
      transaction: t,
    });
    expect(assignments).toBe(1);
  });
});

describe('milestones', () => {
  test('a new milestone is not a critical path gate', async () => {
    const { project } = await createOrganizationWithProject();
    const milestone = await createMilestone(t, project);
    await milestone.reload({ transaction: t });
    expect(milestone.criticalPathGate).toBe(false);
  });

  test('a gate number is unique inside its project only', async () => {
    const { owner, organization, project } = await createOrganizationWithProject();
    const second = await createProject(t, organization, owner, { codeNumber: 2 });
    await createMilestone(t, project);
    await createMilestone(t, second);
    await expect(createMilestone(t, project)).rejects.toMatchObject(UNIQUE);
  });

  test.each([[{ status: 'completed' }], [{ status: 'in_progress', actualDate: '2027-03-01' }]])(
    'chk_milestones_actual_date refuses %o',
    async (overrides) => {
      const { project } = await createOrganizationWithProject();
      await expect(createMilestone(t, project, overrides)).rejects.toMatchObject(
        check('chk_milestones_actual_date'),
      );
    },
  );

  test('a completed milestone has its actual date, and a milestone can be deleted', async () => {
    const { project } = await createOrganizationWithProject();
    const milestone = await createMilestone(t, project, {
      status: 'completed',
      actualDate: '2027-02-27',
    });
    await milestone.destroy({ transaction: t });
    expect(await Milestone.count({ where: { projectId: project.id }, transaction: t })).toBe(0);
  });

  test('the status has no declared default; MySQL falls back to the first value', async () => {
    // A NOT NULL ENUM takes its first value when left out, even in strict mode, so the required
    // rule lives in the shared Joi schema (db.md, "milestones").
    const { project } = await createOrganizationWithProject();
    const [column] = await sql(
      `SELECT column_default AS defaultValue FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'milestones' AND column_name = 'status'`,
    );
    expect(column[0].defaultValue).toBeNull();
    await sql(
      `INSERT INTO milestones (project_id, gate_number, name, planned_date, created_at, updated_at)
       VALUES (:projectId, 1, 'Gate', '2027-03-01', NOW(), NOW())`,
      { projectId: project.id },
    );
    const [milestone] = await Milestone.findAll({
      where: { projectId: project.id },
      transaction: t,
    });
    expect(milestone.status).toBe('upcoming');
  });

  test('a project loads its milestones', async () => {
    const { project } = await createOrganizationWithProject();
    await createMilestone(t, project);
    const loaded = await Project.findByPk(project.id, { include: ['milestones'], transaction: t });
    expect(loaded.milestones).toHaveLength(1);
  });
});
