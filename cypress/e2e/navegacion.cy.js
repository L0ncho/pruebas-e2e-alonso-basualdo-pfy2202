// Rutas abiertas directamente en la barra de direcciones, recarga y botón Volver en el navegador
// real, con el build servido por vite preview. La prioridad del 404 sobre las fallas simuladas
// se prueba en Jest

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

function verificarDestinoNoEncontrado(idTexto) {
  cy.findByRole('heading', { level: 1, name: 'Destino no encontrado' }).should('be.visible')
  cy.findByRole('alert').within(() => {
    cy.findByText('No encontrado').should('be.visible')
    cy.findByText(`No existe un destino con el id «${idTexto}».`).should('be.visible')
    cy.findByRole('link', { name: 'Ver todos los destinos' }).should('be.visible')
    // Reintentar no arregla un destino que no existe
    cy.findByRole('button', { name: 'Reintentar' }).should('not.exist')
  })
}

describe('Rutas y navegación', () => {
  it('muestra destino no encontrado para un id inexistente o inválido, sin Reintentar', () => {
    // Inexistente: la API GraphQL responde NOT_FOUND
    cy.visit('/destinos/999')
    verificarDestinoNoEncontrado('999')

    // Inválido: no se consulta la API y se informa igual
    cy.visit('/destinos/abc')
    verificarDestinoNoEncontrado('abc')
  })

  it('muestra la página no encontrada y vuelve al inicio', () => {
    cy.visit('/cualquier-ruta')
    cy.findByRole('heading', { level: 1, name: 'Página no encontrada' }).should('be.visible')

    cy.findByRole('link', { name: 'Ir al inicio' }).click()

    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a AirFly' }).should('be.visible')
    cy.location('pathname').should('eq', BASE)
  })

  it('carga un destino al entrar directo y al recargar, y Volver lleva al listado', () => {
    cy.visit('/destinos/1')
    cy.findByRole('heading', { level: 1, name: 'San Pedro de Atacama' }).should('be.visible')

    cy.reload()
    cy.findByRole('heading', { level: 1, name: 'San Pedro de Atacama' }).should('be.visible')

    // Sin historial dentro del sitio, Volver usa la ruta de respaldo (el listado)
    cy.findByRole('button', { name: 'Volver' }).click()

    cy.findByRole('heading', { level: 1, name: 'Destinos' }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}destinos`)
  })
})
