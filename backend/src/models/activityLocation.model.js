import { DataTypes } from 'sequelize';

// A sub-activity at one structure item (docs/modules/planning/db.md). All three keys are composite
// and exist only in the migration; the associations below are for includes.
export function defineActivityLocation(sequelize) {
  const ActivityLocation = sequelize.define(
    'ActivityLocation',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      subActivityId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      structureId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      structureItemId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Copy of the item's level, half of the key to structure_items.
      itemLevel: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
      position: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    },
    {
      tableName: 'activity_locations',
      indexes: [
        {
          name: 'uq_activity_locations_sub_activity_id_structure_item_id',
          unique: true,
          fields: ['sub_activity_id', 'structure_item_id'],
        },
        {
          name: 'uq_activity_locations_sub_activity_id_position',
          unique: true,
          fields: ['sub_activity_id', 'position'],
        },
        {
          name: 'idx_activity_locations_sub_activity_id_project_id',
          fields: ['sub_activity_id', 'project_id'],
        },
        {
          name: 'idx_activity_locations_structure_item_id_structure_id_item_level',
          fields: ['structure_item_id', 'structure_id', 'item_level'],
        },
        {
          name: 'idx_activity_locations_structure_id_project_id',
          fields: ['structure_id', 'project_id'],
        },
      ],
    },
  );

  ActivityLocation.associate = (models) => {
    ActivityLocation.belongsTo(models.SubActivity, {
      as: 'subActivity',
      foreignKey: 'subActivityId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    // RESTRICT: a linked structure item cannot be deleted (DEC-043).
    ActivityLocation.belongsTo(models.StructureItem, {
      as: 'structureItem',
      foreignKey: 'structureItemId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    ActivityLocation.belongsTo(models.ProjectStructure, {
      as: 'structure',
      foreignKey: 'structureId',
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
  };

  return ActivityLocation;
}
