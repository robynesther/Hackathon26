/**
 * Vista de mes de /eventos (solo desde 1072 px). Un calendario de
 * react-day-picker SIN su hoja de estilos: cada día es una casilla de la
 * retícula (7 casillas de ancho, 8 de alto con fixedWeeks). Al lado, las
 * tarjetas del día elegido o, si no hay día, las del mes.
 * Se carga en diferido (React.lazy) para no pesar en la lista.
 */
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { DayPicker, type DayButtonProps } from 'react-day-picker';
import { es } from 'react-day-picker/locale';
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react';
import type { SeaEvent } from '~/lib/domain/types';
import { relayout } from '~/lib/grid';
import EventCardView from './EventCardView';
import { countLabel, dayKey } from './filters';
import Empty from './Empty';
import type { BrowserClub, BrowserUni } from './EventsBrowser';
import { evCopy } from './copy';

interface Props {
  /** Eventos con todos los filtros menos el día. */
  events: SeaEvent[];
  /** Lo que se enseña al lado: el día elegido o el mes visible. */
  panel: SeaEvent[];
  dia?: string;
  /** `YYYY-MM` visible. */
  month: string;
  onMonth: (m: string) => void;
  onDay: (dia: string | undefined) => void;
  onClear: () => void;
  uniById: Record<string, BrowserUni>;
  clubById: Record<string, BrowserClub>;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Fecha local de DayPicker → `YYYY-MM-DD`. */
const localKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d ?? 1);
};
const monthOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

const longDay = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const monthLabel = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const Counts = createContext<Map<string, number>>(new Map());

/** Botón de día: el número arriba y un cuadrado por evento (hasta 3). */
function DayButton({ day, modifiers, children: _c, ...rest }: DayButtonProps) {
  const counts = useContext(Counts);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  const n = counts.get(localKey(day.date)) ?? 0;
  return (
    <button ref={ref} {...rest}>
      <span className="cal__n">{day.date.getDate()}</span>
      {n > 0 && (
        <span className="cal__dots" aria-hidden="true">
          {Array.from({ length: Math.min(n, 3) }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
    </button>
  );
}

export default function MonthView({ events, panel, dia, month, onMonth, onDay, onClear, uniById, clubById }: Props) {
  const reduce = useReducedMotion();
  const calRef = useRef<HTMLDivElement>(null);
  const prev = useRef(month);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) {
      const k = dayKey(e.startsAt, e.timeZone);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [events]);

  const today = useMemo(() => new Date(), []);
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastKey = events.at(-1) ? dayKey(events.at(-1)!.startsAt) : undefined;
  const last = lastKey && lastKey.slice(0, 7) > monthOf(first) ? fromKey(lastKey.slice(0, 7)) : first;

  // Cambio de mes: la rejilla de semanas entra desde el lado hacia el que vas.
  useEffect(() => {
    if (prev.current === month) return;
    const dir = month > prev.current ? 1 : -1;
    prev.current = month;
    relayout();
    const body = calRef.current?.querySelector('tbody');
    if (!body || reduce) return;
    animate(body, { x: [dir * 40, 0], opacity: [0, 1] }, { duration: 0.32, ease: [0.16, 1, 0.3, 1] });
  }, [month, reduce]);

  useEffect(() => relayout(), [panel.length, dia]);

  const selected = dia ? fromKey(dia) : undefined;
  const title = dia ? cap(longDay.format(fromKey(dia))) : cap(monthLabel.format(fromKey(month)));

  return (
    <div className="evx-mview">
      <div className="blk snap cal" ref={calRef}>
        <Counts.Provider value={counts}>
          <DayPicker
            mode="single"
            locale={es}
            weekStartsOn={1}
            fixedWeeks
            showOutsideDays
            month={fromKey(month)}
            onMonthChange={(d) => onMonth(monthOf(d))}
            startMonth={first}
            endMonth={last}
            selected={selected}
            onSelect={(d) => onDay(d ? localKey(d) : undefined)}
            disabled={(d) => !counts.has(localKey(d))}
            modifiers={{ past: { before: today }, hasEvents: (d: Date) => counts.has(localKey(d)) }}
            modifiersClassNames={{ past: 'is-past', hasEvents: 'has-ev' }}
            components={{ DayButton }}
            labels={{
              labelDayButton: (date, mods) => {
                const n = counts.get(localKey(date)) ?? 0;
                return `${longDay.format(date)}${mods.today ? ', hoy' : ''}${n ? `, ${countLabel(n).toLowerCase()}` : ''}`;
              },
            }}
          />
        </Counts.Provider>
      </div>

      <div className="evx-panel">
        <div className="evx-grid evx-grid--8">
          <div className="blk snap evx-phead">
            <h2 aria-live="polite">{title}</h2>
            <div className="evx-phead__row">
              <span className="mono evx-pcount">{countLabel(panel.length)}</span>
              {dia ? (
                <button type="button" className="chip" onClick={() => onDay(undefined)}>
                  {evCopy.wholeMonth}
                </button>
              ) : (
                panel.length > 0 && <span className="small muted">{evCopy.pickDay}</span>
              )}
            </div>
          </div>
          <AnimatePresence mode="popLayout" initial={false} onExitComplete={relayout}>
            {panel.map((e) => (
              <motion.div
                layout
                key={e.id}
                className="evx-cell"
                initial={{ opacity: 0, x: -6, y: -6 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              >
                <EventCardView
                  event={e}
                  uniShort={e.universityId ? uniById[e.universityId]?.short : undefined}
                  clubName={e.clubId ? clubById[e.clubId]?.name : undefined}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {panel.length === 0 && <Empty onClear={onClear} text={evCopy.emptyMonth} />}
      </div>
    </div>
  );
}
