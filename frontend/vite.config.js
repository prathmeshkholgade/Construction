import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(() => {
  // Reads the root .env.worktree when it exists; real environment variables win.
  const env = loadEnv('worktree', repoRoot, ['WEB_PORT', 'API_PROXY_TARGET']);
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: Number(env.WEB_PORT || 5173),
      strictPort: true,
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:5000' },
    },
  };
});
