declare global {
  interface Window { seaLayout?: () => void }
}

/**
 * Vuelve a cuadrar los bloques con la retícula (sea.js). Llámalo desde una
 * isla de React después de que cambie su altura: al filtrar, al cambiar de
 * mes o al pasar de paso en un formulario.
 */
export function relayout(): void {
  if (typeof window !== 'undefined') window.seaLayout?.();
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
