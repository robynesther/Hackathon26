/**
 * Isla de /eventos: filtros + lista por meses (+ vista de mes en escritorio).
 *
 * - Sin JS, el servidor pinta la lista y los filtros son un formulario GET
 *   (`?uni=upm&tipo=taller`). Con salida estática el HTML es siempre la
 *   lista completa: el filtrado sin JS necesita la página en SSR.
 * - Con JS filtra al instante, guarda el estado en la URL (replaceState) y
 *   reordena las tarjetas con animaciones de layout de `motion`.
 * - La isla vive dentro de la `.grid` de la página (astro-island es
 *   `display: contents`): sus bloques se colocan con --x/--y como cualquiera.
 */
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import type { SeaEvent } from '~/lib/domain/types';
import { EVENT_TYPE_LABEL } from '~/lib/domain/types';
import { relayout } from '~/lib/grid';
import EventCardView, { SvgIcon } from './EventCardView';
import {
  EVENT_TYPES,
  activeCount,
  applyFilters,
  countLabel,
  dayKey,
  groupByMonth,
  parseFilters,
  parseView,
  toQuery,
  type EventFilters,
  type EventsView,
} from './filters';
import { evCopy } from './copy';
import Empty from './Empty';
import './events-browser.css';

const MonthView = lazy(() => import('./MonthView'));

export interface BrowserUni {
  id: string;
  short: string;
  name: string;
}
export interface BrowserClub {
  id: string;
  slug: string;
  name: string;
  universityId: string;
}

interface Props {
  events: SeaEvent[];
  universities: BrowserUni[];
  clubs: BrowserClub[];
  initialFilters: EventFilters;
  initialView: EventsView;
  /** Momento del render en el servidor (para que «esta semana» hidrate igual). */
  now: string;
}

/** Custom properties de colocación en la retícula (--x, --y…). */
const place = (v: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(v).map(([k, val]) => [`--${k}`, String(val)])) as CSSProperties;

const WIDE = '(min-width: 1072px)';
const PHONE = '(max-width: 815px)';

function useMedia(q: string, ready: boolean): boolean {
  const [m, setM] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q, ready]);
  return m;
}

const shortDay = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayChip = (k: string) => shortDay.format(new Date(`${k}T12:00:00Z`)).replace('.', '');

/* Las tarjetas que se pintan al cargar entran con «pegar el póster»
   (data-reveal de motion.css); las que llegan después, con motion. */
let hydrated = false;

function Cell({ e, i, uniShort, clubName }: { e: SeaEvent; i: number; uniShort?: string; clubName?: string }) {
  const [reveal] = useState(() => !hydrated);
  return (
    <motion.div
      layout
      className="evx-cell"
      initial={{ opacity: 0, x: -6, y: -6 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.14 } }}
      transition={{ type: 'spring', stiffness: 520, damping: 42, mass: 0.9 }}
    >
      <EventCardView
        event={e}
        uniShort={uniShort}
        clubName={clubName}
        reveal={reveal}
        style={place({ d: Math.min(i, 8) })}
      />
    </motion.div>
  );
}

