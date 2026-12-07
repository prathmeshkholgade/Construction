import { PROJECT_STRUCTURE_STATUSES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// One per project (docs/modules/project-structure/db.md). The projects table belongs to the
// project module, so only this side of the association is defined here.
export function defineProjectStructure(sequelize) {
  const ProjectStructure = sequelize.define(
    'ProjectStructure',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      status: {
        type: DataTypes.ENUM(...valuesOf(PROJECT_STRUCTURE_STATUSES)),
        allowNull: false,
        defaultValue: 'draft',
      },
      publishedAt: { type: DataTypes.DATE, allowNull: true },
      // Set from the logged-in user, never from the request body.
      publishedByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      // Highest sequence number ever given to a level 1 item. Never lowered (DEC-032).
      lastChildNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'project_structures',
      indexes: [
        { name: 'uq_project_structures_project_id', unique: true, fields: ['project_id'] },
        {
          name: 'idx_project_structures_published_by_user_id',
          fields: ['published_by_user_id'],
        },
        // Added by the planning module (its db.md, decision D1): target of fk_activity_locations_project_structures.
        { name: 'uq_project_structures_id_project_id', unique: true, fields: ['id', 'project_id'] },
      ],
    },
  );

  ProjectStructure.associate = (models) => {
    ProjectStructure.belongsTo(models.Project, {
      as: 'project',
      foreignKey: 'projectId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    ProjectStructure.belongsTo(models.User, {
      as: 'publishedBy',
      foreignKey: 'publishedByUserId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    ProjectStructure.hasMany(models.StructureItem, {
      as: 'items',
      foreignKey: 'projectStructureId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return ProjectStructure;
}
