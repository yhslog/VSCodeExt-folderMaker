import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData/**',
        'src/extension.ts', // VS Code extension entry point - tested via F5
        'src/test/**'
      ]
    },
    include: ['src/**/*.{test,spec}.ts'],
    exclude: ['node_modules', 'dist']
  },
  resolve: {
    alias: {
      // The real `vscode` module only exists inside the extension host.
      vscode: path.resolve(import.meta.dirname, './src/test/vscode.ts')
    }
  }
});
