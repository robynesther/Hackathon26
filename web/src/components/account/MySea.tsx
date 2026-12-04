/**
 * /mi-sea: exige sesión (si no, a /entrar?next=/mi-sea). Mis eventos, clubs
 * guardados y mis datos. Los eventos y clubs llegan del repo al compilar; de
 * la API solo vienen los ids del socio.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Member, SeaEvent } from '~/lib/domain/types';
import { getAuth } from '~/lib/auth';
import { ApiError, getApi } from '~/lib/api';
import { relayout } from '~/lib/grid';
import { dayNum, monthShort, longDate, timeRange } from '~/lib/dates';
import { mySea as M } from '~/components/join/copy';
import { Arrow, place } from '~/components/join/ui';
import '~/lib/auth/global';
import '~/components/join/join.css';
import './account.css';

export type EventLite = Pick<SeaEvent, 'id' | 'slug' | 'title' | 'startsAt' | 'endsAt' | 'timeZone' | 'venue' | 'city' | 'online' | 'status'>;
export interface ClubLite {
  id: string;
  slug: string;
  name: string;
  uni: string;
}

interface Props {
  events: EventLite[];
  clubs: ClubLite[];
  universities: { id: string; name: string }[];
  /** Ids de los próximos eventos, para sugerir cuando no hay ninguno. */
  upcomingIds: string[];
}

type State = { s: 'loading' } | { s: 'error' } | { s: 'ok'; me: Member };

