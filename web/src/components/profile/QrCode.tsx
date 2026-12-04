import { useMemo } from 'react';
import { encode } from 'uqr';

/**
 * QR en SVG: un solo trazo con los módulos oscuros, sin borde propio (el
 * margen blanco lo pone quien lo usa). Colores por `currentColor`.
 */
export function QrCode({ value, className }: { value: string; className?: string }) {
  const { size, d } = useMemo(() => {
    const { size, data } = encode(value, { ecc: 'M', border: 0 });
    let d = '';
    data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
    return { size, d };
  }, [value]);
  return (
    <svg className={className} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  );
}
