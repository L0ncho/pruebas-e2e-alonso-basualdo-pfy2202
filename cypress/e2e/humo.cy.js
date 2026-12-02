// Prueba de humo de la configuración E2E: Cypress llega al build servido con vite preview, la base
// del sitio coincide con baseUrl y la API simulada (MSW) responde en el navegador.
// No reemplaza a las pruebas de los flujos

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

describe('Configuración de Cypress', () => {
  it('muestra la página de inicio al visitar la raíz del sitio', () => {
    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a AirFly' }).should('be.visible')
  })

  it('abre una ruta interna dentro de la base del sitio', () => {
    cy.visit('/destinos')
    cy.findByRole('heading', { level: 1, name: 'Destinos' }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}destinos`)
  })

  it('muestra los destinos que entrega la API simulada en el navegador', () => {
    cy.visit('/destinos')
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
  })
})
