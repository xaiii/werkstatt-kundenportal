import { defineConfig } from 'vitest/config';

// Vite-Konfiguration.
// base: './' sorgt dafür, dass alle Pfade relativ sind. Dadurch läuft die
// fertige Seite sowohl lokal als auch unter https://<name>.github.io/werkstatt-kundenportal/
export default defineConfig({
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
