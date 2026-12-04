# Architecture and Product Decisions

Use one entry per meaningful decision that changes more than one module. Decisions inside one module go in `docs/execution/<module>/decisions/`.

## DEC-NNN: [Decision title]

- Status: Proposed | Accepted | Superseded by DEC-NNN
- Date: YYYY-MM-DD
- Context: [Why this needs deciding]
- Decision: [What we do]
- Alternatives considered: [Option (why not)]
- Consequences/trade-offs: [What this costs or makes harder]

## DEC-001: Project stack

- Status: Accepted
- Date: 2026-12-04
- Context: The setup template has a default stack (Zod, RTK Query, bcryptjs, plain CSS). The developer asked for a different one.
- Decision: The developer chose Node.js with route, controller, service and repository layers, Joi, bcrypt, JWT, Sequelize with sequelize-cli and MySQL; and React with Redux Toolkit, Axios, react-hook-form with reusable Controller components, Tailwind CSS, and the folders services, slices, pages, components, constants and routes. Areas the developer did not mention keep the template default: JavaScript, Express 5, npm workspaces, Vite, React Router, Jest, Playwright, ESLint and Prettier.
- Alternatives considered: Zod and RTK Query (template defaults; the developer asked for Joi and Axios).
- Consequences/trade-offs: Joi makes the browser bundle larger than Zod would. Loading, error and caching state is written by hand in each slice, which RTK Query would have done.
