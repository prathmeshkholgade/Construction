# Project Overview

## Name

Real Construction, by Fyinders.

Fyinders is the brand on the sign-in and onboarding screens. Real Construction is the product (DEC-007).

## Purpose

Real Construction is a web app where construction organizations manage projects from setup and planning through site operations, materials and costs to handover.

## Users and roles

- Super Administrator: everything in the organization
- Administrator: everything except managing Super Administrators and transferring ownership
- Project Manager: views, creates and edits projects; views members
- Member: views projects

Permissions for later modules are added when each module is designed.

## Scope

### In scope

The modules come from the sidebar of the Figma dashboard (`2019:34152`). `auth` is built first; everything else is planned, and its order is not decided.

| Group | Modules |
| ----- | ------- |
| Foundation | Auth (sign up, login, onboarding, roles and permissions) |
| General | Dashboard |
| Project setup | Project, Project Structure, Planning & Scheduling |
| Design & documents | Drawings & Plans, Documents |
| Site operations | Task Management, Progress Management, Inspection & Quality, Violation & NCR, Daily Site Reports, Safety Management |
| Camp & facility | Camp Management, Catering Management |
| Materials & costs | Procurement, Warehouse, Inventory, Cost Management |
| Communication & closure | Communication, RFI, Handover & Closure |
| Administration | Organizations & Users, Roles & Permissions, Audit Trail, Settings |

### Out of scope

- Sharing logins with other Fyinders applications
- Languages other than English

## Constraints

- Deadline: not decided
- Budget: not decided
- Hosting: not decided
- Currency: INR only for now

## Success criteria

Not decided for the whole product. Each module has acceptance criteria in its spec.
