/** Estado vacío de /eventos: sin resultados con estos filtros, o sin eventos. */
import { evCopy } from './copy';

export default function Empty({ onClear, filtered = true, text = evCopy.emptyText }: { onClear: () => void; filtered?: boolean; text?: string }) {
  return (
    <div className="evx-grid">
      <div className="blk snap evx-empty">
        <h2>{filtered ? evCopy.empty : evCopy.none}</h2>
        <p>{filtered ? text : evCopy.noneText}</p>
        {filtered && (
          <a className="btn btn--ink" href="/eventos" onClick={(ev) => (ev.preventDefault(), onClear())}>
            {evCopy.clear}
          </a>
        )}
      </div>
    </div>
  );
}
