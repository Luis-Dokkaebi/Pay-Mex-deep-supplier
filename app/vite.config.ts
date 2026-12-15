/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/lib/**/*.ts'], exclude: ['src/**/*.test.ts'] },
  },
});
