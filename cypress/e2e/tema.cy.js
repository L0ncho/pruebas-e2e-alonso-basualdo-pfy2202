// Modo oscuro en el navegador real: la elección se guarda en localStorage y el script que
// vite.config.js inserta en el <head> del build la aplica al recargar. La clave y los valores del
// tema se importan de src/utils/tema.js, su única fuente
import { CLAVE_TEMA, TEMAS } from '../../src/utils/tema.js'

function verificarTema(tema) {
  cy.findByRole('button', { name: 'Modo oscuro' }).should(
    'have.attr',
    'aria-pressed',
    String(tema === TEMAS.oscuro),
  )
  cy.document().its('documentElement').should('have.attr', 'data-tema', tema)
}

describe('Tema de la interfaz', () => {
  it('activa el modo oscuro y lo mantiene al recargar y al navegar', () => {
    // Sin una elección guardada, el tema inicial sigue la preferencia del sistema
    // (prefers-color-scheme) y la prueba no partiría igual en todos los equipos. Se guarda "claro"
    // antes de cargar la página para partir siempre del mismo tema
    cy.visit('/', {
      onBeforeLoad(ventana) {
        ventana.localStorage.setItem(CLAVE_TEMA, TEMAS.claro)
      },
    })
    verificarTema(TEMAS.claro)

    cy.findByRole('button', { name: 'Modo oscuro' }).click()
    verificarTema(TEMAS.oscuro)

    cy.reload()
    verificarTema(TEMAS.oscuro)

    cy.findByRole('link', { name: 'Destinos' }).click()
    cy.findByRole('heading', { level: 1, name: 'Destinos' }).should('be.visible')
    verificarTema(TEMAS.oscuro)
  })
})
