import { LIMITS, PARTNER_TYPES, valuesOf } from '@construction/shared';
import { DataTypes } from 'sequelize';

// Columns and reasons: docs/modules/project/db.md ("partners"). The composite keys (primary contact
// of the same partner, same-organization guard) exist only in the migrations.
export function definePartner(sequelize) {
  const Partner = sequelize.define(
    'Partner',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      organizationId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      codeNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // Set from the logged-in user, never from the request body.
      createdByUserId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      // NULL only inside the transaction that creates the partner and its first contact.
      primaryContactId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      name: { type: DataTypes.STRING(LIMITS.partner.name), allowNull: false },
      type: { type: DataTypes.ENUM(...valuesOf(PARTNER_TYPES)), allowNull: false },
      email: { type: DataTypes.STRING(LIMITS.email), allowNull: false },
      phoneCountry: { type: DataTypes.CHAR(2), allowNull: true },
      phoneNumber: { type: DataTypes.STRING(LIMITS.phone.max), allowNull: true },
      city: { type: DataTypes.STRING(LIMITS.partner.city), allowNull: false },
      country: { type: DataTypes.CHAR(2), allowNull: false },
      registeredAddress: {
        type: DataTypes.STRING(LIMITS.partner.registeredAddress),
        allowNull: true,
      },
    },
    {
      tableName: 'partners',
      indexes: [
        {
          name: 'uq_partners_organization_id_code_number',
          unique: true,
          fields: ['organization_id', 'code_number'],
        },
        {
          name: 'uq_partners_organization_id_name',
          unique: true,
          fields: ['organization_id', 'name'],
        },
        { name: 'uq_partners_id_organization_id', unique: true, fields: ['id', 'organization_id'] },
        { name: 'idx_partners_primary_contact_id_id', fields: ['primary_contact_id', 'id'] },
        { name: 'idx_partners_created_by_user_id', fields: ['created_by_user_id'] },
      ],
    },
  );

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
  Partner.associate = (models) => {
    Partner.belongsTo(models.Organization, {
      as: 'organization',
      foreignKey: 'organizationId',
      ...restrict,
    });
    Partner.belongsTo(models.User, { as: 'createdBy', foreignKey: 'createdByUserId', ...restrict });
    Partner.belongsTo(models.PartnerContact, {
      as: 'primaryContact',
      foreignKey: 'primaryContactId',
      ...restrict,
    });
    Partner.hasMany(models.PartnerContact, {
      as: 'contacts',
      foreignKey: 'partnerId',
      ...restrict,
    });
    Partner.hasMany(models.ProjectPartner, {
      as: 'projectPartners',
      foreignKey: 'partnerId',
      ...restrict,
    });
  };

  return Partner;
}
