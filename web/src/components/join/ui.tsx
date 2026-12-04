/**
 * Piezas de formulario de React sobre las clases del design system
 * (.field, .input, .select, .check, .btn). Las usan /unirme, /entrar y Mi SEA.
 */
import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { join } from './copy';

/** `false` en el HTML del servidor y en el primer render del cliente; luego `true`. */
export function useHydrated(): boolean {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

/** Colocación de un bloque en la retícula (--x/--y en 16 columnas, --x12/--y12 en 12). */
export function place(p: { x?: string; y?: string; x12?: string; y12?: string }): CSSProperties {
  const s: Record<string, string> = {};
  if (p.x) s['--x'] = p.x;
  if (p.y) s['--y'] = p.y;
  if (p.x12) s['--x12'] = p.x12;
  if (p.y12) s['--y12'] = p.y12;
  return s as CSSProperties;
}

export interface ControlAria {
  id: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

interface FieldProps {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  /** Pieza extra bajo el control (contador de caracteres…), con su propio id. */
  extra?: { id: string; node: ReactNode };
  children: (aria: ControlAria) => ReactNode;
}

/** Etiqueta arriba, pista y error debajo, enlazados con aria-describedby. */
export function Field({ id, label, error, hint, optional, extra, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId, extra?.id].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field${error ? ' is-invalid' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {optional && <span className="field__opt"> {join.optional}</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {(hint || extra) && (
        <div className="field__under">
          {hint && (
            <p className="field__hint" id={hintId}>
              {hint}
            </p>
          )}
          {extra && <span id={extra.id}>{extra.node}</span>}
        </div>
      )}
      {error && (
        <p className="field__error" id={errId}>
          {error}
        </p>
      )}
    </div>
  );
}

/** Lleva el foco al control con ese id y lo centra en pantalla. */
export function focusField(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  (el.closest('.field, .check, fieldset') ?? el).scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.focus({ preventScroll: true });
}

interface SummaryProps {
  items: { id: string; message: string }[];
  ref?: Ref<HTMLDivElement>;
}

/** Resumen de errores: recibe el foco tras un envío fallido y enlaza a cada campo. */
export function ErrorSummary({ items, ref }: SummaryProps) {
  if (!items.length) return null;
  return (
    <div className="errsum" ref={ref} tabIndex={-1} aria-labelledby="errsum-h">
      <h2 className="h4" id="errsum-h">
        {join.summaryH(items.length)}
      </h2>
      <ul className="errsum__list">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              onClick={(e) => {
                e.preventDefault();
                focusField(it.id);
              }}
            >
              {it.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ConsentProps {
  id: string;
  checked: boolean;
  error?: string;
  onChange: (v: boolean) => void;
}

/** Casilla RGPD, sin marcar por defecto, con enlace a /privacidad en otra pestaña. */
export function Consent({ id, checked, error, onChange }: ConsentProps) {
  const errId = `${id}-err`;
  return (
    <div className={`field consent${error ? ' is-invalid' : ''}`}>
      <label className="check" htmlFor={id}>
        <input
          type="checkbox"
          id={id}
          name="consent"
          required
          checked={checked}
          onChange={(e) => onChange(e.currentTarget.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
        />
        <span className="check__box" aria-hidden="true" />
        <span className="check__text small">
          <span>
            {join.consentA}
            <a href="/privacidad" target="_blank" rel="noopener">
              {join.consentLink}
              <span className="vh"> (se abre en otra pestaña)</span>
            </a>
            {join.consentB}
          </span>
        </span>
      </label>
      {error && (
        <p className="field__error" id={errId}>
          {error}
        </p>
      )}
    </div>
  );
}

/** Trampa para bots: invisible y fuera del orden de tabulación. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        No rellenes este campo
        <input type="text" name="fax" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.currentTarget.value)} />
      </label>
    </div>
  );
}

export function SubmitButton({ busy, children, className = 'btn btn--red' }: { busy: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="submit" className={className} aria-busy={busy || undefined}>
      {busy ? join.sending : children}
    </button>
  );
}

/** Flecha tipográfica del sprite de iconos (Icons.astro está en todas las páginas). */
export function Arrow() {
  return (
    <svg className="icon" aria-hidden="true">
      <use href="#i-arrow" />
    </svg>
  );
}
