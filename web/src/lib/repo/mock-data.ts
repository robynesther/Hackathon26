/**
 * DATOS DE RELLENO. Todo lo de aquí lleva `sample: true` y la web lo marca
 * como «Ejemplo». Las universidades son las miembro reales; los clubs, sus
 * responsables y los eventos son inventados hasta que la base de datos esté
 * conectada. No publiques cifras ni nombres de aquí como reales.
 */
import type { Club, SeaEvent, University } from '~/lib/domain/types';

export const universities: University[] = [
  { id: 'uc3m', short: 'UC3M', name: 'Universidad Carlos III de Madrid', city: 'Madrid', website: 'https://www.uc3m.es', order: 1 },
  { id: 'upm', short: 'UPM', name: 'Universidad Politécnica de Madrid', city: 'Madrid', website: 'https://www.upm.es', order: 2 },
  { id: 'upv', short: 'UPV', name: 'Universitat Politècnica de València', city: 'València', website: 'https://www.upv.es', order: 3 },
  { id: 'ucjc', short: 'UCJC', name: 'Universidad Camilo José Cela', city: 'Madrid', website: 'https://www.ucjc.edu', order: 4 },
  { id: 'comillas', short: 'COMILLAS', name: 'Universidad Pontificia Comillas', city: 'Madrid', website: 'https://www.comillas.edu', order: 5 },
  { id: 'cunef', short: 'CUNEF', name: 'CUNEF Universidad', city: 'Madrid', website: 'https://www.cunef.edu', order: 6 },
];

const club = (
  u: University,
  extra: Pick<Club, 'tagline' | 'description' | 'areas' | 'howToJoin' | 'leads'> & Partial<Club>,
): Club => ({
  id: `club-${u.id}`,
  slug: u.id,
  name: `Club de Emprendimiento ${u.short === 'COMILLAS' ? 'Comillas' : u.short}`,
  universityId: u.id,
  contactEmail: `club-${u.id}@sea.example`,
  instagram: undefined,
  status: 'approved',
  sample: true,
  ...extra,
});

const [uc3m, upm, upv, ucjc, comillas, cunef] = universities as [University, University, University, University, University, University];

export const clubs: Club[] = [
  club(uc3m, {
    tagline: 'Pitch nights, mentores y un equipo que te ayuda a pasar de idea a prototipo.',
    description:
      'Nos juntamos cada dos semanas en el campus de Getafe para presentar ideas, buscar socios y probar prototipos con gente real. No hace falta tener una startup: basta con ganas de montar algo.',
    areas: ['Pitch', 'Producto', 'Finanzas'],
    howToJoin: 'Abierto todo el curso. Ven a una pitch night y apúntate allí.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }, { name: 'Nombre Apellido', role: 'Eventos' }],
    foundedYear: 2021,
  }),
  club(upm, {
    tagline: 'Ingenieros que montan cosas: hardware, deep tech y prototipos en el taller.',
    description:
      'Trabajamos con los laboratorios de la escuela para convertir proyectos de clase en productos. Talleres de MVP, visitas a startups técnicas y un hackathon al año.',
    areas: ['Deep tech', 'Hardware', 'Producto'],
    howToJoin: 'Convocatoria en octubre y febrero. Fuera de plazo, escríbenos.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }],
    foundedYear: 2019,
  }),
  club(upv, {
    tagline: 'La sede de SEA en València: comunidad, retos con empresas y demo days.',
    description:
      'Retos reales con empresas valencianas, sesiones de validación y un demo day al final de cada cuatrimestre. Abierto a cualquier grado de la UPV.',
    areas: ['Retos', 'Impacto', 'Marketing'],
    howToJoin: 'Abierto. Rellena el formulario de SEA y elige este club.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }, { name: 'Nombre Apellido', role: 'Alianzas' }],
    foundedYear: 2022,
  }),
  club(ucjc, {
    tagline: 'Emprendimiento creativo: diseño, comunicación y negocio en el mismo equipo.',
    description:
      'Mezclamos estudiantes de diseño, comunicación y empresa para lanzar proyectos pequeños rápido. Talleres prácticos y quedadas con fundadores.',
    areas: ['Diseño', 'Marketing', 'Producto'],
    howToJoin: 'Abierto todo el curso.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }],
    foundedYear: 2023,
  }),
  club(comillas, {
    tagline: 'ICADE e ICAI juntos: negocio, ingeniería y finanzas para startups.',
    description:
      'Sesiones de financiación, mentoría con antiguos alumnos y equipos mixtos de negocio e ingeniería. Organizamos la competición de pitch de primavera.',
    areas: ['Finanzas', 'Pitch', 'Legal'],
    howToJoin: 'Proceso de entrada en octubre. Hay eventos abiertos durante todo el año.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }, { name: 'Nombre Apellido', role: 'Finanzas' }],
    foundedYear: 2020,
  }),
  club(cunef, {
    tagline: 'Finanzas, negocio y startups: de la hoja de cálculo al primer cliente.',
    description:
      'Casos prácticos, sesiones con inversores y equipos que validan ideas con números desde el primer día. Abierto a cualquier grado de CUNEF.',
    areas: ['Finanzas', 'Pitch', 'Marketing'],
    howToJoin: 'Abierto todo el curso. Rellena el formulario de SEA y elige este club.',
    leads: [{ name: 'Nombre Apellido', role: 'Presidencia' }],
  }),
];

const ev = (e: Omit<SeaEvent, 'id' | 'timeZone' | 'status' | 'sample'> & Partial<SeaEvent>): SeaEvent => ({
  id: `ev-${e.slug}`,
  timeZone: 'Europe/Madrid',
  status: 'published',
  sample: true,
  ...e,
});

