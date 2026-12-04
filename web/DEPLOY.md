# Despliegue en AWS (SST v4)

Todo vive en `eu-south-2` (España): DynamoDB, Cognito, API, Lambdas y SES.
CloudFront es global (solo caché; el origen y los datos siguen en la UE).

```
CloudFront ─┬─ S3 (HTML prerenderizado, assets)
            └─ Lambda SSR (páginas con prerender = false) ──┐
                                                            ├─ DynamoDB (tabla única)
API Gateway HTTP API ── Lambdas (functions/*) ──────────────┘
   └─ autorizador JWT (Cognito, ID token)        SES (avisos y códigos)
```

- Infra: `sst.config.ts`. Modelo de datos: `infra/data-model.md`.
- Lambdas: `functions/*.ts` (Node 22, arm64). Validación y utilidades: `functions/lib/`.
- Contrato HTTP de la API: cabecera de `src/lib/api/types.ts`.

## 0. Una vez

1. Instala el adaptador de Astro para SST (no está en package.json):

   ```sh
   cd web
   npm i astro-sst
   ```

   `astro.config.mjs` solo lo carga cuando `SEA_ADAPTER=sst` (lo pone SST
   durante el build). `npm run build` sin SST no lo necesita.

2. Ignora las carpetas que genera SST. Añade a `web/.gitignore`:

   ```
   .sst/
   ```

3. Credenciales: un perfil de AWS con permisos de administración en la cuenta
   de SEA (`aws configure sso` o `aws configure --profile sea`). Nunca en el
   repo. `export AWS_PROFILE=sea`.

4. Tipos de SST (genera `.sst/platform/` y `sst-env.d.ts`) y comprobación de
   `sst.config.ts`:

   ```sh
   npx sst install
   npx tsc -p infra
   ```

   El `tsconfig.json` raíz excluye `sst.config.ts` para que `astro check` no
   dependa de `.sst/`.

5. Variables: copia `.env.example` a `.env` y rellena `SEA_DOMAIN`,
   `SEA_ADMIN_EMAILS`… (o expórtalas antes de desplegar).

## 1. Desplegar

```sh
npx sst deploy --stage dev          # prueba, se puede borrar con `sst remove`
npx sst deploy --stage production   # protegido: tabla y user pool con protección de borrado
```

Al terminar muestra los outputs: `site`, `api`, `table`, `userPoolId`,
`userPoolClientId`. SST pasa al `astro build` y a la Lambda de SSR:
`SEA_ADAPTER=sst`, `SEA_DATA=dynamo`, `SEA_TABLE`, `PUBLIC_AWS_REGION`,
`PUBLIC_COGNITO_USER_POOL_ID`, `PUBLIC_COGNITO_CLIENT_ID`, `PUBLIC_API_URL`.

Sin `SEA_DOMAIN` la web queda en la URL de CloudFront y la API acepta
cualquier origen (CORS `*`): solo para stages de prueba. En `production`
`SEA_DOMAIN` es obligatorio; el dominio necesita una zona de Route 53 en la
cuenta (si el DNS está fuera, ver `domain.dns` en la doc del componente
`Astro` de SST).

## 2. Cargar los datos de relleno (opcional)

Mientras no haya panel de administración, el contenido entra con el seed
(sobrescribe por clave, no borra nada):

```sh
SEA_TABLE=<output table> node infra/seed.ts --dry-run   # qué escribiría
SEA_TABLE=<output table> node infra/seed.ts
```

Después, `npx sst deploy` otra vez: las páginas prerenderizadas leen la tabla
**durante el build**, así que el contenido nuevo no aparece hasta el
siguiente despliegue (o hasta pasar esas páginas a SSR, punto 4).

## 3. Correo (SES)

- `SEA_EMAIL_DOMAIN` (o `SEA_DOMAIN`) crea una identidad de dominio en SES con
  sus registros DKIM en Route 53. La verificación tarda unos minutos.
