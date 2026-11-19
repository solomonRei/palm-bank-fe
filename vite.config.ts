/// <reference types="vitest/config" />
import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { playwright } from '@vitest/browser-playwright'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  server: {
    port: 5173,
    // Every microservice is reached through the same origin, so the backend needs no CORS setup.
    // More specific prefixes come first: the last entry catches the EligibilityService routes.
    proxy: {
      '/api/iam': { target: process.env.IAM_URL ?? 'http://localhost:8081', changeOrigin: true },
      '/api/portfolio': { target: process.env.PORTFOLIO_URL ?? 'http://localhost:8082', changeOrigin: true },
      '/api/alerts': { target: process.env.ALERTS_URL ?? 'http://localhost:8084', changeOrigin: true },
      '/api': { target: process.env.ELIGIBILITY_URL ?? 'http://localhost:8083', changeOrigin: true },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    silent: 'passed-only',
    unstubEnvs: true,
    browser: {
      enabled: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
    coverage: {
      // include: ['src/**/*.{js,jsx,ts,tsx}'], // Uncomment to expand the report to all src/**/* so untested modules appear as 0% coverage.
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
