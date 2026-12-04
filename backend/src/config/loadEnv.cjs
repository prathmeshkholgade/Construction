// Loads env files once. Real environment variables win, then .env.worktree, then backend/.env.
const path = require('node:path');
const dotenv = require('dotenv');

const backendRoot = path.resolve(__dirname, '../..');
dotenv.config({ path: path.resolve(backendRoot, '../.env.worktree'), quiet: true });
dotenv.config({ path: path.resolve(backendRoot, '.env'), quiet: true });

module.exports = { backendRoot };
