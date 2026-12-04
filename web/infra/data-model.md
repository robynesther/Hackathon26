# Modelo de datos (DynamoDB, tabla única)

Una sola tabla (`Data` en `sst.config.ts`), pago por petición, región `eu-south-2`.
Las claves se construyen **solo** en `functions/lib/keys.ts`; la web
(`src/lib/repo/dynamo.ts`), las Lambdas y el seed las importan de ahí.

## Claves e índices

| Atributo | Tipo | Uso |
| --- | --- | --- |
| `pk`, `sk` | S | Clave primaria |
| `gsi1pk`, `gsi1sk` | S | GSI `gsi1`: listados (por estado, orden, fecha) |
| `gsi2pk`, `gsi2sk` | S | GSI `gsi2`: búsqueda por slug |
| `entity` | S | Tipo de elemento (`Club`, `Event`…), para depurar y exportar |
| `expiresAt` | N | TTL (segundos epoch). DynamoDB borra el elemento al pasar la fecha |

Los dos GSI proyectan todos los atributos (`all`). Los atributos de clave se
quitan al leer (`stripKeys`): las páginas reciben los tipos de
`src/lib/domain/types.ts` tal cual.

## Entidades

| Entidad | `pk` | `sk` | `gsi1pk` / `gsi1sk` | `gsi2pk` / `gsi2sk` |
| --- | --- | --- | --- | --- |
| University | `UNI#<id>` | `UNI` | `UNIS` / `<order 4 cifras>#<id>` | — |
| Club | `CLUB#<id>` | `CLUB` | `CLUBS#<status>` / `<universityId>#<id>` | `CLUBSLUG#<slug>` / `CLUB` |
| Event | `EVENT#<id>` | `EVENT` | `EVENTS#<status>` / `<endsAt>#<id>` | `EVENTSLUG#<slug>` / `EVENT` |
| Member | `MEMBER#<email>` | `PROFILE` | `MEMBERS#<status>` / `<createdAt>` | — |
| SavedClub | `MEMBER#<email>` | `SAVED#<clubId>` | — | — |
| RSVP | `MEMBER#<email>` | `RSVP#<eventId>` | `EVENT#<eventId>#RSVPS` / `<email>` | — |
| ClubApplication | `CLUBAPP#<id>` | `CLUBAPP` | `CLUBAPPS#<status>` / `<createdAt>` | — |

- `<email>` va siempre en minúsculas y sin espacios (`normEmail`). El correo es
  la identidad del socio: une la solicitud (`POST /members`, sin sesión) con la
  cuenta de Cognito (claim `email` del ID token).
- Event guarda `taken` (plazas ocupadas) y `capacity` (opcional). **`taken`
  debe existir siempre** (0 al crear): la condición de aforo lo compara.
- `gsi1sk` de Event usa `endsAt`, no `startsAt`: «próximos» son los que aún no
  han terminado, igual que en el mock. Se ordenan por `startsAt` en memoria.
- Cuando cambia un campo que forma parte de una clave (`status`, `slug`,
  `endsAt`, `order`, `universityId`), hay que reescribir también la clave
  (`keys.*` de nuevo). Ejemplo: aprobar un club = `status: 'approved'` y
  `gsi1pk: 'CLUBS#approved'`.

## Patrones de acceso

| # | Quién | Patrón | Operación |
| --- | --- | --- | --- |
| 1 | Web | Universidades por orden | Query `gsi1` `gsi1pk = UNIS` |
| 2 | Web | Universidad por id | GetItem `UNI#<id>` / `UNI` |
| 3 | Web | Clubs aprobados (opcional: de una universidad) | Query `gsi1` `gsi1pk = CLUBS#approved` [`begins_with(gsi1sk, '<uni>#')`]; área se filtra en memoria |
| 4 | Web | Club por slug | Query `gsi2` `gsi2pk = CLUBSLUG#<slug>` |
| 5 | Web | Club por id | GetItem `CLUB#<id>` / `CLUB` |
| 6 | Web | Eventos que no han terminado (filtros: universidad, club, tipo, hasta) | Query `gsi1` `gsi1pk = EVENTS#published AND gsi1sk >= <from>` + FilterExpression; con `includeCancelled`, otra query a `EVENTS#cancelled` |
| 7 | Web | Evento por slug | Query `gsi2` `gsi2pk = EVENTSLUG#<slug>` |
| 8 | API | Alta de socio (idempotente por correo) | PutItem `MEMBER#<email>`/`PROFILE` con `attribute_not_exists(pk)` |
| 9 | API | Mi SEA: perfil + guardados + reservas | Query `pk = MEMBER#<email>` (una sola petición) |
| 10 | API | Activar socio al entrar | UpdateItem `PROFILE` con `status = pending_email` → `active` |
| 11 | API | Reservar plaza | TransactWrite: Put `RSVP#<eventId>` (`attribute_not_exists`) + Update `EVENT` `taken + 1` si `status = published AND endsAt > now AND (sin capacity OR taken < capacity)` |
| 12 | API | Cancelar plaza | TransactWrite: Delete `RSVP#<eventId>` (`attribute_exists`) + Update `EVENT` `taken - 1` si `taken > 0` |
| 13 | API | Guardar / quitar club | PutItem / DeleteItem `SAVED#<clubId>` |
| 14 | API | Solicitud de club | PutItem `CLUBAPP#<uuid>` |
| 15 | Admin (futuro) | Solicitudes de club pendientes | Query `gsi1` `gsi1pk = CLUBAPPS#pending` (orden por fecha) |
| 16 | Admin (futuro) | Socios pendientes / activos | Query `gsi1` `gsi1pk = MEMBERS#<status>` |
| 17 | Admin / club_lead (futuro) | Asistentes de un evento | Query `gsi1` `gsi1pk = EVENT#<id>#RSVPS` |

Todo lo público cabe en unos cientos de elementos: los listados leen todas las
páginas de la Query y recortan `limit` en memoria.

## RGPD

- Datos personales solo en la tabla (nunca en el repo ni en el build). Están en
  `eu-south-2`.
- `consentAt` lo fija el servidor al recibir la solicitud; `consentVersion` es
  la versión del texto de /privacidad aceptado (campo oculto del formulario).
- **Solicitudes de club rechazadas**: al rechazar, poner `status = 'rejected'`,
  `gsi1pk = 'CLUBAPPS#rejected'` y `expiresAt = rejectedExpiresAt()`
  (`functions/lib/keys.ts`, 90 días). El TTL de DynamoDB las borra solo
  (puede tardar hasta unos días tras la fecha; no salen en lecturas filtradas
  por `status`).
- Pendiente de decidir: plazo de borrado de socios `rejected` y de reservas de
  eventos pasados (mismo mecanismo: `expiresAt`).
- Copias: PITR activado solo en `production` (35 días).
