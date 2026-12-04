/**
 * Directorio de clubs: banda de filtros (universidad, área, búsqueda) y las
 * tarjetas, colocadas en la retícula de la página.
 *
 * - Sin JS: el HTML del servidor trae todos los clubs y la banda se oculta
 *   (`html:not(.js)`), así nadie ve controles muertos.
 * - Con JS: lee y escribe `?uni=upm&area=Producto&q=` en la URL, anima el
 *   filtrado con `motion` (layout + AnimatePresence) y llama a relayout()
 *   para que las alturas vuelvan a medir casillas enteras.
 *
 * La isla no envuelve nada: Astro pinta <astro-island> con display:contents,
 * así que cada bloque que devuelve es hijo directo de la `.grid` de la página.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, MotionConfig, motion, type Transition } from 'motion/react';
import type { Club, University } from '~/lib/domain/types';
import { relayout } from '~/lib/grid';
import ClubTile from './ClubTile';
import './club-directory.css';

interface Props {
  clubs: Club[];
  universities: University[];
  /** Fila de la retícula donde empiezan las tarjetas (16 y 12 columnas). */
  firstRow: number;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const LAYOUT: Transition = { duration: 0.38, ease: [0.16, 1, 0.3, 1] };
const FADE: Transition = { duration: 0.18, ease: 'easeOut' };

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Colocación de la tarjeta i: 4 por fila en 16 columnas, 3 en 12. */
function place(i: number, row0: number): Vars {
  const c16 = 1 + (i % 4) * 4;
  const c12 = 1 + (i % 3) * 4;
  return {
    '--x': `${c16}/${c16 + 4}`,
    '--y': `${row0 + Math.floor(i / 4)}`,
    '--x12': `${c12}/${c12 + 4}`,
    '--y12': `${row0 + Math.floor(i / 3)}`,
  };
}

export default function ClubDirectory({ clubs, universities, firstRow }: Props) {
  const [uni, setUni] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [q, setQ] = useState('');
  // Hasta leer la URL no se anima nada: si llega con filtros, se aplican sin
  // que las tarjetas salgan volando nada más cargar.
  const [ready, setReady] = useState(false);
  const qRef = useRef<HTMLInputElement>(null);

  const uniById = useMemo(() => Object.fromEntries(universities.map((u) => [u.id, u])), [universities]);
  const areas = useMemo(
    () => [...new Set(clubs.flatMap((c) => c.areas))].sort((a, b) => a.localeCompare(b, 'es')),
    [clubs],
  );
  const unisWithClubs = useMemo(
    () => universities.filter((u) => clubs.some((c) => c.universityId === u.id)),
    [universities, clubs],
  );

  // Texto en el que busca cada club, ya normalizado.
  const haystack = useMemo(
    () =>
      Object.fromEntries(
        clubs.map((c) => {
          const u = uniById[c.universityId];
          return [c.id, fold([c.name, c.tagline, c.description, ...c.areas, u?.short, u?.name, u?.city].join(' '))];
        }),
      ),
    [clubs, uniById],
  );

  const terms = fold(q).split(/\s+/).filter(Boolean);
  const shown = clubs.filter(
    (c) =>
      (!uni || c.universityId === uni) &&
      (!area || c.areas.includes(area)) &&
      terms.every((t) => haystack[c.id]!.includes(t)),
  );
  const filtered = !!(uni || area || terms.length);

  // 1. Leer la URL una vez.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const u = p.get('uni')?.toLowerCase();
    const a = p.get('area');
    if (u && universities.some((x) => x.id === u)) setUni(u);
    if (a) setArea(areas.find((x) => fold(x) === fold(a)) ?? null);
    setQ(p.get('q') ?? '');
    const t = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // 2. Escribir la URL y recuadrar la retícula en cada cambio.
  useEffect(() => {
    if (!ready) return;
    const url = new URL(location.href);
    const set = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set('uni', uni);
    set('area', area);
    set('q', q.trim() || null);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }, [uni, area, q, ready]);

  useEffect(() => {
    relayout();
  }, [shown.length, uni, area, q]);

  const clear = () => {
    setUni(null);
    setArea(null);
    setQ('');
    qRef.current?.focus();
  };

  const count = filtered
    ? `${shown.length} de ${clubs.length} ${clubs.length === 1 ? 'club' : 'clubs'}`
    : `${clubs.length} ${clubs.length === 1 ? 'club' : 'clubs'}`;

  return (
    <MotionConfig reducedMotion="user" transition={ready ? LAYOUT : { duration: 0 }}>
      <div
        className="blk snap cdir-filters cdir-place"
        style={{ '--x': '1/17', '--y': `${firstRow - 1}`, '--x12': '1/13', '--y12': `${firstRow - 1}` } as Vars}
      >
        <h2 className="vh">Filtrar clubs</h2>
        <div className="cdir-search">
          <div className="cdir-search__top">
            <label className="field__label" htmlFor="cdir-q">
              Buscar
            </label>
            <p className="cdir-count" role="status" aria-live="polite">
              {count}
            </p>
            {filtered && (
              <button type="button" className="cdir-clear" onClick={clear}>
                Quitar filtros
              </button>
            )}
          </div>
          <input
            ref={qRef}
            id="cdir-q"
            className="input"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nombre, campus o tema"
            autoComplete="off"
            enterKeyHint="search"
          />
        </div>
        <ChipGroup
          id="cdir-uni"
          label="Universidad"
          options={unisWithClubs.map((u) => ({ value: u.id, label: u.short }))}
          value={uni}
          onChange={setUni}
        />
        {/* Hay muchas áreas: en chips no caben en una fila, así que van en un desplegable. */}
        <div className="cdir-group cdir-group--select">
          <label className="cdir-group__l" htmlFor="cdir-area">
            Área
          </label>
          <select id="cdir-area" className="select cdir-select" value={area ?? ''} onChange={(e) => setArea(e.target.value || null)}>
            <option value="">Todas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul role="list" className="cdir-list" aria-label="Clubs">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((c, i) => (
            <motion.li
              key={c.id}
              layout="position"
              className="cdir-item cdir-place"
              style={place(i, firstRow)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: ready ? FADE : { duration: 0 } }}
              exit={{ opacity: 0, transition: FADE }}
              onLayoutAnimationComplete={relayout}
            >
              <ClubTile club={c} university={uniById[c.universityId]} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {shown.length === 0 && (
        <div
          className="blk snap cdir-empty cdir-place"
          style={{ '--x': '1/9', '--y': `${firstRow}`, '--x12': '1/9', '--y12': `${firstRow}` } as Vars}
        >
          <h3>Ningún club encaja.</h3>
          <p>Prueba con otra universidad u otra área, o busca con menos palabras.</p>
          <button type="button" className="btn btn--ink btn--sm" onClick={clear}>
            Quitar filtros
          </button>
        </div>
      )}
    </MotionConfig>
  );
}

interface ChipGroupProps {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (v: string | null) => void;
}

/** Un grupo de chips de selección única. «Todas» quita el filtro. */
function ChipGroup({ id, label, options, value, onChange }: ChipGroupProps) {
  return (
    <div className="cdir-group" role="group" aria-labelledby={`${id}-l`}>
      <span className="cdir-group__l" id={`${id}-l`}>
        {label}
      </span>
      <div className="cdir-chips">
        <button type="button" className="chip" aria-pressed={value === null} onClick={() => onChange(null)}>
          Todas
        </button>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="chip"
            aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? null : o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