export default function MySea({ events, clubs, universities, upcomingIds }: Props) {
  const [state, setState] = useState<State>({ s: 'loading' });
  const [busyId, setBusyId] = useState<string>();
  const [actionErr, setActionErr] = useState(false);

  const load = useCallback(async () => {
    setState({ s: 'loading' });
    try {
      const user = await (await getAuth()).currentUser();
      if (!user) return location.replace(`/entrar?next=${encodeURIComponent('/mi-sea')}`);
      setState({ s: 'ok', me: await getApi().getMe() });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'unauthorized') return location.replace('/entrar?next=%2Fmi-sea');
      setState({ s: 'error' });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(relayout, [state, actionErr]);

  if (state.s !== 'ok') {
    return (
      <div className="blk snap gi" style={place({ x: '6/17', y: '1/3', x12: '5/13', y12: '1/3' })} aria-busy={state.s === 'loading'}>
        {state.s === 'loading' ? (
          <p className="mono" role="status">
            {M.loading}
          </p>
        ) : (
          <div className="neterr" role="alert">
            <p className="small">{M.loadFail}</p>
            <button type="button" className="btn btn--ink btn--sm" onClick={() => void load()}>
              Reintentar
            </button>
          </div>
        )}
      </div>
    );
  }

  const me = state.me;
  const now = new Date().toISOString();
  const byId = new Map(events.map((e) => [e.id, e]));
  const mine = me.rsvpEventIds
    .map((id) => byId.get(id))
    .filter((e): e is EventLite => !!e)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const soon = mine.filter((e) => e.endsAt >= now);
  const past = mine.filter((e) => e.endsAt < now).reverse();
  const suggest = upcomingIds.map((id) => byId.get(id)).filter((e): e is EventLite => !!e && !me.rsvpEventIds.includes(e.id)).slice(0, 3);
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const saved = me.savedClubIds.map((id) => clubById.get(id)).filter((c): c is ClubLite => !!c);
  const memberOf = me.clubIds.map((id) => clubById.get(id)).filter((c): c is ClubLite => !!c);
  const uniName = me.universityId === 'otra' ? M.otherUni : (universities.find((u) => u.id === me.universityId)?.name ?? M.otherUni);
  const first = me.fullName.trim().split(/\s+/)[0] || me.email;

  async function act(id: string, fn: () => Promise<void>, update: (m: Member) => Member) {
    setBusyId(id);
    setActionErr(false);
    try {
      await fn();
      setState((s) => (s.s === 'ok' ? { s: 'ok', me: update(s.me) } : s));
    } catch {
      setActionErr(true);
    } finally {
      setBusyId(undefined);
    }
  }

  const notGoing = (id: string) =>
    act(id, () => getApi().cancelRsvp(id), (m) => ({ ...m, rsvpEventIds: m.rsvpEventIds.filter((x) => x !== id) }));
  const unsave = (id: string) =>
    act(id, () => getApi().unsaveClub(id), (m) => ({ ...m, savedClubIds: m.savedClubIds.filter((x) => x !== id) }));

  async function signOut() {
    await (await getAuth()).signOut();
    location.assign('/');
  }

  return (
    <>
      <section className="blk snap ms-data gi" aria-labelledby="ms-data-h" style={place({ x: '1/6', y: '3/4', x12: '1/5', y12: '3/4' })}>
        <p className="ms-hello">{M.hello(first)}</p>
        <h2 className="h4" id="ms-data-h">
          {M.dataH}
        </h2>
        <dl className="ms-dl">
          <div>
            <dt>{M.name}</dt>
            <dd>{me.fullName}</dd>
          </div>
          <div>
            <dt>{M.email}</dt>
            <dd className="ms-break">{me.email}</dd>
          </div>
          <div>
            <dt>{M.uni}</dt>
            <dd>{uniName}</dd>
          </div>
          {memberOf.length > 0 && (
            <div>
              <dt>{M.myClubs}</dt>
              <dd>
                {memberOf.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ', '}
                    <a href={`/clubs/${c.slug}`}>{c.name}</a>
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>
        {me.status === 'pending_email' && <span className="tag tag--pending">{M.pending}</span>}
        <div className="ms-data__actions">
          <a className="link-arrow" href="/perfil">
            {M.profile} <Arrow />
          </a>
          <button type="button" className="btn btn--ink btn--sm" onClick={signOut}>
            {M.signOut}
          </button>
        </div>
      </section>

      <section className="blk snap ms-events gi" aria-labelledby="ms-ev-h" style={place({ x: '6/17', y: '1/4', x12: '5/13', y12: '1/4' })}>
        <div className="row row--between">
          <h2 id="ms-ev-h">{M.eventsH}</h2>
          {mine.length > 0 && (
            <a className="link-arrow" href="/eventos">
              {M.eventsLink} <Arrow />
            </a>
          )}
        </div>
        {actionErr && (
          <p className="small ms-err" role="alert">
            {M.actionFail}
          </p>
        )}
        {soon.length > 0 && (
          <ul className="ms-list">
            {soon.map((e) => (
              <EventRow key={e.id} e={e}>
                {e.status !== 'cancelled' && (
                  <button type="button" className="linkbtn small" aria-busy={busyId === e.id || undefined} onClick={() => void notGoing(e.id)}>
                    {M.notGoing}
                    <span className="vh">: {e.title}</span>
                  </button>
                )}
              </EventRow>
            ))}
          </ul>
        )}
        {soon.length === 0 && (
          <>
            <p className="lead">{M.eventsEmpty}</p>
            <a className="btn btn--red" href="/eventos">
              {M.eventsLink} <Arrow />
            </a>
            {suggest.length > 0 && (
              <>
                <h3 className="h4 ms-sub">{M.suggestH}</h3>
                <ul className="ms-list">
                  {suggest.map((e) => (
                    <EventRow key={e.id} e={e} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {past.length > 0 && (
          <>
            <h3 className="h4 ms-sub">{M.past}</h3>
            <ul className="ms-list ms-list--past">
              {past.map((e) => (
                <EventRow key={e.id} e={e} />
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="blk snap ms-clubs gi" aria-labelledby="ms-cl-h" style={place({ x: '6/17', y: '4/5', x12: '5/13', y12: '4/5' })}>
        <div className="row row--between">
          <h2 id="ms-cl-h">{M.clubsH}</h2>
          <a className="link-arrow" href="/clubs">
            {M.clubsLink} <Arrow />
          </a>
        </div>
        {saved.length ? (
          <ul className="ms-list">
            {saved.map((c) => (
              <li key={c.id} className="ms-row">
                <span className="ms-mono" aria-hidden="true">
                  {c.uni}
                </span>
                <div className="ms-row__main">
                  <a className="ms-row__title" href={`/clubs/${c.slug}`}>
                    {c.name}
                  </a>
                </div>
                <button type="button" className="linkbtn small" aria-busy={busyId === c.id || undefined} onClick={() => void unsave(c.id)}>
                  {M.unsave}
                  <span className="vh">: {c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>{M.clubsEmpty}</p>
        )}
      </section>
    </>
  );
}

function EventRow({ e, children }: { e: EventLite; children?: ReactNode }) {
  const cancelled = e.status === 'cancelled';
  return (
    <li className={`ms-row${cancelled ? ' is-cancelled' : ''}`}>
      <span className="datebox" aria-hidden="true">
        <b>{dayNum(e.startsAt, e.timeZone)}</b>
        <span>{monthShort(e.startsAt, e.timeZone)}</span>
      </span>
      <div className="ms-row__main">
        <a className="ms-row__title" href={`/eventos/${e.slug}`}>
          {e.title}
        </a>
        <span className="small muted">
          {longDate(e.startsAt, e.timeZone)} · {timeRange(e)} · {e.online ? 'Online' : `${e.venue}, ${e.city}`}
        </span>
        {cancelled && <span className="tag tag--ink">{M.cancelled}</span>}
      </div>
      {children}
    </li>
  );
}