- **Sandbox**: una cuenta nueva de SES solo envía a direcciones verificadas y
  con cupo bajo. Mientras tanto, verifica a mano cada correo de
  `SEA_ADMIN_EMAILS` en la consola de SES. Para producción pide la salida del
  sandbox (SES → Account dashboard → Request production access).
- Códigos de entrada (Cognito): por defecto salen del correo de Cognito
  (máximo ~50 al día). Con el dominio ya verificado, `SEA_COGNITO_SES=1` y
  `npx sst deploy` para que salgan por SES desde `no-responder@<dominio>`.
- Si SES no está disponible en `eu-south-2` para tu cuenta, `SEA_SES_REGION`
  (p. ej. `eu-west-1`, sigue en la UE).
- Un aviso que falla no rompe la solicitud: queda en la tabla y en CloudWatch
  (`email_failed`).

## 4. Pasar una página de prerender a SSR

Hoy todas las páginas se prerenderizan (`getStaticPaths` + `getRepo()`). Para
que una lea DynamoDB en cada petición (cacheada unos minutos en CloudFront):

```astro
---
// src/pages/eventos/[slug].astro
export const prerender = false;

import { getRepo } from '~/lib/repo';

const event = await getRepo().getEventBySlug(Astro.params.slug!);
if (!event) return Astro.rewrite('/404');

// CloudFront la guarda 5 minutos; el navegador siempre revalida.
Astro.response.headers.set('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=60');
---
```

- Quita `getStaticPaths` de esa página.
- Con al menos una página en SSR, `astro-sst` despliega la Lambda de servidor;
  el resto sigue en S3.
- En local (`npm run dev`) la misma página usa el mock: `getRepo()` solo usa
  DynamoDB con `SEA_DATA=dynamo`.
- Nada personal en páginas cacheadas: lo del socio va por la API (`/me`).

## 5. API

| Ruta | Auth | Respuesta |
| --- | --- | --- |
| `POST /members` | — | 202 `{ ok }` · sin JS: 303 a `/unirme?ok=member` |
| `POST /clubs` | — | 202 `{ ok }` · aviso por SES a `SEA_ADMIN_EMAILS` |
| `POST /events/{id}/rsvp` | JWT | 200 `{ eventId, status: 'going' }` · 409 `full` / `conflict` |
| `DELETE /events/{id}/rsvp` | JWT | 204 |
| `GET /me` | JWT | 200 `Member` |
| `PUT /me/saved-clubs/{clubId}` | JWT | 204 |
| `DELETE /me/saved-clubs/{clubId}` | JWT | 204 |

- JWT = `Authorization: Bearer <ID token de Cognito>` (el access token no lleva
  `email`).
- Errores: `{ error: { code, message, fields? } }`, mensajes en español.
- Bots: campo trampa `fax`; si viene relleno se responde «bien» y no se guarda.
- Límite: 20 peticiones/s y ráfaga de 50 para toda la API (throttling del
  stage). HTTP API no limita por IP; si hace falta, poner la API detrás de
  CloudFront + WAF.

## 6. Cognito

- Entrada sin contraseña: flujo `USER_AUTH` con `EMAIL_OTP`, correo como
  usuario, alta libre. Plan **Essentials** (obligatorio para EMAIL_OTP; tiene
  coste por usuario activo al mes por encima del nivel gratuito).
- Cliente web sin secreto (`ALLOW_USER_AUTH`, `ALLOW_REFRESH_TOKEN_AUTH`).
- Grupos `admin` y `club_lead`. Añadir a alguien:

  ```sh
  aws cognito-idp admin-add-user-to-group --region eu-south-2 \
    --user-pool-id <userPoolId> --username <sub o correo> --group-name admin
  ```

## 7. Comprobar sin AWS

```sh
npx astro check && npx astro build   # no necesitan AWS ni astro-sst
```
