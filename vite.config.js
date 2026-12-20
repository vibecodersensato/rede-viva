import { defineConfig } from 'vite';

export default defineConfig({
  base: '/rede-viva/',
  build: {
    target: 'es2022',
    outDir: 'dist'
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js']
  }
});