export default function EventsBrowser({ events, universities, clubs, initialFilters, initialView, now }: Props) {
  const [filters, setFilters] = useState<EventFilters>(initialFilters);
  const [view, setView] = useState<EventsView>(initialView);
  const [mounted, setMounted] = useState(false);
  const [clock, setClock] = useState(() => new Date(now));
  const wide = useMedia(WIDE, mounted);
  const phone = useMedia(PHONE, mounted);
  const dlg = useRef<HTMLDialogElement>(null);

  const uniById = useMemo(() => Object.fromEntries(universities.map((u) => [u.id, u])), [universities]);
  const clubById = useMemo(() => Object.fromEntries(clubs.map((c) => [c.id, c])), [clubs]);
  const clubIdBySlug = useMemo(() => Object.fromEntries(clubs.map((c) => [c.slug, c.id])), [clubs]);

  // Al hidratar: la URL manda (la página estática se pinta sin filtros).
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setFilters(parseFilters(sp));
    setView(parseView(sp));
    setClock(new Date());
    setMounted(true);
    hydrated = true;
  }, []);

  // Estado → URL, y la retícula se vuelve a cuadrar.
  useEffect(() => {
    if (!mounted) return;
    const url = `${location.pathname}${toQuery(filters, view)}${location.hash}`;
    if (url !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(history.state, '', url);
    relayout();
  }, [filters, view, mounted, wide, phone]);

  const monthMode = mounted && wide && view === 'mes';
  const ctx = { now: clock, clubIdBySlug };
  // En la vista de mes el día elegido filtra el panel, no el calendario.
  const base = useMemo(() => applyFilters(events, { ...filters, dia: undefined }, ctx), [events, filters, clock]);
  const listed = useMemo(() => (filters.dia ? base.filter((e) => dayKey(e.startsAt, e.timeZone) === filters.dia) : base), [base, filters.dia]);

  const [calMonth, setCalMonth] = useState<string>(() => (filters.dia ?? listed[0]?.startsAt ?? now).slice(0, 7));
  useEffect(() => {
    if (filters.dia) setCalMonth(filters.dia.slice(0, 7));
  }, [filters.dia]);
  const panel = monthMode && !filters.dia ? base.filter((e) => dayKey(e.startsAt, e.timeZone).startsWith(calMonth)) : listed;
  const shown = monthMode ? panel.length : listed.length;

  const n = activeCount(filters);
  const set = (patch: Partial<EventFilters>) =>
    setFilters((f) => {
      const next = { ...f, ...patch };
      for (const k of Object.keys(next) as (keyof EventFilters)[]) if (!next[k]) delete next[k];
      // Si el club ya no es de la universidad elegida, fuera.
      if (patch.uni !== undefined && next.club) {
        const c = clubs.find((x) => x.slug === next.club);
        if (next.uni && c && c.universityId !== next.uni) delete next.club;
      }
      return next;
    });
  const clear = () => setFilters({});

  const clubOptions = filters.uni && filters.uni !== 'sea' ? clubs.filter((c) => c.universityId === filters.uni) : clubs;

  const radio = (name: 'uni' | 'tipo', value: string, label: ReactNode) => (
    <label className="chip evx-chip" key={value || 'all'}>
      <input
        type="radio"
        className="vh"
        name={name}
        value={value}
        checked={(filters[name] ?? '') === value}
        onChange={() => set({ [name]: value || undefined })}
      />
      {label}
    </label>
  );

  const form = (
    <form className="evx-form" method="get" action="/eventos" onSubmit={(ev) => ev.preventDefault()}>
      <fieldset className="evx-fs">
        <legend className="field__label">{evCopy.uni}</legend>
        <div className="chips">
          {radio('uni', '', evCopy.all)}
          {universities.map((u) => radio('uni', u.id, u.short))}
          {radio('uni', 'sea', 'SEA')}
        </div>
      </fieldset>
      <fieldset className="evx-fs">
        <legend className="field__label">{evCopy.type}</legend>
        <div className="chips">
          {radio('tipo', '', evCopy.allTypes)}
          {EVENT_TYPES.map((t) => radio('tipo', t, EVENT_TYPE_LABEL[t]))}
        </div>
      </fieldset>
      <div className="evx-row">
        <label className="field evx-club">
          <span className="field__label">{evCopy.club}</span>
          <select className="select" name="club" value={filters.club ?? ''} onChange={(ev) => set({ club: ev.target.value || undefined })}>
            <option value="">{evCopy.anyClub}</option>
            {clubOptions.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="chip evx-chip evx-week">
          <input
            type="checkbox"
            className="vh"
            name="semana"
            value="1"
            checked={!!filters.semana}
            onChange={(ev) => set({ semana: ev.target.checked || undefined })}
          />
          <span className="evx-box" aria-hidden="true" />
          {evCopy.week}
        </label>
        {filters.dia && (
          <>
            <input type="hidden" name="dia" value={filters.dia} />
            <button type="button" className="chip evx-daychip" onClick={() => set({ dia: undefined })} aria-label={`Quitar el día ${dayChip(filters.dia)}`}>
              {dayChip(filters.dia)} <SvgIcon name="x" />
            </button>
          </>
        )}
        {view === 'mes' && <input type="hidden" name="vista" value="mes" />}
        {!mounted && (
          <button type="submit" className="btn btn--ink btn--sm">
            {evCopy.apply}
          </button>
        )}
      </div>
    </form>
  );

  const closeDlg = () => dlg.current?.close();

  return (
    <MotionConfig reducedMotion="user">
      <div className="blk snap evx-filters" style={place({ x: '1/17', y: 4, x12: '1/13', y12: 4 })}>
        <h2 className="vh">{evCopy.filters}</h2>
        <div className="evx-bar">
          <p className="evx-count" role="status" aria-live="polite">
            {countLabel(shown)}
          </p>
          {n > 0 && (
            <a className="link-arrow evx-clear" href="/eventos" onClick={(ev) => (ev.preventDefault(), clear())}>
              <SvgIcon name="x" /> {evCopy.clear}
            </a>
          )}
          <span className="evx-spacer" />
          {mounted && phone && (
            <button type="button" className="btn btn--ink btn--sm" aria-haspopup="dialog" onClick={() => dlg.current?.showModal()}>
              <SvgIcon name="filter" /> {evCopy.filtersN(n)}
            </button>
          )}
          {mounted && wide && (
            <div className="chips" role="group" aria-label={evCopy.view}>
              <button type="button" className="chip" aria-pressed={view === 'lista'} onClick={() => setView('lista')}>
                {evCopy.list}
              </button>
              <button type="button" className="chip" aria-pressed={view === 'mes'} onClick={() => setView('mes')}>
                <SvgIcon name="cal" /> {evCopy.month}
              </button>
            </div>
          )}
        </div>
        {mounted && phone ? (
          <dialog ref={dlg} className="evx-dialog" aria-labelledby="evx-dlg-h">
            <div className="evx-dialog__top">
              <h2 id="evx-dlg-h">{evCopy.filters}</h2>
              <button type="button" className="menu-btn" onClick={closeDlg}>
                <SvgIcon name="x" /> <span>{evCopy.close}</span>
              </button>
            </div>
            <div className="evx-dialog__body">{form}</div>
            <div className="evx-dialog__foot">
              <button type="button" className="btn btn--red btn--block" onClick={closeDlg}>
                {shown ? evCopy.see(countLabel(shown)) : evCopy.close}
              </button>
              {n > 0 && (
                <button type="button" className="btn btn--sm evx-ghost" onClick={clear}>
                  {evCopy.clear}
                </button>
              )}
            </div>
          </dialog>
        ) : (
          form
        )}
      </div>

      <div className="evx-results" style={place({ x: '1/17', y: 6, x12: '1/13', y12: 6 })}>
        {monthMode ? (
          <Suspense fallback={<div className="blk snap evx-loading" />}>
            <MonthView
              events={base}
              panel={panel}
              dia={filters.dia}
              month={calMonth}
              onMonth={(m) => {
                setCalMonth(m);
                // Cambiar de mes suelta el día elegido (si era de otro mes).
                if (filters.dia && !filters.dia.startsWith(m)) set({ dia: undefined });
              }}
              onDay={(dia) => set({ dia })}
              onClear={clear}
              uniById={uniById}
              clubById={clubById}
            />
          </Suspense>
        ) : listed.length === 0 ? (
          <Empty onClear={clear} filtered={n > 0} />
        ) : (
          <LayoutGroup>
            <AnimatePresence mode="popLayout" initial={false} onExitComplete={relayout}>
              {groupByMonth(listed).map((g) => (
                <motion.section
                  layout="position"
                  key={g.key}
                  className="evx-month"
                  aria-labelledby={`evx-m-${g.key}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                >
                  <div className="evx-grid evx-grid--list">
                    <div className="blk blk--ink snap evx-mhead">
                      <h2 id={`evx-m-${g.key}`}>
                        {g.month} <span className="evx-year">{g.year}</span>
                      </h2>
                      <p className="evx-mcount">{countLabel(g.events.length)}</p>
                    </div>
                    <AnimatePresence mode="popLayout" initial={false} onExitComplete={relayout}>
                      {g.events.map((e, i) => (
                        <Cell
                          key={e.id}
                          e={e}
                          i={i}
                          uniShort={e.universityId ? uniById[e.universityId]?.short : undefined}
                          clubName={e.clubId ? clubById[e.clubId]?.name : undefined}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.section>
              ))}
            </AnimatePresence>
          </LayoutGroup>
        )}
      </div>
    </MotionConfig>
  );
}
