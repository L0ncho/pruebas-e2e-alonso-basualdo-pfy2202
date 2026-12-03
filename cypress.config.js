import { defineConfig } from 'cypress'

// Pruebas end-to-end contra el build real servido con vite preview (scripts/e2e.js), con la API
// simulada (MSW) funcionando en el navegador como en GitHub Pages.
// baseUrl es la base de vite.config.js servida en 127.0.0.1:4173; scripts/e2e.js toma de aquí el
// host y el puerto en que levanta el servidor antes de abrir Cypress. Se usa 127.0.0.1 y no localhost
// porque localhost puede resolverse a IPv6 (::1) o a IPv4 según el equipo, y el servidor, la
// espera y Cypress deben apuntar a la misma dirección
export default defineConfig({
  // El proyecto no usa Cypress.env() desde el navegador: se desactiva el acceso y así desaparece
  // la advertencia que Cypress muestra en cada ejecución
  allowCypressEnv: false,
  e2e: {
    baseUrl: 'http://127.0.0.1:4173/pruebas-e2e-alonso-basualdo-pfy2202/',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
  },
})
