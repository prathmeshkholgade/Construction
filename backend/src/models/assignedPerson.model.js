import { ASSIGNED_PERSON_STATUSES, LIMITS, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// Columns and reasons: docs/modules/project/db.md ("assigned_people"). partner_id is the copy that
// the composite keys of the migration force to be the project partner's and the contact's partner.
export function defineAssignedPerson(sequelize) {
  const AssignedPerson = sequelize.define(
    'AssignedPerson',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectPartnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      partnerContactId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      projectRole: { type: DataTypes.STRING(LIMITS.assignedPerson.projectRole), allowNull: true },
      status: {
        type: DataTypes.ENUM(...valuesOf(ASSIGNED_PERSON_STATUSES)),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      tableName: 'assigned_people',
      indexes: [
        {
          name: 'uq_assigned_people_project_partner_id_partner_contact_id',
          unique: true,
          fields: ['project_partner_id', 'partner_contact_id'],
        },
        {
          name: 'idx_assigned_people_project_partner_id_partner_id',
          fields: ['project_partner_id', 'partner_id'],
        },
        {
          name: 'idx_assigned_people_partner_contact_id_partner_id',
          fields: ['partner_contact_id', 'partner_id'],
        },
        // Added by the planning module (its db.md, decision D1): target of fk_sub_activities_assigned_people.
        {
          name: 'uq_assigned_people_id_project_partner_id',
          unique: true,
          fields: ['id', 'project_partner_id'],
        },
      ],
    },
  );

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
  AssignedPerson.associate = (models) => {
    AssignedPerson.belongsTo(models.ProjectPartner, {
      as: 'projectPartner',
      foreignKey: 'projectPartnerId',
      ...restrict,
    });
    AssignedPerson.belongsTo(models.PartnerContact, {
      as: 'contact',
      foreignKey: 'partnerContactId',
      ...restrict,
    });
  };

  return AssignedPerson;
}
