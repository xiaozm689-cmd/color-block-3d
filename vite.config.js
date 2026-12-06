import { defineConfig } from 'vite';
export default defineConfig({
  base: '/color-block-3d/',
  build: { target: 'es2019', outDir: 'dist', assetsDir: 'assets' }
});