/**
 * Gemelo en React de ClubCard.astro, para la isla del directorio (que
 * necesita poseer las tarjetas para animar el filtrado). Mismo HTML, mismas
 * clases, estilos en club-card.css. Si cambias uno, cambia el otro.
 */
import type { Club, University } from '~/lib/domain/types';
import { labels } from '~/i18n/es';
import './club-card.css';

interface Props {
  club: Club;
  university?: University;
}

export default function ClubTile({ club: c, university: u }: Props) {
  return (
    <article className="blk blk--link snap clc">
      <div className="clc__top">
        <span className="clc__mono" aria-hidden="true" style={{ viewTransitionName: `club-${c.slug}-mono` }}>
          {u?.short ?? '·'}
        </span>
        {c.sample && (
          <span className="tag tag--pending" title={labels.sampleTitle}>
            {labels.sample}
          </span>
        )}
      </div>
      <h3 className="clc__name">
        <a className="stretch" href={`/clubs/${c.slug}`}>
          {c.name}
        </a>
      </h3>
      {u && (
        <p className="small clc__uni">
          {u.name} · {u.city}
        </p>
      )}
      <p className="clamp-2">{c.tagline}</p>
      <div className="clc__foot">
        <span className="link-arrow" aria-hidden="true">
          Ver club{' '}
          <svg className="icon" aria-hidden="true">
            <use href="#i-arrow" />
          </svg>
        </span>
      </div>
    </article>
  );
}
