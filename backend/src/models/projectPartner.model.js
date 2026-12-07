import { PARTNER_ROLES, PROJECT_PARTNER_STATUSES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// Columns and reasons: docs/modules/project/db.md ("project_partners"). organization_id is the copy
// that the composite keys of the migration force to be the project's and the partner's.
export function defineProjectPartner(sequelize) {
  const ProjectPartner = sequelize.define(
    'ProjectPartner',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      organizationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      partnerRole: { type: DataTypes.ENUM(...valuesOf(PARTNER_ROLES)), allowNull: false },
      status: {
        type: DataTypes.ENUM(...valuesOf(PROJECT_PARTNER_STATUSES)),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      tableName: 'project_partners',
      indexes: [
        {
          name: 'uq_project_partners_project_id_partner_id',
          unique: true,
          fields: ['project_id', 'partner_id'],
        },
        {
          name: 'idx_project_partners_project_id_organization_id',
          fields: ['project_id', 'organization_id'],
        },
        {
          name: 'idx_project_partners_partner_id_organization_id',
          fields: ['partner_id', 'organization_id'],
        },
        { name: 'uq_project_partners_id_partner_id', unique: true, fields: ['id', 'partner_id'] },
        // Added by the planning module (its db.md, decision D1): target of fk_sub_activities_project_partners.
        { name: 'uq_project_partners_id_project_id', unique: true, fields: ['id', 'project_id'] },
      ],
    },
  );

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
  ProjectPartner.associate = (models) => {
    ProjectPartner.belongsTo(models.Project, {
      as: 'project',
      foreignKey: 'projectId',
      ...restrict,
    });
    ProjectPartner.belongsTo(models.Partner, {
      as: 'partner',
      foreignKey: 'partnerId',
      ...restrict,
    });
    ProjectPartner.hasMany(models.AssignedPerson, {
      as: 'assignedPeople',
      foreignKey: 'projectPartnerId',
      ...restrict,
    });
  };

  return ProjectPartner;
}
