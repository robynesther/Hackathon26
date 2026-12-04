import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/** Cuenta de 0 al valor una vez, con frenada. Con movimiento reducido, directo. */
export function useCountUp(value: number, delay = 0.25): number {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const c = animate(from.current, value, {
      duration: 1.1,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        from.current = v;
        setShown(Math.round(v));
      },
    });
    return () => c.stop();
  }, [value, reduce, delay]);
  return shown;
}

/** Puntos de un polígono con dientes arriba y abajo: el borde dentado del sobre. */
export function crimpPath(teeth = 18, depth = 2.4): string {
  const pts: string[] = [];
  const step = 100 / teeth;
  for (let i = 0; i <= teeth; i++) pts.push(`${(i * step).toFixed(2)}% ${i % 2 ? depth : 0}%`);
  for (let i = teeth; i >= 0; i--) pts.push(`${(i * step).toFixed(2)}% ${i % 2 ? 100 - depth : 100}%`);
  return `polygon(${pts.join(',')})`;
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/* --- Silueta del sobre ------------------------------------------------------
   Un sobre de verdad: soldadura dentada arriba y abajo, una muesca a la
   izquierda donde empieza el corte y una línea de rasgado irregular (siempre
   la misma, para que la tira y el cuerpo encajen). Todo en % de la caja. */

/** Altura (en % del sobre) de la línea por la que se rasga. */
export const TEAR_Y = 14;
const TEETH = 24;
const DEPTH = 1.6;
const NOTCH = 1.5;

/** Puntos del rasgado, de izquierda a derecha, empezando en la punta de la muesca. */
const TEAR: [number, number][] = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const pts: [number, number][] = [[3.5, TEAR_Y]];
  const n = 30;
  for (let i = 1; i <= n; i++) {
    const x = 3.5 + (i / n) * 96.5;
    pts.push([x, TEAR_Y + (i % 2 ? 0.75 : -0.55) + (rnd() - 0.5) * 1.1]);
  }
  return pts;
})();

const pt = ([x, y]: [number, number]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`;

function teeth(top: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= TEETH; i++) {
    const x = (i / TEETH) * 100;
    out.push([x, top ? (i % 2 ? DEPTH : 0) : i % 2 ? 100 - DEPTH : 100]);
  }
  return top ? out : out.reverse();
}

const shift = (pts: [number, number][], dy: number) => pts.map(([x, y]) => [x, y + dy] as [number, number]);

/** El sobre entero, la tira de arriba o el cuerpo (un pelo solapado bajo la tira). */
export function packClip(part: 'whole' | 'top' | 'body'): string {
  const notchTop: [number, number] = [0, TEAR_Y - NOTCH];
  const notchBot: [number, number] = [0, TEAR_Y + NOTCH];
  let pts: [number, number][];
  if (part === 'whole') pts = [...teeth(true), ...teeth(false), notchBot, [3.5, TEAR_Y], notchTop];
  else if (part === 'top') pts = [...teeth(true), ...[...TEAR].reverse(), notchTop];
  else pts = [notchBot, TEAR[0]!, ...shift(TEAR.slice(1), -0.35), ...teeth(false)];
  return `polygon(${pts.map(pt).join(',')})`;
}

/** Banda fina que sigue el rasgado: el canto blanco del papel de aluminio roto. */
export function tearEdgeClip(side: 'top' | 'body', width = 1.1): string {
  const line = side === 'body' ? shift(TEAR, -0.35) : TEAR;
  const other = shift(line, side === 'body' ? width : -width);
  return `polygon(${[...line, ...other.reverse()].map(pt).join(',')})`;
}