export const events: SeaEvent[] = [
  ev({
    slug: 'pitch-night-uc3m-diciembre',
    title: 'Pitch night de invierno',
    type: 'pitch',
    summary: 'Cinco equipos, tres minutos cada uno y preguntas del público. Después, algo de beber.',
    description:
      'Presenta tu idea en tres minutos o ven a escuchar. Al final votamos el proyecto que más ganas da de ayudar y le buscamos mentor.',
    startsAt: '2026-12-10T17:30:00Z',
    endsAt: '2026-12-10T19:30:00Z',
    venue: 'Campus de Getafe, aula magna',
    city: 'Getafe',
    online: false,
    clubId: 'club-uc3m',
    universityId: 'uc3m',
    audience: 'abierto',
    capacity: 80,
    taken: 52,
    free: true,
  }),
  ev({
    slug: 'taller-mvp-upm',
    title: 'Taller: tu MVP en una tarde',
    type: 'taller',
    summary: 'Del problema a un prototipo que puedas enseñar el lunes. Trae portátil.',
    description:
      'Un taller práctico para pasar de idea a un prototipo clicable. Trabajamos por parejas y cada equipo sale con algo que enseñar.',
    startsAt: '2026-12-15T16:00:00Z',
    endsAt: '2026-12-15T19:00:00Z',
    venue: 'ETSI Industriales, sala de proyectos',
    city: 'Madrid',
    online: false,
    clubId: 'club-upm',
    universityId: 'upm',
    audience: 'abierto',
    capacity: 30,
    taken: 30,
    free: true,
  }),
  ev({
    slug: 'founders-cafe-valencia',
    title: 'Founders café',
    type: 'networking',
    summary: 'Café con fundadores de startups valencianas. Sin escenario, por mesas.',
    description:
      'Seis fundadores, seis mesas, rotamos cada veinte minutos. Pregunta lo que no sale en las entrevistas.',
    startsAt: '2026-12-17T09:00:00Z',
    endsAt: '2026-12-17T11:00:00Z',
    venue: 'Ciudad Politécnica de la Innovación',
    city: 'València',
    online: false,
    clubId: 'club-upv',
    universityId: 'upv',
    audience: 'abierto',
    capacity: 40,
    taken: 18,
    free: true,
  }),
  ev({
    slug: 'encuentro-sea-enero',
    title: 'Encuentro SEA: todos los clubs',
    type: 'networking',
    summary: 'La quedada de toda la red: clubs de las seis universidades en la misma sala.',
    description:
      'Una tarde para conocer a la gente de los otros clubs, presentar lo que está haciendo cada uno y montar equipos entre campus.',
    startsAt: '2027-01-14T17:00:00Z',
    endsAt: '2027-01-14T20:00:00Z',
    venue: 'Por confirmar',
    city: 'Madrid',
    online: false,
    clubId: null,
    universityId: null,
    audience: 'abierto',
    capacity: 150,
    taken: 41,
    free: true,
  }),
  ev({
    slug: 'charla-financiacion-comillas',
    title: 'Cómo se financia una startup de verdad',
    type: 'charla',
    summary: 'Bootstrapping, business angels y rondas, contado por quien ha levantado dinero.',
    description:
      'Una charla sin humo sobre las primeras fuentes de dinero de una startup, con preguntas al final.',
    startsAt: '2027-01-20T17:00:00Z',
    endsAt: '2027-01-20T18:30:00Z',
    venue: 'ICADE, Alberto Aguilera',
    city: 'Madrid',
    online: false,
    clubId: 'club-comillas',
    universityId: 'comillas',
    audience: 'abierto',
    capacity: 120,
    taken: 33,
    free: true,
  }),
  ev({
    slug: 'taller-marca-ucjc',
    title: 'Taller de marca en dos horas',
    type: 'taller',
    summary: 'Nombre, logo provisional y una landing para tu proyecto antes de irte.',
    description:
      'Diseño rápido para proyectos que empiezan: lo justo para que tu idea se vea seria en una semana.',
    startsAt: '2027-01-27T16:00:00Z',
    endsAt: '2027-01-27T18:00:00Z',
    venue: 'Campus de Villafranca',
    city: 'Villanueva de la Cañada',
    online: false,
    clubId: 'club-ucjc',
    universityId: 'ucjc',
    audience: 'universidad',
    capacity: 25,
    taken: 9,
    free: true,
  }),
  ev({
    slug: 'hackathon-sea-febrero',
    title: 'Hackathon SEA',
    type: 'hackathon',
    summary: 'Una tarde, equipos de hasta dos, un reto real. No hace falta experiencia.',
    description:
      'Construye en una tarde una pieza de algo real con gente de otras universidades. Mentores durante toda la tarde.',
    startsAt: '2027-02-11T15:00:00Z',
    endsAt: '2027-02-11T21:00:00Z',
    venue: 'Por confirmar',
    city: 'Madrid',
    online: false,
    clubId: null,
    universityId: null,
    audience: 'abierto',
    capacity: 100,
    taken: 12,
    free: true,
  }),
  ev({
    slug: 'visita-startups-valencia',
    title: 'Visita a una aceleradora',
    type: 'visita',
    summary: 'Recorrido por la aceleradora y charla con tres equipos.',
    description: 'Visita guiada con plazas limitadas. Se confirma por email la semana antes.',
    startsAt: '2027-02-18T10:00:00Z',
    endsAt: '2027-02-18T13:00:00Z',
    venue: 'Por confirmar',
    city: 'València',
    online: false,
    clubId: 'club-upv',
    universityId: 'upv',
    audience: 'universidad',
    capacity: 20,
    taken: 4,
    free: true,
  }),
];
