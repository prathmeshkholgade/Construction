// Columns, checks and reasons: docs/modules/project-structure/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'structure_item_specifications',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        structure_item_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        position: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
        name: { type: Sequelize.STRING(60), allowNull: false },
        value: { type: Sequelize.STRING(100), allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    // With chk_structure_item_specifications_position, at most 20 per item (DEC-038).
    await queryInterface.addIndex('structure_item_specifications', {
      name: 'uq_structure_item_specifications_structure_item_id_position',
      unique: true,
      fields: ['structure_item_id', 'position'],
    });
    await queryInterface.addIndex('structure_item_specifications', {
      name: 'uq_structure_item_specifications_structure_item_id_name',
      unique: true,
      fields: ['structure_item_id', 'name'],
    });
    // A specification is part of its item: it goes when the item goes.
    await queryInterface.addConstraint('structure_item_specifications', {
      type: 'foreign key',
      name: 'fk_structure_item_specifications_structure_items',
      fields: ['structure_item_id'],
      references: { table: 'structure_items', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('structure_item_specifications', {
      type: 'check',
      name: 'chk_structure_item_specifications_position',
      fields: ['position'],
      where: Sequelize.literal('position BETWEEN 1 AND 20'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('structure_item_specifications');
  },
};
