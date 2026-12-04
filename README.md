# SEA · Clubs de emprendimiento universitarios

La web de **SEA (Spanish Entrepreneurship Association)**, la red que une a los
clubs de emprendimiento de UC3M, UPM, UPV, UCJC, Comillas y CUNEF. Nació en el
**Hackathon AWS x SEA** y corre entera sobre AWS, en `eu-south-2` (España).

> *Hazlo como SEA.*

## Qué hay dentro

- **Portada**: el muro de siglas de las universidades, los próximos eventos y los clubs.
- **Eventos** (`/eventos`): listado con filtros y vista de mes, ficha de cada
  evento, botón de «voy» con control de aforo y enlaces a calendario (`.ics`,
  también el feed completo en `/eventos.ics`).
- **Clubs** (`/clubs`): directorio por universidad, ficha de cada club y opción
  de guardarlo.
- **Únete** (`/unirme`): alta de socio y solicitud para registrar un club. Los
  formularios funcionan también sin JavaScript.
- **Entrar** (`/entrar`): acceso sin contraseña, con un código por email.
- **Mi SEA** (`/mi-sea`): tus eventos, tus clubs guardados y tus datos.
- **Perfil** (`/perfil`): tu carta de jugador con estadísticas, puntos, QR a
  LinkedIn y un álbum de cartas coleccionables que se consiguen abriendo sobres.
- **Privacidad** (`/privacidad`): qué datos se piden, dónde se guardan y cómo borrarlos.

Todo en español, pensado primero para móvil y con WCAG 2.2 AA como mínimo.

## Stack

| Capa | Tecnología |
| --- | --- |
| Web | [Astro 7](https://astro.build) + islas de React 19 |
| UI | CSS propio sobre el sistema de diseño de `design-system/`, `react-aria-components`, `motion` |
| Datos | DynamoDB (tabla única) |
| Auth | Cognito, entrada sin contraseña (`USER_AUTH` + `EMAIL_OTP`) vía Amplify |
| API | API Gateway HTTP API + Lambdas (Node 22, arm64) |
| Correo | SES |
| Infra | [SST v4](https://sst.dev): S3 + CloudFront para la web, Lambda para SSR |

```
CloudFront ─┬─ S3 (HTML prerenderizado, assets)
            └─ Lambda SSR ──────────────────────────┐
                                                    ├─ DynamoDB
API Gateway HTTP API ── Lambdas (web/functions) ────┘
   └─ autorizador JWT (Cognito)          SES (avisos y códigos)
```

## Estructura

```
.
├── design-system/     Tokens, componentes y sea.js en CSS/JS plano (sin framework)
├── DESIGN.md          El sistema visual: retícula de 80 px, tinta, papel y rojo SEA
├── PRODUCT.md         Para quién es, qué promete y qué no se inventa
└── web/
    ├── src/
    │   ├── pages/       Rutas de Astro
    │   ├── components/  Piezas por sección (events, clubs, join, profile, account…)
    │   ├── lib/         Dominio, repositorio de datos, auth, API, fechas, coleccionables
    │   ├── i18n/es.ts   Todos los textos
    │   └── styles/      Estilos y animaciones compartidos
    ├── functions/     Lambdas de la API
    ├── infra/         Modelo de datos y seed de DynamoDB
    ├── sst.config.ts  Infraestructura
    └── DEPLOY.md      Guía de despliegue
```

## Arrancar en local

Necesitas Node 22.

```sh
cd web
npm install
npm run dev
```

La web queda en <http://localhost:4321>. **En local no hace falta AWS**: sin las
variables de despliegue, la web usa datos de relleno (marcados con la etiqueta
«Ejemplo») y una autenticación de prueba que guarda la sesión en el navegador.
El código para entrar es siempre `123456` y la interfaz avisa de que estás en
modo de prueba.

Para probar la apertura de sobres del perfil, abre `/perfil?sobres=10`
(solo funciona en desarrollo).

### Comprobar antes de subir

```sh
cd web
npx astro check
npx astro build
```

Ninguno de los dos necesita AWS.

### Ver el sistema de diseño

`design-system/index.html` es la página de referencia de tokens y componentes.
Sírvela con cualquier servidor estático, por ejemplo:

```sh
python -m http.server 5178 --directory design-system
```

## Desplegar en AWS

Resumen (la guía completa, con SES, Cognito y el paso de páginas a SSR, está en
[`web/DEPLOY.md`](web/DEPLOY.md)):

```sh
cd web
cp .env.example .env          # rellena SEA_DOMAIN, SEA_ADMIN_EMAILS…
export AWS_PROFILE=sea        # credenciales en tu perfil, nunca en el repo
npx sst install
npx sst deploy --stage dev            # prueba
npx sst deploy --stage production     # con protección de borrado
```

Para cargar el contenido de relleno en DynamoDB:

```sh
SEA_TABLE=<tabla> node infra/seed.ts --dry-run
SEA_TABLE=<tabla> node infra/seed.ts
```

## API

| Ruta | Auth | Qué hace |
| --- | --- | --- |
| `POST /members` | — | Alta de socio |
| `POST /clubs` | — | Solicitud de club (avisa por email al equipo) |
| `POST /events/{id}/rsvp` | JWT | Apuntarse a un evento |
| `DELETE /events/{id}/rsvp` | JWT | Desapuntarse |
| `GET /me` | JWT | Datos del socio |
| `PUT /me/saved-clubs/{clubId}` | JWT | Guardar un club |
| `DELETE /me/saved-clubs/{clubId}` | JWT | Quitar un club guardado |

JWT = `Authorization: Bearer <ID token de Cognito>`. El contrato completo está
en `web/src/lib/api/types.ts` y el modelo de datos en
[`web/infra/data-model.md`](web/infra/data-model.md).

## Convenciones

Antes de tocar la web, lee [`web/AGENTS.md`](web/AGENTS.md). Lo esencial:

- Cada bloque ocupa celdas enteras de la retícula; esquinas rectas; un solo
  bloque rojo por pantalla; **nada de rojo sobre negro**.
- Los datos pasan siempre por `getRepo()` y los tipos de `src/lib/domain/types.ts`.
- Los textos viven en `src/i18n/es.ts`: de tú, frases cortas, sin cifras inventadas.
- Los datos de relleno llevan `sample: true` y se muestran con la etiqueta «Ejemplo».
- Se respeta `prefers-reduced-motion`.
