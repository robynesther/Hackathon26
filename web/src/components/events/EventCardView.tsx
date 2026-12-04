/**
 * La tarjeta de EventCard.astro en React, para la isla de /eventos (que
 * filtra y reordena sin recargar). Mismo marcado, mismas clases, mismos
 * nombres de transición de vista. Si cambias una, cambia la otra.
 */
import type { CSSProperties } from 'react';
import type { SeaEvent } from '~/lib/domain/types';
import { EVENT_TYPE_LABEL } from '~/lib/domain/types';
import { dayNum, monthShort, timeRange, weekday, spotsLeft } from '~/lib/dates';
import { labels } from '~/i18n/es';
import { evCopy } from './copy';
import './event-card.css';

export function SvgIcon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

interface Props {
  event: SeaEvent;
  uniShort?: string;
  clubName?: string;
  style?: CSSProperties;
  /** Entrada «pegar el póster» al verla por primera vez (motion.css). */
  reveal?: boolean;
}

export default function EventCardView({ event: e, uniShort, clubName, style, reveal }: Props) {
  const left = spotsLeft(e);
  const vt = `ev-${e.slug}`;
  const cancelled = e.status === 'cancelled';
  return (
    <article
      className={`blk blk--link snap evc${cancelled ? ' evc--cancelled' : ''}`}
      style={style}
      data-reveal={reveal ? '' : undefined}
    >
      <div className="evc__top">
        <span className="datebox" style={{ viewTransitionName: `${vt}-date` } as CSSProperties}>
          <b>{dayNum(e.startsAt, e.timeZone)}</b>
          <span>{monthShort(e.startsAt, e.timeZone)}</span>
        </span>
        <div className="evc__tags">
          {cancelled && <span className="tag tag--ink">{evCopy.cancelled}</span>}
          <span className="tag tag--ink">{EVENT_TYPE_LABEL[e.type]}</span>
          <span className="tag">{uniShort ?? 'SEA'}</span>
        </div>
      </div>
      <h3 className="evc__title" style={{ viewTransitionName: `${vt}-title` } as CSSProperties}>
        <a className="stretch" href={`/eventos/${e.slug}`}>
          {e.title}
        </a>
      </h3>
      <p className="small evc__when">
        <span className="cap">{weekday(e.startsAt, e.timeZone)}</span> · {timeRange(e)}
      </p>
      <ul className="meta evc__meta" role="list">
        <li>
          <SvgIcon name="pin" />
          {e.venue}
          {e.city && e.venue !== e.city ? `, ${e.city}` : ''}
        </li>
        {clubName && (
          <li>
            <SvgIcon name="users" />
            {clubName}
          </li>
        )}
      </ul>
      <div className="evc__foot">
        {!cancelled &&
          (left === 0 ? (
            <span className="tag tag--ink">{labels.full}</span>
          ) : (
            left != null && <span className="mono evc__spots">{labels.spots(left)}</span>
          ))}
        {!cancelled && e.free && <span className="mono evc__spots">{labels.free}</span>}
        {e.sample && (
          <span className="tag tag--pending" title={labels.sampleTitle}>
            {labels.sample}
          </span>
        )}
      </div>
    </article>
  );
}
