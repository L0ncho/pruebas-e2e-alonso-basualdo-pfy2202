# Diagramas

GitHub muestra estos diagramas directamente a partir del código Mermaid.

## Arquitectura

Las páginas usan hooks; los hooks usan los servicios; las peticiones las responde el Service Worker de MSW con los handlers y los datos del mock.

```mermaid
flowchart TB
  subgraph Paginas["Páginas (src/pages)"]
    Inicio["Inicio"]
    Destinos["Destinos"]
    Destino["Destino"]
    NoEncontrado["NoEncontrado"]
  end

  subgraph Hooks["Hooks (src/hooks)"]
    useDestinos["useDestinos"]
    useConsulta["useConsulta<br/>useState + useEffect"]
    useOpcionesViaje["useOpcionesViaje<br/>useQuery de Apollo"]
  end

  subgraph Servicios["Servicios (src/services)"]
    servicioDestinos["destinos.js"]
    clienteHttp["clienteHttp.js<br/>caché por URL (5 min)"]
    consultas["consultas.js<br/>OpcionesViaje"]
    clienteApollo["clienteApollo.js<br/>InMemoryCache (5 min)"]
    tiempoLimite["tiempoLimite.js<br/>15 s"]
  end

  errores["utils/errores.js<br/>normalizarError"]
  validacion["utils/validacion.js"]

  subgraph Mock["MSW (src/mocks)"]
    worker["Service Worker<br/>mockServiceWorker.js"]
    handlerRest["GET /api/destinos"]
    handlerGraphql["POST /graphql<br/>esquema + ejecutor diferido"]
    datos["datos.js"]
  end

  Destinos --> useDestinos --> useConsulta --> clienteHttp
  useDestinos -.-> servicioDestinos -.-> clienteHttp
  Destino --> useOpcionesViaje --> consultas
  useOpcionesViaje --> clienteApollo
  clienteHttp -- fetch --> worker
  clienteApollo -- fetch --> worker
  worker --> handlerRest --> datos
  worker --> handlerGraphql --> datos
  clienteHttp --> tiempoLimite
  clienteApollo --> tiempoLimite
  clienteHttp --> validacion
  clienteApollo --> validacion
  clienteHttp --> errores
  useOpcionesViaje --> errores
```

## Flujo del usuario

```mermaid
flowchart LR
  Inicio["Inicio"] -- "Ver destinos" --> Destinos["Destinos<br/>(REST)"]
  Destinos -- "Filtro: Todos, Nacionales,<br/>Internacionales (?region=)" --> Destinos
  Destinos -- "Ver vuelos y hoteles" --> Destino["Destino<br/>(GraphQL)"]
  Destino --> SinOferta{"¿Tiene vuelos<br/>u hoteles?"}
  SinOferta -- "No (Madrid)" --> Mensaje["Mensaje sin oferta<br/>y enlace a destinos"]
  SinOferta -- "Sí" --> Eleccion["Elegir vuelo y hotel<br/>(radios)"]
  Eleccion --> Resumen["Resumen: noches, total,<br/>advertencia de fechas<br/>y anticipación"]
  Resumen -- "Limpiar selección" --> Eleccion
  Destino -- "Volver" --> Destinos
```

## Arranque del mock y sus avisos

```mermaid
flowchart TB
  inicio["main.jsx"] --> soporta{"¿navigator.serviceWorker<br/>disponible?"}
  soporta -- "No" --> sinSW["Aviso: Este navegador<br/>no permite Service Workers"]
  soporta -- "Sí" --> importar["import('./mocks/browser.js')"]
  importar -- "Falla" --> descarga{"¿Es falla de descarga<br/>del módulo? (TypeError<br/>con el mensaje del navegador)"}
  descarga -- "Sí" --> errorCarga["Aviso: No se pudieron<br/>descargar los datos simulados"]
  descarga -- "No (por ejemplo, SecurityError<br/>por almacenamiento bloqueado)" --> errorInicio["Aviso: El navegador no permitió<br/>iniciar los datos simulados"]
  importar -- "OK" --> start["worker.start()"]
  start -- "Falla" --> errorInicio
  start -- "OK" --> app["Renderiza la aplicación<br/>con BrowserRouter"]
```

## Flujo de una consulta con caché y errores

Consulta REST con `useConsulta`. La consulta GraphQL sigue el mismo esquema con la caché de Apollo: `cache-first` con un dato vigente, `cache-and-network` con uno vencido y `refetch()` para reintentar.

