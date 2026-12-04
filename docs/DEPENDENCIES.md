# Module Dependency Map

## Shared foundations

Owned by the `integration-owner` agent. Modules keep their edits here small and additive.

- `shared/`: schemas, messages, error codes
- `backend/src/routes/index.js`, `backend/src/models/index.js`
- `frontend/src/app/store.js`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/constants/`
- `frontend/src/components/form/`, `frontend/src/components/ui/`, `frontend/src/styles/tokens.css`
- Migrations: each module adds its own files; nobody edits an existing one

## Integration order

| Module | Depends on | Status |
| ------ | ---------- | ------ |

## Third-party packages added

| Package | Workspace | Why |
| ------- | --------- | --- |
| joi | shared, backend | Validation schemas used by the API and the forms; backend environment check |
| express | backend | HTTP server and routing |
| sequelize, mysql2 | backend | ORM and MySQL driver |
| sequelize-cli | backend | Migrations and seeders |
| jsonwebtoken | backend | Access tokens |
| bcrypt | backend | Password hashing |
| cookie-parser | backend | Reads the refresh token cookie |
| helmet, cors, express-rate-limit | backend | Security headers, allowed origins, request limits |
| multer | backend | File uploads |
| nodemailer | backend | Sends email through SMTP |
| pino, pino-http | backend | Structured logs with secrets removed |
| dotenv | backend | Loads `.env` files |
| supertest, cross-env | backend (dev) | API tests; environment variables in scripts on Windows |
| react, react-dom, react-router | frontend | UI and routing |
| @reduxjs/toolkit, react-redux | frontend | State management |
| axios | frontend | API calls |
| react-hook-form, @hookform/resolvers | frontend | Forms, with Joi as the validator |
| tailwindcss, @tailwindcss/vite | frontend (dev) | Styling |
| vite, @vitejs/plugin-react | frontend (dev) | Dev server and build |
| jest-environment-jsdom, jest-fixed-jsdom, @testing-library/*, identity-obj-proxy | frontend (dev) | Component tests |
| msw (version 2) | frontend (dev) | Fake API in tests |
| @playwright/test | e2e (dev) | Browser tests |
| jest, babel-jest, @babel/* | root (dev) | Test runner and its transform |
| eslint (version 9), eslint-plugin-react, eslint-plugin-react-hooks, eslint-config-prettier, globals | root (dev) | Linting. `eslint-plugin-react` does not support ESLint 10 yet |
| prettier, prettier-plugin-tailwindcss | root (dev) | Formatting and Tailwind class order |
| concurrently | root (dev) | Runs backend and frontend together |
