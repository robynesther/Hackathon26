import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { CollectibleCard } from '~/lib/domain/types';
import { PACK_SIZE } from '~/lib/collectibles/packs';
import { RARITY_LABEL, SEASON } from '~/lib/collectibles/catalog';
import { CardBack, CardFace } from './CollectibleCard';
import { EASE_OUT, crimpPath } from './motion-utils';
import { t } from './copy';

interface Props {
  isOpen: boolean;
  packs: number;
  /** Copias que había de cada carta antes de abrir (para «Nueva» / «Repetida»). */
  owned: Record<string, number>;
  onOpenPack(): Promise<CollectibleCard[]>;
  onClose(): void;
}

type Phase = 'pack' | 'tearing' | 'cards';

const CRIMP = crimpPath(22, 2.2);

/** Cuadraditos de papel que salen al revelar una carta épica o legendaria. */
function Burst({ big }: { big: boolean }) {
  const bits = useMemo(
    () =>
      Array.from({ length: big ? 22 : 14 }, (_, i) => {
        const a = (i / (big ? 22 : 14)) * Math.PI * 2 + Math.random() * 0.4;
        const d = 90 + Math.random() * (big ? 120 : 70);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d - 30, r: Math.random() * 360, s: 6 + Math.random() * 8, tone: i % 3 };
      }),
    [big],
  );
  return (
    <span className="burst" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.i
          key={i}
          className={`burst__bit b${b.tone}`}
          style={{ width: b.s, height: b.s }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 60], rotate: b.r, opacity: [1, 1, 0], scale: 1 }}
          transition={{ duration: 0.95, ease: EASE_OUT, times: [0, 0.6, 1] }}
        />
      ))}
    </span>
  );
}

export function PackArt({ className = '' }: { className?: string }) {
  return (
    <span className={`pack ${className}`} style={{ clipPath: CRIMP }} aria-hidden="true">
      <span className="pack__body">
        <span className="pack__mark">SEA</span>
        <span className="pack__word">{t.pack.word}</span>
        <span className="pack__meta">
          {t.card.season(SEASON)} · {t.pack.cards(PACK_SIZE)}
        </span>
      </span>
    </span>
  );
}

