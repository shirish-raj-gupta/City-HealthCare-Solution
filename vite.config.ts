import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => {
  // A machine-wide NODE_ENV=development would otherwise put React's slow development version in the app.
  if (command === 'build') process.env.NODE_ENV = 'production';
  return { plugins: [react(), tailwindcss()], build: { target: 'es2022', chunkSizeWarningLimit: 700 } };
});
