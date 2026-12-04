import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { PlayerProfile } from '~/lib/domain/types';
import type { Tier } from '~/lib/profile/progress';
import { SEASON } from '~/lib/collectibles/catalog';
import { linkedinShort } from '~/lib/profile/linkedin';
import { QrCode } from './QrCode';
import { Tilt } from './Tilt';
import { EASE_OUT } from './motion-utils';
import { t } from './copy';

export interface PlayerCardData {
  profile: PlayerProfile;
  tier: { id: Tier; label: string };
  rating: number;
  initials: string;
  universityShort: string;
  clubName?: string;
  since: string;
  stats: { eve: number; pts: number; clb: number; crt: number; cmp: number };
}

export function PlayerCard({ data }: { data: PlayerCardData }) {
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const { profile: p, tier, stats } = data;
  const statKeys = ['eve', 'pts', 'clb', 'crt', 'cmp'] as const;

  // El giro se lleva a mano: cada cara se oculta al pasar de canto (90°) en vez
  // de fiarse de backface-visibility, que Chrome deja de aplicar a las capas que
  // promueve mientras la carta se inclina y deja ver la otra cara a través.
  const rotateY = useSpring(0, { stiffness: 160, damping: 18 });
  useEffect(() => {
    if (reduce) rotateY.jump(flipped ? 180 : 0);
    else rotateY.set(flipped ? 180 : 0);
  }, [flipped, reduce, rotateY]);
  const backShown = (deg: number) => {
    const a = ((deg % 360) + 360) % 360;
    return a > 90 && a < 270;
  };
  const faceVis = useTransform(rotateY, (d) => (backShown(d) ? 'hidden' : 'visible'));
  const backVis = useTransform(rotateY, (d) => (backShown(d) ? 'visible' : 'hidden'));

  return (
    <motion.div
      className="pstage__deal"
      initial={reduce ? false : { y: 90, rotate: -9, opacity: 0 }}
      animate={{ y: 0, rotate: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.15 }}
    >
      <Tilt className={`pcard-tilt ${flipped ? 'is-flipped' : ''}`}>
        <button
          type="button"
          className={`pcard t-${tier.id}`}
          aria-pressed={flipped}
          aria-label={`${t.card.label}: ${p.displayName}, ${tier.label}, media ${data.rating}. ${t.card.flip}.`}
          onClick={() => setFlipped((f) => !f)}
        >
          <motion.span className="pcard__flip" style={{ rotateY }}>
            {/* Cara */}
            <motion.span className="pcard__face" style={{ visibility: faceVis }}>
              <span className="pcard__top">
                <span className="pcard__rate">
                  <b>{data.rating}</b>
                  <small>{t.card.rating}</small>
                </span>
                <span className="pcard__tier">{tier.label}</span>
                <span className="pcard__mark">SEA</span>
              </span>
              <span className="pcard__art">
                <span className="pcard__dots" />
                <span className="pcard__mono">{data.initials}</span>
                <span className="pcard__role">{p.role}</span>
              </span>
              <span className="pcard__name">{p.displayName}</span>
              <span className="pcard__meta">
                {data.universityShort}
                {data.clubName ? ` · ${data.clubName}` : ''}
              </span>
              <span className="pcard__stats">
                {statKeys.map((k) => (
                  <span key={k}>
                    <b>{stats[k]}</b>
                    <small>{t.card.statsShort[k]}</small>
                  </span>
                ))}
              </span>
              <span className="pcard__foot">
                <span>{t.card.season(SEASON)}</span>
                <span>{t.card.member(p.memberNumber)}</span>
              </span>
              <span className="pcard__sheen" />
            </motion.span>

            {/* Dorso */}
            <motion.span className="pcard__back" style={{ visibility: backVis }}>
              <span className="pcard__mark pcard__mark--inv">SEA</span>
              <span className="pcard__backname">{p.displayName}</span>
              <span className="pcard__facts">
                <span>
                  <small>{t.card.since}</small>
                  {data.since}
                </span>
                {data.clubName && (
                  <span>
                    <small>{t.card.club}</small>
                    {data.clubName}
                  </span>
                )}
                <span>
                  <small>{t.card.interests}</small>
                  {p.interests.length ? p.interests.join(' · ') : '—'}
                </span>
              </span>
              {p.linkedin ? (
                <span className="pcard__qr">
                  <span className="pcard__qrbox">
                    <QrCode value={p.linkedin} />
                  </span>
                  <span className="pcard__qrtxt">
                    <small>LinkedIn</small>
                    {t.card.qr}
                    <span className="pcard__qrurl">{linkedinShort(p.linkedin)}</span>
                  </span>
                </span>
              ) : (
                <span className="pcard__qr pcard__qr--empty">
                  <span className="pcard__qrbox" />
                  <span className="pcard__qrtxt">
                    <small>LinkedIn</small>
                    {t.card.noQr}
                  </span>
                </span>
              )}
              <span className="pcard__foot">
                <span>{t.card.member(p.memberNumber)}</span>
                <span>{t.card.season(SEASON)}</span>
              </span>
            </motion.span>
          </motion.span>
        </button>
      </Tilt>
    </motion.div>
  );
}