```mermaid
sequenceDiagram
  participant P as Página
  participant H as useConsulta
  participant C as clienteHttp
  participant W as MSW (Service Worker)

  P->>H: useDestinos()
  H->>C: leerCache(ruta) y cacheVigente(ruta)
  alt Dato vigente (menos de 5 minutos)
    C-->>H: datos
    H-->>P: datos, sin indicador de carga
  else Dato vencido o sin caché
    H-->>P: dato vencido (si hay) y cargando (aria-busy)
    H->>C: obtenerJson(ruta, signal)
    C->>W: fetch con tiempo límite de 15 s (o se une a la petición en curso)
    W->>W: esperarRed(): demora y modo de simulación
    alt Normal
      W-->>C: 200 con datos
      C->>C: valida y guarda en caché con la hora
      C-->>H: datos
      H-->>P: datos nuevos, sin parpadeo
    else Error del servidor, sin conexión, sin respuesta o datos inválidos
      W-->>C: 500, falla de red, nada en 15 s o datos inválidos
      C-->>H: normalizarError: servidor, red, tiempo-agotado o datos-incompletos (no se guarda en caché)
      H-->>P: aviso con Reintentar y enlace de salida, con el dato vencido visible
      P->>H: reintentar()
      H->>C: obtenerJson(ruta, forzar)
    end
  end
  Note over H,C: Al desmontar, el efecto cancela con AbortController,<br/>y una cancelación nunca se muestra como error
```

## Arquitectura de pruebas

Dos capas comparten los mismos manejadores y datos del mock. En Jest, el setup de cada archivo inicia un servidor MSW único en Node; las pruebas renderizan la interfaz con React Testing Library dentro de un `MemoryRouter`, y las páginas usan los clientes reales, cuyas peticiones responde ese servidor. En E2E, `scripts/e2e.js` sirve el build con `vite preview` y ejecuta Cypress, que abre el sitio en un navegador real; ahí las peticiones las responde el Service Worker de MSW, como en GitHub Pages.

```mermaid
flowchart TB
  subgraph mock["Mock compartido (src/mocks)"]
    handlers["handlers.js<br/>REST y GraphQL"]
    datos["datos.js"]
    handlers --> datos
  end

  jest["Jest<br/>jest-fixed-jsdom + babel-jest"] --> setup["Setup<br/>src/test/configuracion.js"]
  jest --> pruebas["Archivos de prueba<br/>*.test.js · *.test.jsx"]

  setup -- "listen / resetHandlers / close" --> servidor
  setup -- "después de cada prueba" --> limpieza["Limpieza: storages,<br/>caché HTTP y cliente Apollo"]

  subgraph servidor["Servidor MSW compartido (msw/node)"]
    rest["GET /api/destinos"]
    gql["POST /graphql<br/>esquema real"]
  end
  servidor -- "mismos manejadores" --> handlers

  subgraph rtl["React Testing Library + user-event"]
    renderizar["renderizar / renderizarRuta<br/>StrictMode + MemoryRouter"]
    paginas["Páginas y componentes"]
    proveedor["ProveedorApollo real<br/>(cliente de la aplicación)"]
    renderizar --> paginas
    paginas --> proveedor
  end

  pruebas --> renderizar
  pruebas -. "server.use (casos puntuales)" .-> servidor
  pruebas -. "modo en sessionStorage" .-> servidor
  paginas -- "clienteHttp: fetch" --> rest
  proveedor -- "clienteApollo: fetch" --> gql
  rest -- "respuesta" --> paginas
  gql -- "respuesta" --> proveedor

  subgraph e2e["Pruebas E2E (npm run test:e2e)"]
    build["npm run build<br/>dist/ con la base de GitHub Pages"]
    script["scripts/e2e.js"]
    preview["vite preview<br/>127.0.0.1:4173 (strictPort)"]
    cypress["Cypress<br/>cypress/e2e/*.cy.js<br/>+ @testing-library/cypress"]
    build --> script
    script -- "preview() en el mismo proceso" --> preview
    script -- "cypress run / open (proceso hijo)" --> cypress
  end

  subgraph navegador["Navegador real (Electron o Chrome)"]
    app["Aplicación compilada"]
    sw["Service Worker de MSW<br/>mockServiceWorker.js"]
    app -- "fetch /api y /graphql" --> sw
  end

  cypress -- "visita baseUrl, clic, recarga, Atrás" --> app
  preview -- "sirve dist/" --> app
  cypress -. "selector Simulación de la API" .-> app
  sw -- "mismos manejadores" --> handlers
```

## Integración continua

Cada push (salvo en `gh-pages`) y cada pull request hacia `main` ejecutan tres trabajos en paralelo con los mismos comandos del equipo local. Detalle en [pruebas](pruebas.md#integración-continua).

```mermaid
flowchart LR
  evento["push (salvo gh-pages)<br/>o pull request hacia main"] --> lint
  evento --> unitarias
  evento --> e2e

  subgraph lint["Lint (ESLint) · 10 min"]
    l1["checkout + Node de .nvmrc"] --> l2["npm ci<br/>sin binario de Cypress"] --> l3["npm run lint"]
  end

  subgraph unitarias["Pruebas unitarias (Jest) · 10 min"]
    u1["checkout + Node de .nvmrc"] --> u2["npm ci<br/>sin binario de Cypress"] --> u3["npm run test:coverage"]
  end

  subgraph e2e["Pruebas E2E (Cypress) · 15 min"]
    e1["checkout + Node de .nvmrc"] --> e2["cypress-io/github-action<br/>npm ci + caché del binario"] --> e3["npm run test:e2e"]
  end

  u3 -- "siempre" --> cobertura[("Artefacto: cobertura")]
  e3 -- "solo si falla" --> capturas[("Artefacto: capturas-cypress")]
```
