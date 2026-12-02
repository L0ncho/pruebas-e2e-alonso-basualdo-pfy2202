// Flujo principal: del inicio al detalle de un destino (REST y GraphQL simulados por el Service
// Worker de MSW), la cotización del viaje y el regreso al listado con el historial del navegador.
// El detalle de la selección (fechas que no calzan, opciones agotadas, noches) se prueba en Jest

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

const TEXTO_SIN_SELECCION = 'Elige un vuelo y un hotel para ver el total estimado.'
// Vuelo de AeroAndes (189.990) y 5 noches del Hotel Desierto Rojo (98.000 por noche), según
// src/mocks/datos.js
const TOTAL_ESTIMADO = '$679.990'

describe('Cotización de un viaje', () => {
  it('cotiza un viaje desde el inicio hasta el total estimado', () => {
    cy.visit('/')
    cy.findByRole('link', { name: 'Ver destinos' }).click()

    cy.findByRole('heading', { level: 1, name: 'Destinos' }).should('be.visible')
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
    cy.findByRole('link', { name: 'Ver vuelos y hoteles de San Pedro de Atacama' }).click()

    cy.findByRole('heading', { level: 1, name: 'San Pedro de Atacama' }).should('be.visible')
    cy.title().should('eq', 'San Pedro de Atacama | AirFly')
    cy.location('pathname').should('eq', `${BASE}destinos/1`)

    cy.findByRole('complementary', { name: 'Tu viaje' }).within(() => {
      cy.findByText(TEXTO_SIN_SELECCION).should('be.visible')
      cy.findByRole('button', { name: 'Limpiar selección' }).should('be.disabled')
    })

    cy.findByRole('radio', { name: /^AeroAndes/ }).check()
    cy.findByRole('radio', { name: /^Hotel Desierto Rojo/ }).check()

    cy.findByRole('complementary', { name: 'Tu viaje' }).within(() => {
      cy.findByText('Total estimado (1 pasajero, 1 habitación)').should('be.visible')
      cy.findByText(TOTAL_ESTIMADO).should('be.visible')
      // Destino nacional: 2 horas de anticipación
      cy.findByText(/llegar al aeropuerto con 2 horas de anticipación/).should('be.visible')
      cy.findByRole('button', { name: 'Limpiar selección' }).click()
    })

    cy.findByRole('complementary', { name: 'Tu viaje' }).within(() => {
      cy.findByText(TEXTO_SIN_SELECCION).should('be.visible')
      cy.findByRole('button', { name: 'Limpiar selección' }).should('be.disabled')
      cy.findByText(TOTAL_ESTIMADO).should('not.exist')
    })
    cy.findByRole('radio', { name: /^AeroAndes/ }).should('not.be.checked')

    // Se llegó al destino desde el listado: Volver regresa con el historial del navegador
    cy.findByRole('button', { name: 'Volver' }).click()

    cy.findByRole('heading', { level: 1, name: 'Destinos' }).should('be.visible')
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
    cy.location('pathname').should('eq', `${BASE}destinos`)
  })
})
