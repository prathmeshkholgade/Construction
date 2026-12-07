import { PROJECT_STRUCTURE_LIMITS } from '@construction/shared';
import { DataTypes } from 'sequelize';

const { specification } = PROJECT_STRUCTURE_LIMITS;

export function defineStructureItemSpecification(sequelize) {
  const StructureItemSpecification = sequelize.define(
    'StructureItemSpecification',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      structureItemId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // 1 to 20: with the unique key below, the database refuses a 21st (DEC-038).
      position: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
      name: { type: DataTypes.STRING(specification.name), allowNull: false },
      value: { type: DataTypes.STRING(specification.value), allowNull: false },
    },
    {
      tableName: 'structure_item_specifications',
      indexes: [
        {
          name: 'uq_structure_item_specifications_structure_item_id_position',
          unique: true,
          fields: ['structure_item_id', 'position'],
        },
        {
          name: 'uq_structure_item_specifications_structure_item_id_name',
          unique: true,
          fields: ['structure_item_id', 'name'],
        },
      ],
    },
  );

  StructureItemSpecification.associate = (models) => {
    StructureItemSpecification.belongsTo(models.StructureItem, {
      as: 'item',
      foreignKey: 'structureItemId',
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
  };

  return StructureItemSpecification;
}
