// Numeric limits used by the schemas and the database models. Migrations repeat the column lengths.
export const LIMITS = {
  pagination: { defaultPageSize: 20, maxPageSize: 100 },
  id: { max: 4294967295 }, // INT UNSIGNED
  email: 254,
  phone: { min: 4, max: 14 }, // digits after the dial code
  password: { min: 8, maxBytes: 72 }, // bcrypt ignores everything after 72 bytes
  verificationCode: { length: 6 },
  image: { maxMegabytes: 5 },
  user: { fullName: 100, firstName: 100, lastName: 100, displayName: 100, jobTitle: 100 },
  role: { name: 50 },
  permission: { name: 50 },
  organization: { name: 150, state: 100, city: 100, streetAddress: 255, website: 255 },
  project: {
    name: 150,
    location: 255,
    description: 500,
    maxValue: 9999999999999.99,
    clientName: 150,
    projectManagerName: 100,
  },
  partner: { name: 150, city: 100, registeredAddress: 255 },
  // Most partners the "Choose an organization" list returns for one search.
  availablePartners: { max: 50 },
  partnerContact: { fullName: 100, designation: 100 },
  assignedPerson: { projectRole: 100 },
  milestone: { name: 150, description: 500 },
};
