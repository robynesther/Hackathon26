import { useEffect, useRef } from 'react';
import { join as J } from './copy';

export type NetKind = 'network' | 'server' | 'rate';

/** Aviso de envío fallido con «Reintentar». Lo que escribiste sigue en el formulario. */
export default function NetError({ kind, onRetry, busy }: { kind: NetKind; onRetry: () => void; busy: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const text = kind === 'network' ? J.netText : kind === 'rate' ? J.rateText : J.serverText;
  return (
    <div className="neterr" role="alert" tabIndex={-1} ref={ref}>
      <p className="h4">{J.netH}</p>
      <p className="small">{text}</p>
      <button type="button" className="btn btn--ink btn--sm" aria-busy={busy || undefined} onClick={onRetry}>
        {busy ? J.sending : J.retry}
      </button>
    </div>
  );
}
