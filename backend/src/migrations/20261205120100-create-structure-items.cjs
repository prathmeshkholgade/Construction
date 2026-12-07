// Columns, checks and reasons: docs/modules/project-structure/db.md
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'structure_items',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        project_structure_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // NULL for level 1. Never changed: an item cannot move to another parent.
        parent_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
        // The sibling group: the parent's id, or 0 for level 1, because a UNIQUE index treats
        // every NULL as different. AUTO_INCREMENT never gives 0.
        scope_id: {
          type: 'INT UNSIGNED GENERATED ALWAYS AS (IFNULL(parent_id, 0)) STORED',
          allowNull: false,
        },
        level: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
        // Half of the key to the parent, which must be exactly one level up.
        parent_level: {
          type: 'TINYINT UNSIGNED GENERATED ALWAYS AS (level - 1) STORED',
          allowNull: false,
        },
        sequence_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        position: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        item_type: { type: Sequelize.STRING(60), allowNull: false },
        name: { type: Sequelize.STRING(60), allowNull: false },
        code: { type: Sequelize.STRING(60), allowNull: false },
        // Highest sequence number ever given to a child of this item. Never lowered (DEC-032).
        last_child_number: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('structure_items', {
      name: 'uq_structure_items_project_structure_id_scope_id_code',
      unique: true,
      fields: ['project_structure_id', 'scope_id', 'code'],
    });
    await queryInterface.addIndex('structure_items', {
      name: 'uq_structure_items_project_structure_id_scope_id_sequence_number',
      unique: true,
      fields: ['project_structure_id', 'scope_id', 'sequence_number'],
    });
    // Not unique: a reorder rewrites several positions in one statement.
    await queryInterface.addIndex('structure_items', {
      name: 'idx_structure_items_project_structure_id_scope_id_position',
      fields: ['project_structure_id', 'scope_id', 'position'],
    });
    // Target of the key to the parent.
    await queryInterface.addIndex('structure_items', {
      name: 'uq_structure_items_id_project_structure_id_level',
      unique: true,
      fields: ['id', 'project_structure_id', 'level'],
    });
    await queryInterface.addIndex('structure_items', {
      name: 'idx_structure_items_parent_id_project_structure_id_parent_level',
      fields: ['parent_id', 'project_structure_id', 'parent_level'],
    });
    await queryInterface.addConstraint('structure_items', {
      type: 'foreign key',
      name: 'fk_structure_items_project_structures',
      fields: ['project_structure_id'],
      references: { table: 'project_structures', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Same structure, exactly one level up. RESTRICT: MySQL refuses CASCADE here, because
    // parent_id and level are base columns of generated columns, and parent_id is in a CHECK.
    // The service deletes a branch deepest level first (DEC-036).
    await queryInterface.addConstraint('structure_items', {
      type: 'foreign key',
      name: 'fk_structure_items_parent',
      fields: ['parent_id', 'project_structure_id', 'parent_level'],
      references: { table: 'structure_items', fields: ['id', 'project_structure_id', 'level'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('structure_items', {
      type: 'check',
      name: 'chk_structure_items_level',
      fields: ['level'],
      where: Sequelize.literal('level BETWEEN 1 AND 3'),
    });
    await queryInterface.addConstraint('structure_items', {
      type: 'check',
      name: 'chk_structure_items_root',
      fields: ['parent_id', 'level'],
      where: Sequelize.literal('(parent_id IS NULL) = (level = 1)'),
    });
    await queryInterface.addConstraint('structure_items', {
      type: 'check',
      name: 'chk_structure_items_sequence_number',
      fields: ['sequence_number'],
      where: Sequelize.literal('sequence_number >= 1'),
    });
    await queryInterface.addConstraint('structure_items', {
      type: 'check',
      name: 'chk_structure_items_position',
      fields: ['position'],
      where: Sequelize.literal('position >= 1'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('structure_items');
  },
};
