import js from '@eslint/js'
import globals from 'globals'
import pluginCypress from 'eslint-plugin-cypress'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // mockServiceWorker.js lo genera "npx msw init public" y no se edita a mano; coverage es el
  // reporte generado por npm run test:coverage
  globalIgnores(['dist', 'coverage', 'public/mockServiceWorker.js']),
  // Reglas recomendadas de JavaScript para todos los archivos
  {
    files: ['**/*.{js,jsx,cjs,mjs}'],
    extends: [js.configs.recommended],
  },
  // Aplicación: corre en el navegador y usa React
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  // Pruebas de Jest y su configuración común: globales de Jest (describe, it, expect, jest...)
  {
    files: ['src/**/*.test.{js,jsx}', 'src/test/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.jest,
    },
  },
  // Pruebas E2E de Cypress: reglas recomendadas del plugin y sus globales (cy, Cypress, expect,
  // los de Mocha y los del navegador)
  {
    files: ['cypress/**/*.js'],
    extends: [pluginCypress.configs.recommended],
  },
  // Archivos de configuración de las herramientas (Vite, ESLint, Jest, Babel, Cypress) y scripts
  // del proyecto (scripts/e2e.js): corren en Node, no en el navegador
  {
    files: ['*.config.{js,cjs,mjs}', 'scripts/**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
])
