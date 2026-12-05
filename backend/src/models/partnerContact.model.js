import { LIMITS } from '@construction/shared';
import { DataTypes } from 'sequelize';

// Columns and reasons: docs/modules/project/db.md ("partner_contacts"). A contact has no login.
export function definePartnerContact(sequelize) {
  const PartnerContact = sequelize.define(
    'PartnerContact',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      partnerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      fullName: { type: DataTypes.STRING(LIMITS.partnerContact.fullName), allowNull: false },
      email: { type: DataTypes.STRING(LIMITS.email), allowNull: false },
      phoneCountry: { type: DataTypes.CHAR(2), allowNull: true },
      phoneNumber: { type: DataTypes.STRING(LIMITS.phone.max), allowNull: true },
      designation: { type: DataTypes.STRING(LIMITS.partnerContact.designation), allowNull: true },
    },
    {
      tableName: 'partner_contacts',
      indexes: [
        {
          name: 'uq_partner_contacts_partner_id_email',
          unique: true,
          fields: ['partner_id', 'email'],
        },
        { name: 'uq_partner_contacts_id_partner_id', unique: true, fields: ['id', 'partner_id'] },
      ],
    },
  );

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' };
  PartnerContact.associate = (models) => {
    PartnerContact.belongsTo(models.Partner, {
      as: 'partner',
      foreignKey: 'partnerId',
      ...restrict,
    });
    PartnerContact.hasMany(models.AssignedPerson, {
      as: 'assignedPeople',
      foreignKey: 'partnerContactId',
      ...restrict,
    });
  };

  return PartnerContact;
}
