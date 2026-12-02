// Filtro del listado por región en el navegador real: el filtro vive en la URL (?region=),
// sobrevive a la recarga y no agrega entradas al historial. Las variantes del filtro (región
// desconocida, región sin destinos) se prueban en Jest

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

// Destinos de src/mocks/datos.js según su país (Chile es nacional)
const NACIONALES = ['San Pedro de Atacama', 'Rapa Nui', 'Puerto Natales', 'Valparaíso']
const INTERNACIONALES = ['Cusco', 'Buenos Aires', 'Cancún', 'Madrid']

// Cada opción del filtro es un radio oculto dentro de su label: el usuario hace clic en el texto
function elegirRegion(region) {
  cy.findByText(region).click()
  cy.findByRole('radio', { name: region }).should('be.checked')
}

function verificarDestinosVisibles(nombres) {
  nombres.forEach((nombre) => {
    cy.findByRole('heading', { level: 2, name: nombre }).should('be.visible')
  })
}

describe('Filtro por región', () => {
  it('filtra por región y conserva el filtro en la URL al recargar', () => {
    cy.visit('/destinos')
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')

    elegirRegion('Nacionales')
    cy.findByText('Mostrando 4 de 8 destinos').should('be.visible')
    verificarDestinosVisibles(NACIONALES)
    cy.findByRole('heading', { level: 2, name: 'Cusco' }).should('not.exist')
    cy.location('search').should('eq', '?region=nacionales')

    cy.reload()

    cy.findByText('Mostrando 4 de 8 destinos').should('be.visible')
    cy.findByRole('radio', { name: 'Nacionales' }).should('be.checked')
    verificarDestinosVisibles(NACIONALES)

    elegirRegion('Internacionales')
    cy.findByText('Mostrando 4 de 8 destinos').should('be.visible')
    verificarDestinosVisibles(INTERNACIONALES)
    cy.findByRole('heading', { level: 2, name: 'San Pedro de Atacama' }).should('not.exist')
    cy.location('search').should('eq', '?region=internacionales')

    elegirRegion('Todos')
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')
    verificarDestinosVisibles([...NACIONALES, ...INTERNACIONALES])
    cy.location('search').should('eq', '')
  })

  it('cambiar el filtro no agrega entradas al historial del navegador', () => {
    cy.visit('/')
    cy.findByRole('link', { name: 'Ver destinos' }).click()
    cy.findByText('Mostrando 8 de 8 destinos').should('be.visible')

    elegirRegion('Nacionales')
    cy.location('search').should('eq', '?region=nacionales')
    elegirRegion('Internacionales')
    cy.location('search').should('eq', '?region=internacionales')

    // El filtro reemplaza la entrada actual: Atrás vuelve a la página anterior, no al filtro anterior
    cy.go('back')
    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a AirFly' }).should('be.visible')
    cy.location('pathname').should('eq', BASE)

    // Adelante vuelve al listado con el último filtro elegido
    cy.go('forward')
    cy.findByText('Mostrando 4 de 8 destinos').should('be.visible')
    cy.findByRole('radio', { name: 'Internacionales' }).should('be.checked')
    cy.location('pathname').should('eq', `${BASE}destinos`)
    cy.location('search').should('eq', '?region=internacionales')
  })
})
