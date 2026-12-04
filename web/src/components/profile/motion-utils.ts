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
