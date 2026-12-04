/** Textos del perfil. De tú, cortos, lo concreto primero. */
export const t = {
  pageTitle: 'Tu perfil',
  loading: 'Cargando tu perfil…',
  hello: (first: string) => `Hola, ${first}.`,
  since: (d: string) => `desde ${d}`,
  signOut: 'Salir',
  sample: 'Ejemplo',
  sampleTitle: 'Datos de ejemplo: aún no está conectada la base de datos',

  card: {
    label: 'Tu carta de jugador',
    flip: 'Pulsa para darle la vuelta',
    hint: 'Toca la carta para ver el dorso',
    rating: 'Media',
    stats: { eve: 'Eventos', pts: 'Puntos', clb: 'Clubs', crt: 'Cartas', sel: 'Sellos', cmp: 'Campus' },
    statsShort: { eve: 'EVE', pts: 'PTS', clb: 'CLB', crt: 'CRT', sel: 'SEL', cmp: 'CMP' },
    member: (n: number) => `Nº ${String(n).padStart(4, '0')}`,
    season: (s: string) => `Temporada ${s}`,
    interests: 'Le mueve',
    since: 'Socio desde',
    club: 'Club',
  },

  points: {
    h: 'Puntos',
    unit: 'puntos',
    toNext: (n: number, tier: string) => `${n} para ${tier}`,
    max: 'Nivel máximo. Ya eres leyenda.',
    ledgerH: 'De dónde salen',
    ledgerLead: 'Te los da el equipo de SEA.',
    empty: 'Aún no tienes puntos. Ven a un evento y empieza a sumar.',
  },

  interests: {
    h: 'Lo que te mueve',
    lead: 'Te avisamos de los eventos de lo que elijas.',
    saved: 'Guardado',
    saving: 'Guardando…',
    error: 'No se ha podido guardar. Prueba otra vez.',
  },

  stamps: {
    h: 'Sellos',
    next: (label: string) => `Siguiente: ${label}`,
    all: 'Los tienes todos. Enhorabuena.',
    locked: (how: string) => `Aún no: ${how}`,
  },

  collection: {
    h: 'Tu colección',
    count: (have: number, total: number) => `${have} de ${total} cartas`,
    packsH: (n: number) => (n === 1 ? 'Tienes 1 sobre' : `Tienes ${n} sobres`),
    packsNone: 'Sin sobres',
    packsLead: 'Ganas un sobre por cada evento al que vienes. Cuatro cartas por sobre; la última, rara o mejor.',
    open: 'Abrir sobre',
    binderLabel: 'Álbum de la temporada',
    missing: 'Te falta',
    copies: (n: number) => `×${n}`,
    newTag: 'Nueva',
  },

  pack: {
    title: 'Abrir sobre',
    tapToOpen: 'Toca el sobre para abrirlo',
    openNow: 'Abrir',
    tear: 'Abre por aquí',
    word: 'Sobre',
    cards: (n: number) => `${n} cartas`,
    revealAll: 'Dar la vuelta a todas',
    tapCard: 'Toca cada carta para darle la vuelta',
    again: (n: number) => `Abrir otro (${n})`,
    done: 'Al álbum',
    close: 'Cerrar',
    isNew: 'Nueva',
    dup: (n: number) => `Repetida ×${n}`,
    faceDown: (i: number) => `Carta ${i} boca abajo. Pulsa para darle la vuelta.`,
    revealed: (name: string, rarity: string, isNew: boolean) => `${name}, ${rarity}${isNew ? ', nueva' : ''}.`,
    error: 'No se ha podido abrir el sobre. Prueba otra vez.',
  },

  inspect: { close: 'Cerrar', copies: (n: number) => (n === 1 ? '1 copia' : `${n} copias`) },
};
