import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { CollectibleCard, PlayerProfile } from '~/lib/domain/types';
import type { AuthUser } from '~/lib/auth/types';
import { getAuth } from '~/lib/auth';
import { getProfileStore, INTERESTS } from '~/lib/profile/store';
import { initials, rating, tierOf, totalPoints, uniqueCards } from '~/lib/profile/progress';
import { linkedinShort, linkedinUrl } from '~/lib/profile/linkedin';
import { CATALOG, RARITIES, RARITY_LABEL } from '~/lib/collectibles/catalog';
import { relayout } from '~/lib/grid';
import { PlayerCard } from './PlayerCard';
import { PackArt, PackOpening } from './PackOpening';
import { Binder } from './Binder';
import { EASE_OUT, useCountUp } from './motion-utils';
import { t } from './copy';
import './profile.css';

interface Ref {
  id: string;
  short?: string;
  name: string;
}
interface Props {
  universities: Ref[];
  clubs: Ref[];
}

const monthYear = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date(iso)).replace('.', '');
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).format(new Date(iso)).replace('.', '');

function SampleTag() {
  return (
    <span className="tag tag--pending" title={t.sampleTitle}>
      {t.sample}
    </span>
  );
}

/* --- Puntos ---------------------------------------------------------------- */

function Points({ profile }: { profile: PlayerProfile }) {
  const reduce = useReducedMotion();
  const total = totalPoints(profile);
  const shown = useCountUp(total);
  const tier = tierOf(total);
  return (
    <div className="blk blk--ink snap pts" style={{ '--x': '12/17', '--y': '1/4', '--x12': '1/8', '--y12': '4/7' } as never}>
      <h2 className="vh">{t.points.h}</h2>
      <p className="pts__total">
        <b>{shown}</b> <span>{t.points.unit}</span>
      </p>
      <div className="pts__tiers" aria-hidden="true">
        <motion.i
          className="pts__fill"
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: tier.progress }}
          transition={{ duration: 1.1, delay: 0.35, ease: EASE_OUT }}
        />
      </div>
      <p className="pts__next">
        <span className="tag">{tier.current.label}</span>
        <span>{tier.next ? t.points.toNext(tier.toNext, tier.next.label) : t.points.max}</span>
      </p>
    </div>
  );
}

