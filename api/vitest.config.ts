import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    setupFiles: ['tests/setup-env.ts'],
    // La base de prueba se resetea una vez por corrida; los archivos corren de a uno
    // para que no se pisen entre sí.
    fileParallelism: false,
    testTimeout: 20000,
  },
});
