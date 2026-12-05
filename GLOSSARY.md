# Real Construction

A web app where construction organizations manage projects from setup and planning through site operations, materials and costs to handover.

Domain terms only, no implementation detail. Format: `.claude/skills/domain-modeling/GLOSSARY-FORMAT.md`.

## Brands

**Fyinders**:
The company brand shown on the sign-in and onboarding screens.

**Real Construction**:
This product, and the brand shown inside it after a project is opened.
_Avoid_: Fyinders (for the product itself)

## People and organizations

**User**:
A person with their own login. One user can belong to several organizations.
_Avoid_: Account, employee

**Organization**:
A business or body that runs construction projects in the product and owns its data.
_Avoid_: Company (that is one organization type), workspace, tenant

**Membership**:
The link between one user and one organization, carrying the role the user has there.

**Member**:
The built-in role that can only view projects. For anyone belonging to an organization, say "user with a membership".

**Owner**:
The user who created the organization. Ownership is separate from the role.

**Active organization**:
The organization a user is currently working in.

**Job title**:
A free description of what a user does, such as "Project Director". It grants nothing.
_Avoid_: Role, designation

## Access

**Role**:
A named set of permissions held through a membership, such as Super Administrator.
_Avoid_: Job title

**Permission**:
The right to do one kind of action, such as creating projects.

**Super Administrator**:
The built-in role that can do everything in an organization. Every organization has at least one.

**Onboarding**:
The steps from sign up until the user has an organization: verify email, complete the profile, create the organization.

**Linked identity**:
A Google or Apple sign-in connected to a user.

## Projects

**Project**:
One construction job run by an organization, with a value, a location and planned dates.
_Avoid_: Site, job

**Project code**:
The short identifier of a project inside its organization, such as PRJ-001.

**Active project**:
A project that is not Completed or Cancelled.

**Project value**:
The contract value of a project, in its currency.
_Avoid_: Budget, cost
