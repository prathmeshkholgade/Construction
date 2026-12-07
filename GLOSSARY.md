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

**Client**:
The person or business a project is built for, such as "ABC Enterprise". Shown as "Project Owner".
_Avoid_: Owner, project owner, employer (for this concept)

**Project manager**:
The person named as managing a project. A name only; it grants nothing.
_Avoid_: Project Manager (that is a built-in role, with capitals)

**Execution stage**:
The construction phase a project is in, such as Substructure Works. Separate from the project's status.
_Avoid_: Phase, project status

## Partners

**Partner**:
A firm that an organization works with on its projects, such as a contractor or a consultant. It has no logins and owns no data. Shown as "Organization" in the project screens.
_Avoid_: Organization (for a partner), vendor, firm

**Partner type**:
What kind of firm a partner is, such as Contractor or Consultant.
_Avoid_: Contract type, organization type (that is the type of an organization)

**Project partner**:
A partner working on one project, with its partner role there. It is active or inactive on that project.
_Avoid_: Allocation, assignment (for a partner)

**Partner role**:
What a partner does on one project, such as Architect or Main Contractor. Shown as "Organization role".
_Avoid_: Role (that is a set of permissions)

**Partner contact**:
A person at a partner, without a login.
_Avoid_: Member, user, project member

**Primary contact**:
The one partner contact who represents the partner.

**Assigned person**:
A partner contact working on one project for its partner, with a project role there.
_Avoid_: Member, project member, personnel

**Project role**:
Free text saying what an assigned person does on the project, such as "Site Engineer". It grants nothing.
_Avoid_: Role, job title

**Inactive**:
Said of a project partner or an assigned person that no longer works on the project. It is kept and can be made active again.
_Avoid_: Deleted, removed

## Milestones

**Milestone**:
A contractual gate of a project, with a planned date, such as Foundation Completion. Separate from the tasks that lead to it.
_Avoid_: Task, activity, deadline

**Gate code**:
The short identifier of a milestone inside its project, such as GATE-01.

**Critical path gate**:
A milestone marked as lying on the project's critical path.

## Project structure

**Project structure**:
The breakdown of one project into the places and parts it is built in, as a tree of up to three levels, such as Tower > Floor > Unit. Shown as "WBS".
_Avoid_: Hierarchy, locations, work breakdown (for the tree as a whole)

**Structure item**:
One entry in a project structure, such as Tower A or Floor 01.
_Avoid_: Node, location, level, WBS element

**Level**:
The depth of a structure item: 1 directly under the project, then 2 and 3. The project itself is shown as level 0.
_Avoid_: Tier, layer, item type

**Item type**:
The kind of a structure item, as a singular word such as Tower, Floor or Unit. Shown as "Level Name".
_Avoid_: Level, category

**Item code**:
The short label of a structure item among its siblings, such as FL-01. Shown as "Level prefix".
_Avoid_: Prefix, ID

**Prefix**:
The text that Generate puts before the number of each new item code, such as FL.

**WBS ID**:
The identifier of a project structure or a structure item within its organization, such as WBS-PRJ-001.01.03. It never changes.
_Avoid_: Code, item code

**Specification**:
A free name and value describing one structure item, such as Total Area: 10,000 sq.ft.
_Avoid_: Attribute, property, spec

**Generate**:
Creating many structure items at once from an item type, a prefix, a number format, a starting point and a quantity per level.
_Avoid_: Bulk create, import

**Draft structure**:
A project structure that has not been published. Only users who manage it can see it.

**Published structure**:
A project structure made visible to everyone who can view the project. It can still be changed.
_Avoid_: Locked, baselined

## Planning

**Plan**:
All the activities of one project, with their sub-activities.
_Avoid_: Schedule (for the stored plan), programme, baseline

**Activity**:
A named group of related work in a plan, such as Project Planning. Its dates come from its sub-activities.
_Avoid_: Task, phase, milestone, work package

**Sub-activity**:
One piece of planned work inside an activity, with planned dates, a responsible organization and its own approval, such as Site Visit.
_Avoid_: Task, child activity, step

**Activity code**:
The permanent identifier of an activity or sub-activity inside its project, such as ACT-003.
_Avoid_: WBS ID, outline number

**Outline number**:
The current position of an activity or sub-activity in the plan, such as 1.3. It changes when the plan is reordered.
_Avoid_: Code, WBS number

**Working day**:
A day on which work is planned: Monday to Saturday.
_Avoid_: Business day

**Duration**:
The number of working days from a sub-activity's planned start to its planned finish, both included.

**Responsible organization**:
The project partner answerable for a sub-activity.
_Avoid_: Contractor, assignee (for a partner)

**Activity location**:
A structure item that a sub-activity is linked to, meaning the work happens there, in the whole item. Shown as "Location".
_Avoid_: Zone, area, structure item (for the link itself)

**Estimated cost**:
The planned cost of a sub-activity, in rupees. An activity's estimated cost is the sum of its sub-activities'.
_Avoid_: Budget, actual cost

**Approval status**:
Where a sub-activity stands in review: Not planned, Pending, Approved or Rejected.
_Avoid_: Status (alone; that is execution status), progress

**Not planned**:
Said of a sub-activity without planned dates or a responsible organization. It cannot be approved yet.
_Avoid_: Draft

**Last editor**:
The user who created a sub-activity or last saved a change to its plan. That user may not approve or reject it.
_Avoid_: Owner, creator

**Execution status**:
Whether the work of a sub-activity has started or finished, such as Not Started. Set by Progress Management, not by planning.
_Avoid_: Approval status

**Dependency**:
A rule that one sub-activity (the successor) is timed against another (the predecessor), with a dependency type and a lag.
_Avoid_: Link, relation, constraint

**Predecessor**:
The sub-activity a dependency starts from.

**Successor**:
The sub-activity a dependency points to.

**Dependency type**:
Which ends of the two sub-activities a dependency ties together: finish to start (FS), start to start (SS), finish to finish (FF) or start to finish (SF).

**Lag**:
The number of working days (Monday to Saturday) added between the two ends of a dependency. A negative lag is a lead.

**Conflict**:
A dependency whose saved dates do not hold, because its predecessor was moved later. It is shown, never fixed automatically. A sub-activity's own save cannot create one: it is refused (DEC-046).
_Avoid_: Violation, error
