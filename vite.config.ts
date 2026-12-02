/// <reference types="vitest/config" />
import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { playwright } from '@vitest/browser-playwright'
import { rmSync } from 'node:fs'

function removeMockWorkerFromProduction() {
  return {
    name: 'remove-mock-worker-from-production',
    apply: 'build' as const,
    closeBundle() {
      rmSync(path.resolve(import.meta.dirname, 'dist/mockServiceWorker.js'), {
        force: true,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    removeMockWorkerFromProduction(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[/](react|react-dom|scheduler)[/]/,
            },
            {
              name: 'vendor-tanstack',
              test: /node_modules[/]@tanstack[/]/,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[/](recharts|d3-[^/]+|victory-vendor)[/]/,
            },
            {
              name: 'vendor-i18n',
              test: /node_modules[/](i18next|react-i18next)[/]/,
            },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
  optimizeDeps: {
    include: [
      'zustand',
      'zustand/middleware',
      '@tanstack/react-table',
      'recharts',
      'react-hook-form',
      '@hookform/resolvers/zod',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-collapsible',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-radio-group',
      '@radix-ui/react-select',
      '@radix-ui/react-switch',
      '@radix-ui/react-tooltip',
    ],
  },
  test: {
    silent: 'passed-only',
    unstubEnvs: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'happy-dom',
          include: ['src/**/*.test.ts'],
          exclude: ['src/lib/cookies.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.test.tsx', 'src/lib/cookies.test.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
    coverage: {
      exclude: [
        'src/components/ui/**',
        'src/assets/**',
        'src/tanstack-table.d.ts',
        'src/routeTree.gen.ts',
        'src/test-utils/**',
        'src/routes/**',
      ],
    },
  },
})
