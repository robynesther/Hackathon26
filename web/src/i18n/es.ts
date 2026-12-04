/**
 * Textos de la web. Solo español; viven aquí para poder traducirlos más
 * adelante sin tocar componentes. Voz: de tú, frases cortas, lo concreto
 * primero, nada de «ecosistema» ni «disruptivo».
 */
export const site = {
  name: 'SEA',
  fullName: 'Spanish Entrepreneurship Association',
  title: 'SEA · Clubs de emprendimiento universitarios',
  description:
    'SEA une a los clubs de emprendimiento de UC3M, UPM, UPV, UCJC, Comillas y CUNEF. Eventos, clubs y gente para montar proyectos entre campus. Únete gratis.',
  motto: 'Hazlo como SEA.',
  close: 'Sea como sea.',
};

export const nav = [
  { href: '/eventos', label: 'Eventos' },
  { href: '/clubs', label: 'Clubs' },
] as const;

export const cta = {
  join: 'Únete a SEA',
  enter: 'Entrar',
  mySea: 'Mi SEA',
  profile: 'Tu perfil',
  events: 'Ver eventos',
  clubs: 'Ver clubs',
  registerClub: 'Registra tu club',
  menu: 'Menú',
  close: 'Cerrar',
};

export const home = {
  h1: 'Hazlo como SEA.',
  /** Frases del titular de la portada, en orden. La primera es el h1 para lectores de pantalla y buscadores. */
  h1Phrases: ['Hazlo como SEA.', 'Spanish Entrepreneurship Association', 'SEA'],
  lead: 'Emprender no se hace solo. SEA une a los clubs de emprendimiento de seis universidades: eventos, gente y proyectos entre campus.',
  wallLabel: 'Universidades de SEA',
  wallHint: 'Cada sigla lleva a su club',
  yours: '+ la tuya',
  yoursText: '¿Tu universidad no está? Monta el club con nosotros.',
  eventsH2: 'Esta semana y las que vienen',
  eventsLead: 'Charlas, talleres y quedadas abiertas a cualquier universidad. Añádelos a tu calendario y trae a alguien.',
  clubsH2: 'Un club en cada campus',
  clubsLead: 'Cada club lo llevan estudiantes de su universidad. Entra en el tuyo o en el de al lado.',
  clubsCtaH2: '¿Llevas un club?',
  clubsCtaText: 'Si tu universidad tiene un club de emprendimiento, o quieres montarlo, entra en la red. Revisamos cada solicitud a mano.',
  closeLead: 'Únete gratis y elige tu club. Te escribimos con los próximos eventos.',
};

export const labels = {
  sample: 'Ejemplo',
  sampleTitle: 'Dato de ejemplo: aún no está conectada la base de datos',
  free: 'Gratis',
  full: 'Completo',
  spots: (n: number) => (n === 1 ? '1 plaza' : `${n} plazas`),
  openToAll: 'Abierto a todas',
  uniOnly: 'Solo su universidad',
  organizedBySea: 'Organiza SEA',
  tbc: 'Por confirmar',
};
