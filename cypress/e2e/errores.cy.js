// Fallas de la API activadas desde el selector "Simulación de la API" del pie, como lo haría el
// usuario. El Service Worker de MSW responde el 500 o corta la conexión en el navegador real.
// El tiempo límite, la respuesta lenta y los datos incompletos se prueban en Jest.
// No se registra ningún manejador de uncaught:exception: Cypress hace fallar la prueba ante
// cualquier excepción o promesa rechazada sin manejar de la aplicación, así que pasar estas
// pruebas también comprueba que las fallas no producen errores sin capturar

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

// Elige un modo de simulación por su texto visible. El modo se guarda en sessionStorage y aplica
// desde la siguiente petición, sin recargar
function elegirSimulacion(opcion) {
  cy.findByLabelText('Simulación de la API').select(opcion)
  cy.findByRole('option', { name: opcion, selected: true }).should('exist')
}

describe('Fallas de la API simulada', () => {
  it('muestra el error del servidor y se recupera con Reintentar sin salir de la página', () => {
    // Se elige en el inicio, antes de la primera consulta: el listado queda en una caché en memoria
    cy.visit('/')
    elegirSimulacion('Error del servidor (500)')
    cy.findByRole('link', { name: 'Ver destinos' }).click()

    cy.findByRole('alert').within(() => {
      cy.findByText('Error del servidor').should('be.visible')
      cy.findByText('El servidor tuvo un problema. Intenta nuevamente en unos momentos.').should('be.visible')
      cy.findByRole('button', { name: 'Reintentar' }).should('be.visible')
      cy.findByRole('link', { name: 'Volver al inicio' }).should('be.visible')
    })

    elegirSimulacion('Normal')
    cy.findByRole('button', { name: 'Reintentar' }).click()

    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
    cy.findByRole('alert').should('not.exist')
    cy.location('pathname').should('eq', `${BASE}destinos`)
  })

  it('informa la falta de conexión en un destino y permite volver al listado', () => {
    cy.visit('/')
    elegirSimulacion('Sin conexión')
    // Se abre el destino escribiendo su dirección: la página se carga de nuevo y el modo sigue
    // guardado en sessionStorage
    cy.visit('/destinos/5')
    cy.findByRole('option', { name: 'Sin conexión', selected: true }).should('exist')

    cy.findByRole('alert').within(() => {
      cy.findByText('Sin conexión').should('be.visible')
      cy.findByText(
        'No pudimos conectarnos con AirFly. Revisa tu conexión a internet e intenta nuevamente.',
      ).should('be.visible')
      cy.findByRole('button', { name: 'Reintentar' }).should('be.visible')
      cy.findByRole('link', { name: 'Ver todos los destinos' }).should('be.visible')
    })

    // Tras la carga completa no hay listado en caché: se pide al servidor con el modo normal
    elegirSimulacion('Normal')
    cy.findByRole('link', { name: 'Ver todos los destinos' }).click()

    cy.location('pathname').should('eq', `${BASE}destinos`)
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
    cy.findByRole('alert').should('not.exist')
  })
})