function Ledger({ profile }: { profile: PlayerProfile }) {
  return (
    <div className="blk snap ledger" style={{ '--x': '12/17', '--y': '4/11', '--x12': '1/13', '--y12': '13/19' } as never}>
      <h2 className="h4">{t.points.ledgerH}</h2>
      <p className="small muted">{t.points.ledgerLead}</p>
      {profile.points.length === 0 ? (
        <p>{t.points.empty}</p>
      ) : (
        <ol className="ledger__list">
          {profile.points.map((a, i) => (
            <motion.li
              key={a.id}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 + i * 0.06, duration: 0.35, ease: EASE_OUT }}
            >
              <b className="ledger__amt">+{a.amount}</b>
              <span className="ledger__what">
                {a.note}
                <small>
                  {a.by} · <time dateTime={a.at}>{shortDate(a.at)}</time>
                </small>
              </span>
            </motion.li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* --- Intereses ------------------------------------------------------------- */

function Interests({ user, profile, onChange }: { user: AuthUser; profile: PlayerProfile; onChange(p: PlayerProfile): void }) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function toggle(tag: string) {
    const on = profile.interests.includes(tag);
    const next = on ? profile.interests.filter((x) => x !== tag) : [...profile.interests, tag];
    onChange({ ...profile, interests: next });
    setStatus('saving');
    try {
      onChange(await getProfileStore().setInterests(user, next));
      setStatus('saved');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus('idle'), 1600);
    } catch {
      onChange(profile);
      setStatus('error');
    }
  }

  return (
    <div className="blk snap ints" style={{ '--x': '1/7', '--y': '4/8', '--x12': '1/8', '--y12': '7/12' } as never}>
      <div className="row row--between">
        <h2 className="h4">{t.interests.h}</h2>
        <span className={`ints__status is-${status}`} role="status">
          {status === 'saving' ? t.interests.saving : status === 'saved' ? t.interests.saved : status === 'error' ? t.interests.error : ''}
        </span>
      </div>
      <p className="small muted">{t.interests.lead}</p>
      <div className="chips ints__chips">
        {INTERESTS.map((tag) => {
          const on = profile.interests.includes(tag);
          return (
            <motion.button
              key={tag}
              type="button"
              className="chip ints__chip"
              aria-pressed={on}
              onClick={() => toggle(tag)}
              whileTap={{ scale: 0.94 }}
            >
              <svg className="icon ints__check" aria-hidden="true">
                <use href="#i-check" />
              </svg>
              {tag}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* --- LinkedIn ------------------------------------------------------------- */

function Linkedin({ user, profile, onChange }: { user: AuthUser; profile: PlayerProfile; onChange(p: PlayerProfile): void }) {
  const [value, setValue] = useState(profile.linkedin ? linkedinShort(profile.linkedin) : '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'invalid' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const url = value.trim() ? linkedinUrl(value) : null;
    if (value.trim() && !url) return setStatus('invalid');
    if (url === (profile.linkedin ?? null)) return;
    setStatus('saving');
    try {
      const next = await getProfileStore().setLinkedin(user, url);
      onChange(next);
      setValue(url ? linkedinShort(url) : '');
      setStatus('saved');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus('idle'), 1600);
    } catch {
      setStatus('error');
    }
  }

  const msg = { idle: '', saving: t.linkedin.saving, saved: t.linkedin.saved, invalid: t.linkedin.invalid, error: t.linkedin.error }[status];
  return (
    <form className="blk snap lkd" onSubmit={save} noValidate style={{ '--x': '1/7', '--y': '8/11', '--x12': '8/13', '--y12': '9/13' } as never}>
      <div className="row row--between">
        <h2 className="h4">
          <label htmlFor="lkd-url">{t.linkedin.h}</label>
        </h2>
        <span className={`ints__status is-${status === 'invalid' ? 'error' : status}`} id="lkd-status" role="status">
          {msg}
        </span>
      </div>
      <p className="small muted" id="lkd-lead">{t.linkedin.lead}</p>
      <div className="lkd__row">
        <input
          id="lkd-url"
          className="input lkd__input"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          placeholder={t.linkedin.placeholder}
          value={value}
          aria-invalid={status === 'invalid' || undefined}
          aria-describedby="lkd-lead lkd-status"
          onChange={(e) => {
            setValue(e.target.value);
            if (status === 'invalid') setStatus('idle');
          }}
        />
        <button type="submit" className="btn btn--ink btn--sm">
          {t.linkedin.save}
        </button>
      </div>
    </form>
  );
}

/* --- Colección ------------------------------------------------------------- */

function Collection({
  user,
  profile,
  onChange,
}: {
  user: AuthUser;
  profile: PlayerProfile;
  onChange(p: PlayerProfile): void;
}) {
  const reduce = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const pending = useRef<Set<string>>(new Set());
  const have = uniqueCards(profile);
  const byRarity = RARITIES.map((r) => {
    const all = CATALOG.filter((c) => c.rarity === r);
    return { r, have: all.filter((c) => profile.collection[c.id]).length, total: all.length };
  });

  async function openPack(): Promise<CollectibleCard[]> {
    const before = profile.collection;
    const { profile: next, cards } = await getProfileStore().openPack(user);
    for (const c of cards) if (!before[c.id]) pending.current.add(c.id);
    onChange(next);
    return cards;
  }

  function close() {
    setOpening(false);
    // Las nuevas se pegan en el álbum al volver.
    setFresh(new Set(pending.current));
    pending.current = new Set();
    requestAnimationFrame(() => relayout());
  }

  return (
    <section className="sec" aria-labelledby="h-coll">
      <div className="col grid pf-coll">
        <div className="blk blk--ink snap coll-head" style={{ '--x': '1/7', '--y': '1/4', '--x12': '1/13', '--y12': '1/4' } as never}>
          <h2 id="h-coll">{t.collection.h}</h2>
          <p className="coll-head__count">{t.collection.count(have, CATALOG.length)}</p>
          <ul className="coll-head__rar">
            {byRarity.map((x) => (
              <li key={x.r}>
                <span>{RARITY_LABEL[x.r]}</span>
                <b>
                  {x.have}/{x.total}
                </b>
                <i aria-hidden="true">
                  <motion.b
                    initial={reduce ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: x.have / x.total }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: EASE_OUT }}
                  />
                </i>
              </li>
            ))}
          </ul>
        </div>

        <div className="blk snap packs" style={{ '--x': '7/17', '--y': '1/4', '--x12': '1/13', '--y12': '4/8' } as never}>
          <button
            type="button"
            className="packs__stack"
            onClick={() => profile.packs > 0 && setOpening(true)}
            disabled={profile.packs <= 0}
            aria-label={t.collection.open}
            data-n={Math.min(profile.packs, 3)}
          >
            {Array.from({ length: Math.max(1, Math.min(profile.packs, 3)) }, (_, i) => (
              <PackArt key={i} className={`packs__p packs__p${i} ${profile.packs <= 0 ? 'is-empty' : ''}`} />
            ))}
          </button>
          <div className="packs__copy">
            <div className="row">
              <h3 className="packs__h">{profile.packs > 0 ? t.collection.packsH(profile.packs) : t.collection.packsNone}</h3>
              {profile.sample && <SampleTag />}
            </div>
            <p className="small muted">{t.collection.packsLead}</p>
            <button type="button" className="btn btn--ink btn--sm" disabled={profile.packs <= 0} onClick={() => setOpening(true)}>
              {t.collection.open}
            </button>
          </div>
        </div>

        <div className="binder-wrap" style={{ '--x': '1/17', '--y': '4/13', '--x12': '1/13', '--y12': '8/20' } as never}>
          <Binder collection={profile.collection} fresh={fresh} />
        </div>
      </div>

      <PackOpening isOpen={opening} packs={profile.packs} owned={profile.collection} onOpenPack={openPack} onClose={close} />
    </section>
  );
}

/* --- Página ---------------------------------------------------------------- */

export default function ProfileApp({ universities, clubs }: Props) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const auth = await getAuth();
      const u = await auth.currentUser();
      if (!u) {
        location.replace(`/entrar?next=${encodeURIComponent('/perfil')}`);
        return;
      }
      const p = await getProfileStore().load(u);
      if (!alive) return;
      setUser(u);
      setProfile(p);
    })();
    const onAuth = (e: CustomEvent<{ signedIn: boolean }>) => {
      if (!e.detail.signedIn) location.replace('/entrar');
    };
    window.addEventListener('sea:auth', onAuth);
    return () => {
      alive = false;
      window.removeEventListener('sea:auth', onAuth);
    };
  }, []);

  useEffect(() => {
    if (profile) requestAnimationFrame(() => relayout());
  }, [profile]);

  const card = useMemo(() => {
    if (!profile) return null;
    const uni = universities.find((u) => u.id === profile.universityId);
    const club = clubs.find((c) => c.id === profile.clubId);
    const pts = totalPoints(profile);
    return {
      profile,
      tier: tierOf(pts).current,
      rating: rating(profile),
      initials: initials(profile.displayName),
      universityShort: uni?.short ?? 'SEA',
      clubName: club?.name,
      since: monthYear(profile.memberSince),
      stats: {
        eve: profile.eventsAttended,
        pts,
        clb: profile.clubId ? 1 : 0,
        crt: uniqueCards(profile),
        cmp: profile.campusesVisited,
      },
    };
  }, [profile, universities, clubs]);

  if (!user || !profile || !card) {
    return (
      <section className="sec--tight">
        <div className="col grid">
          <div className="blk blk--ink snap" style={{ '--x': '1/7', '--y': '1/3', '--x12': '1/8', '--y12': '1/3' } as never}>
            <p className="pf-loading">{t.loading}</p>
          </div>
        </div>
      </section>
    );
  }

  const first = profile.displayName.split(/\s+/)[0]!;
  const signOut = async () => {
    await (await getAuth()).signOut();
    location.href = '/';
  };

  return (
    <>
      <section className="sec--tight" aria-labelledby="h-me">
        <div className="col grid pf-top">
          <div className="blk blk--ink snap hello" style={{ '--x': '1/7', '--y': '1/4', '--x12': '1/8', '--y12': '1/4' } as never}>
            <h1 id="h-me" className="hello__h" style={{ '--n': t.hello(first).length } as never}>
              {t.hello(first)}
            </h1>
            <p className="hello__meta">
              {profile.role} · {card.universityShort} · {t.since(card.since)}
            </p>
            <div className="row hello__row">
              {profile.sample && <SampleTag />}
              <button type="button" className="hello__out" onClick={signOut}>
                {t.signOut}
              </button>
            </div>
          </div>

          <div className="pstage" style={{ '--x': '7/12', '--y': '1/8', '--x12': '8/13', '--y12': '1/8' } as never}>
            <PlayerCard data={card} />
          </div>
          <p className="blk blk--band pstage__hint" style={{ '--x': '7/12', '--y': '8/11', '--x12': '8/13', '--y12': '8/9' } as never}>
            {t.card.hint}
          </p>

          <Points profile={profile} />
          <Interests user={user} profile={profile} onChange={setProfile} />
          <Linkedin user={user} profile={profile} onChange={setProfile} />
          <Ledger profile={profile} />
        </div>
      </section>

      <Collection user={user} profile={profile} onChange={setProfile} />
    </>
  );
}
