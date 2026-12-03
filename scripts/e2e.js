// Pruebas E2E contra el build: sirve dist/ con vite preview y ejecuta Cypress.
//   node scripts/e2e.js run    pruebas sin interfaz (npm run test:e2e, también en CI)
//   node scripts/e2e.js open   panel interactivo de Cypress (npm run cypress:open)
// Requiere el build previo (npm run build), que ambos scripts de package.json ejecutan antes.
//
// El servidor se levanta con la API de Vite dentro de este proceso y se cierra con close() cuando
// Cypress termina por sí solo. Así no hay que matar ningún proceso: con start-server-and-test, en
// Windows el cierre usa taskkill y la herramienta solo reconoce el aviso "proceso no encontrado" en
// inglés o alemán; en un Windows en español lo tomaba como un error y terminaba con código 1 aunque
// todas las pruebas pasaran.
//
// Cypress corre como proceso hijo con su CLI (cypress run / cypress open), no con su API de
// módulo: en Windows la API conecta el stdin de este proceso al de Cypress, y preview() de Vite
// (fuera de CI) cierra el servidor y termina el proceso con código 0 cuando ese stdin se acaba.
// Con un stdin vacío o redirigido, el comando terminaba "bien" sin haber ejecutado las pruebas
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { preview } from 'vite'
import configuracionCypress from '../cypress.config.js'

const MODOS = ['run', 'open']
const modo = process.argv[2]

if (!MODOS.includes(modo)) {
  console.error('Uso: node scripts/e2e.js run|open')
  process.exit(2)
}

// Host y puerto salen de baseUrl (cypress.config.js): el servidor escucha en la misma dirección
// que visita Cypress. strictPort hace fallar el arranque si el puerto está ocupado, en lugar de
// servir en otro puerto al que Cypress no llegaría
const { hostname, port } = new URL(configuracionCypress.e2e.baseUrl)

// CLI de Cypress instalada en el proyecto (el "bin" de su package.json), ejecutada con este mismo
// Node: no depende del PATH ni de una shell intermedia
const requerir = createRequire(import.meta.url)
const rutaPaquete = requerir.resolve('cypress/package.json')
const cliCypress = join(dirname(rutaPaquete), requerir(rutaPaquete).bin.cypress)

// Ejecuta la CLI de Cypress y entrega su código de salida (cypress run devuelve la cantidad de
// pruebas fallidas). Si el proceso termina por una señal, se considera una falla
function ejecutarCypress() {
  return new Promise((resolver, rechazar) => {
    const cypress = spawn(process.execPath, [cliCypress, modo], { stdio: 'inherit' })
    cypress.on('error', rechazar)
    cypress.on('exit', (codigo) => resolver(codigo ?? 1))
  })
}

// preview() lee vite.config.js con isPreview, igual que el comando vite preview: sirve dist/ con la
// base de GitHub Pages
const servidor = await preview({
  preview: { host: hostname, port: Number(port), strictPort: true, open: false },
})
servidor.printUrls()

try {
  process.exitCode = await ejecutarCypress()
} finally {
  await servidor.close()
}
