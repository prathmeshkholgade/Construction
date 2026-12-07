// Columns, checks and reasons: docs/modules/planning/db.md ("activity_locations").
// A sub-activity at one structure item, saved as a whole list of at most 20.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'activity_locations',
      {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        sub_activity_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        project_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // The project's structure. Not named project_structure_id, so the index names stay
        // within MySQL's 64 characters.
        structure_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        structure_item_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        // Copy of the item's level: the only UNIQUE target on structure_items includes it.
        // An item never changes level (DEC-032).
        item_level: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
        position: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      },
      { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
    );
    await queryInterface.addIndex('activity_locations', {
      name: 'uq_activity_locations_sub_activity_id_structure_item_id',
      unique: true,
      fields: ['sub_activity_id', 'structure_item_id'],
    });
    // With chk_activity_locations_position, the database refuses a 21st location.
    await queryInterface.addIndex('activity_locations', {
      name: 'uq_activity_locations_sub_activity_id_position',
      unique: true,
      fields: ['sub_activity_id', 'position'],
    });
    await queryInterface.addIndex('activity_locations', {
      name: 'idx_activity_locations_sub_activity_id_project_id',
      fields: ['sub_activity_id', 'project_id'],
    });
    // Also Project Structure's delete check: how many sub-activities link to a branch (DEC-043).
    await queryInterface.addIndex('activity_locations', {
      name: 'idx_activity_locations_structure_item_id_structure_id_item_level',
      fields: ['structure_item_id', 'structure_id', 'item_level'],
    });
    await queryInterface.addIndex('activity_locations', {
      name: 'idx_activity_locations_structure_id_project_id',
      fields: ['structure_id', 'project_id'],
    });
    // Deleted with its sub-activity.
    await queryInterface.addConstraint('activity_locations', {
      type: 'foreign key',
      name: 'fk_activity_locations_sub_activities',
      fields: ['sub_activity_id', 'project_id'],
      references: { table: 'sub_activities', fields: ['id', 'project_id'] },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    });
    // RESTRICT: a linked structure item cannot be deleted (DEC-043).
    await queryInterface.addConstraint('activity_locations', {
      type: 'foreign key',
      name: 'fk_activity_locations_structure_items',
      fields: ['structure_item_id', 'structure_id', 'item_level'],
      references: { table: 'structure_items', fields: ['id', 'project_structure_id', 'level'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    // Target from 20261207100200 (decision D1): the structure of this project.
    await queryInterface.addConstraint('activity_locations', {
      type: 'foreign key',
      name: 'fk_activity_locations_project_structures',
      fields: ['structure_id', 'project_id'],
      references: { table: 'project_structures', fields: ['id', 'project_id'] },
      onDelete: 'RESTRICT',
      onUpdate: 'RESTRICT',
    });
    await queryInterface.addConstraint('activity_locations', {
      type: 'check',
      name: 'chk_activity_locations_position',
      fields: ['position'],
      where: Sequelize.literal('position BETWEEN 1 AND 20'),
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activity_locations');
  },
};