export function PackOpening({ isOpen, packs, owned, onOpenPack, onClose }: Props) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('pack');
  const [cards, setCards] = useState<CollectibleCard[]>([]);
  const [shown, setShown] = useState<boolean[]>([]);
  const [before, setBefore] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const [round, setRound] = useState(0);
  const firstCard = useRef<HTMLButtonElement>(null);

  // Cada vez que se abre el diálogo, empieza con un sobre cerrado.
  useEffect(() => {
    if (isOpen) {
      setPhase('pack');
      setCards([]);
      setShown([]);
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (phase === 'cards') {
      const id = setTimeout(() => firstCard.current?.focus(), reduce ? 0 : 650);
      return () => clearTimeout(id);
    }
  }, [phase, reduce, round]);

  async function tear() {
    if (phase !== 'pack' || packs <= 0) return;
    setError(null);
    setBefore({ ...owned });
    setPhase('tearing');
    try {
      const [got] = await Promise.all([onOpenPack(), new Promise((r) => setTimeout(r, reduce ? 0 : 820))]);
      setCards(got);
      setShown(got.map(() => false));
      setPhase('cards');
    } catch {
      setError(t.pack.error);
      setPhase('pack');
    }
  }

  function reveal(i: number) {
    if (shown[i]) return;
    const c = cards[i]!;
    setShown((s) => s.map((v, j) => (j === i ? true : v)));
    setLive(t.pack.revealed(c.name, RARITY_LABEL[c.rarity].toLowerCase(), !before[c.id] && cards.findIndex((x) => x.id === c.id) === i));
  }

  function revealAll() {
    cards.forEach((_, i) => setTimeout(() => reveal(i), reduce ? 0 : i * 160));
  }

  function again() {
    setRound((r) => r + 1);
    setPhase('pack');
    setCards([]);
    setShown([]);
  }

  const allShown = shown.length > 0 && shown.every(Boolean);

  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable className="pko-overlay">
      <Modal className="pko-modal">
        <Dialog className="pko" aria-label={t.pack.title}>
          <div className="pko__top">
            <Heading slot="title" className="pko__title">
              {t.pack.title}
            </Heading>
            <span className="pko__left">{phase === 'cards' ? t.pack.tapCard : packs > 0 ? t.collection.packsH(packs) : t.collection.packsNone}</span>
            <button type="button" className="pko__close" onClick={onClose}>
              <svg className="icon" aria-hidden="true">
                <use href="#i-x" />
              </svg>
              <span>{t.pack.close}</span>
            </button>
          </div>

          <div className="pko__stage">
            <AnimatePresence mode="wait">
              {phase !== 'cards' ? (
                <motion.div
                  key={`pack-${round}`}
                  className="pko__packwrap"
                  initial={reduce ? false : { y: -60, rotate: -6, opacity: 0 }}
                  animate={{ y: 0, rotate: 0, opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { y: 160, opacity: 0, transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] } }}
                  transition={{ duration: 0.6, ease: EASE_OUT }}
                >
                  <motion.button
                    type="button"
                    className={`pko__pack ${phase === 'tearing' ? 'is-tearing' : ''}`}
                    onClick={tear}
                    disabled={phase === 'tearing' || packs <= 0}
                    aria-label={t.pack.openNow}
                    animate={
                      reduce
                        ? undefined
                        : phase === 'tearing'
                          ? { x: [0, -7, 7, -5, 5, -2, 0], rotate: [0, -2, 2, -1.5, 1.5, 0, 0], transition: { duration: 0.42 } }
                          : { y: [0, -6, 0], rotate: [-1, 1, -1], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } }
                    }
                    whileHover={reduce || phase === 'tearing' ? undefined : { scale: 1.03 }}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <PackArt />
                    {/* La tira de arriba: sale volando al abrir */}
                    <motion.span
                      className="pack__strip"
                      style={{ clipPath: crimpPath(22, 14) }}
                      aria-hidden="true"
                      animate={
                        phase === 'tearing' && !reduce
                          ? { y: -140, x: 70, rotate: -18, opacity: 0, transition: { delay: 0.4, duration: 0.5, ease: EASE_OUT } }
                          : { y: 0, x: 0, rotate: 0, opacity: 1 }
                      }
                    >
                      <span className="pack__tear">{t.pack.tear}</span>
                    </motion.span>
                    {/* Las cartas asoman por la boca del sobre */}
                    {phase === 'tearing' && !reduce && (
                      <motion.span
                        className="pack__peek"
                        aria-hidden="true"
                        initial={{ y: '30%' }}
                        animate={{ y: '-38%' }}
                        transition={{ delay: 0.55, duration: 0.3, ease: EASE_OUT }}
                      />
                    )}
                  </motion.button>
                  <p className="pko__hint">{packs > 0 ? t.pack.tapToOpen : t.collection.packsNone}</p>
                  {error && (
                    <p className="pko__error" role="alert">
                      {error}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.ul
                  key={`cards-${round}`}
                  className="pko__cards"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                >
                  {cards.map((c, i) => {
                    const firstOfId = cards.findIndex((x) => x.id === c.id) === i;
                    const isNew = !before[c.id] && firstOfId;
                    const copies = (before[c.id] ?? 0) + cards.slice(0, i + 1).filter((x) => x.id === c.id).length;
                    const fx = shown[i] && !reduce && (c.rarity === 'epica' || c.rarity === 'legendaria');
                    return (
                      <motion.li
                        key={`${c.id}-${i}`}
                        className="pko__slot"
                        initial={reduce ? false : { y: 220, x: (1.5 - i) * 120, rotate: (i - 1.5) * 9, scale: 0.7, opacity: 0 }}
                        animate={{ y: 0, x: 0, rotate: 0, scale: 1, opacity: 1 }}
                        transition={{ delay: 0.08 + i * 0.09, duration: 0.6, ease: EASE_OUT }}
                      >
                        <button
                          ref={i === 0 ? firstCard : undefined}
                          type="button"
                          className={`pko__card r-${c.rarity} ${shown[i] ? 'is-shown' : ''}`}
                          onClick={() => reveal(i)}
                          aria-label={shown[i] ? t.pack.revealed(c.name, RARITY_LABEL[c.rarity].toLowerCase(), isNew) : t.pack.faceDown(i + 1)}
                        >
                          <motion.span
                            className="pko__flip"
                            initial={{ rotateY: 180 }}
                            animate={
                              shown[i]
                                ? { rotateY: 0, scale: fx ? [1, 1.12, 1] : 1 }
                                : { rotateY: 180 }
                            }
                            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 17 }}
                          >
                            <span className="ccard">
                              <CardFace card={c} />
                            </span>
                            <span className="ccard ccard--back">
                              <CardBack />
                            </span>
                          </motion.span>
                          {fx && <Burst big={c.rarity === 'legendaria'} />}
                        </button>
                        <span className="pko__badge" data-on={shown[i] || undefined}>
                          {shown[i] && (isNew ? <span className="tag">{t.pack.isNew}</span> : <span className="tag tag--ink">{t.pack.dup(copies)}</span>)}
                        </span>
                      </motion.li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          <div className="pko__actions">
            {phase === 'pack' && packs > 0 && (
              <button type="button" className="btn btn--red" onClick={tear}>
                {t.pack.openNow}
              </button>
            )}
            {phase === 'cards' && !allShown && (
              <button type="button" className="btn btn--ink" onClick={revealAll}>
                {t.pack.revealAll}
              </button>
            )}
            {phase === 'cards' && allShown && (
              <>
                {packs > 0 && (
                  <button type="button" className="btn btn--red" onClick={again}>
                    {t.pack.again(packs)}
                  </button>
                )}
                <button type="button" className={`btn ${packs > 0 ? 'btn--ink' : 'btn--red'}`} onClick={onClose}>
                  {t.pack.done}
                </button>
              </>
            )}
          </div>
          <p className="vh" aria-live="polite">
            {live}
          </p>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
