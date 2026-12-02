import { defineConfig, loadEnv } from 'vite';
// Use the environment for a project-path deployment; npm arguments belong to
// individual build tools and must not accidentally be passed to the PWA script.
export default defineConfig(({ mode }) => ({ base: loadEnv(mode, process.cwd(), 'VITE_').VITE_BASE || '/' }));
