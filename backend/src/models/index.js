import { sequelize } from '../config/sequelize.js';
import { defineAssignedPerson } from './assignedPerson.model.js';
import { defineEmailVerificationCode } from './emailVerificationCode.model.js';
import { defineOrganization } from './organization.model.js';
import { defineOrganizationMember } from './organizationMember.model.js';
import { defineMilestone } from './milestone.model.js';
import { definePartner } from './partner.model.js';
import { definePartnerContact } from './partnerContact.model.js';
import { definePasswordReset } from './passwordReset.model.js';
import { definePermission } from './permission.model.js';
import { defineProject } from './project.model.js';
import { defineProjectPartner } from './projectPartner.model.js';
import { defineProjectStructure } from './projectStructure.model.js';
import { defineRefreshToken } from './refreshToken.model.js';
import { defineRole } from './role.model.js';
import { defineRolePermission } from './rolePermission.model.js';
import { defineSession } from './session.model.js';
import { defineStructureItem } from './structureItem.model.js';
import { defineStructureItemSpecification } from './structureItemSpecification.model.js';
import { defineUser } from './user.model.js';
// Planning & Scheduling module
import { defineActivity } from './activity.model.js';
import { defineActivityDependency } from './activityDependency.model.js';
import { defineActivityLocation } from './activityLocation.model.js';
import { defineProjectPlan } from './projectPlan.model.js';
import { defineSubActivity } from './subActivity.model.js';
import { defineSubActivityApproval } from './subActivityApproval.model.js';

// One line per table. Associations are set below, once every model exists.
export const User = defineUser(sequelize);
export const Organization = defineOrganization(sequelize);
export const Role = defineRole(sequelize);
export const Permission = definePermission(sequelize);
export const RolePermission = defineRolePermission(sequelize);
export const OrganizationMember = defineOrganizationMember(sequelize);
export const Session = defineSession(sequelize);
export const RefreshToken = defineRefreshToken(sequelize);
export const EmailVerificationCode = defineEmailVerificationCode(sequelize);
export const PasswordReset = definePasswordReset(sequelize);
export const Project = defineProject(sequelize);
// Project module
export const Partner = definePartner(sequelize);
export const PartnerContact = definePartnerContact(sequelize);
export const ProjectPartner = defineProjectPartner(sequelize);
export const AssignedPerson = defineAssignedPerson(sequelize);
export const Milestone = defineMilestone(sequelize);
// Project Structure module
export const ProjectStructure = defineProjectStructure(sequelize);
export const StructureItem = defineStructureItem(sequelize);
export const StructureItemSpecification = defineStructureItemSpecification(sequelize);
// Planning & Scheduling module
export const ProjectPlan = defineProjectPlan(sequelize);
export const Activity = defineActivity(sequelize);
export const SubActivity = defineSubActivity(sequelize);
export const ActivityLocation = defineActivityLocation(sequelize);
export const ActivityDependency = defineActivityDependency(sequelize);
export const SubActivityApproval = defineSubActivityApproval(sequelize);

for (const model of Object.values(sequelize.models)) model.associate?.(sequelize.models);

export { sequelize };
