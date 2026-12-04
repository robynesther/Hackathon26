import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import type { CollectibleCard } from '~/lib/domain/types';
import { PACK_SIZE } from '~/lib/collectibles/packs';
import { RARITY_LABEL, SEASON } from '~/lib/collectibles/catalog';
import { CardBack, CardFace } from './CollectibleCard';
import { EASE_OUT, packClip, tearEdgeClip } from './motion-utils';
import { t } from './copy';
import './pack.css';

interface Props {
  isOpen: boolean;
  packs: number;
  /** Copias que había de cada carta antes de abrir (para «Nueva» / «Repetida»). */
  owned: Record<string, number>;
  onOpenPack(): Promise<CollectibleCard[]>;
  onClose(): void;
}

type Phase = 'pack' | 'tearing' | 'cards';
type Part = 'whole' | 'top' | 'body';

const CLIP: Record<Part, string> = { whole: packClip('whole'), top: packClip('top'), body: packClip('body') };
const EDGE = { top: tearEdgeClip('top'), body: tearEdgeClip('body') };

const isBig = (c: CollectibleCard) => c.rarity === 'epica' || c.rarity === 'legendaria';
const buzz = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* sin vibración, sin drama */
  }
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* --- El sobre impreso ------------------------------------------------------ */

/** Lo que va impreso en el aluminio. Todo en cqi: escala con el sobre. */
function PackPrint() {
  return (
    <span className="pack__print">
      <span className="pack__seal pack__seal--t" />
      <span className="pack__guide">
        <span>{t.pack.tear}</span>
      </span>
      <span className="pack__head">
        <span className="pack__mark">SEA</span>
        <span className="pack__season">{t.card.season(SEASON)}</span>
      </span>
      <span className="pack__word">{t.pack.word}</span>
      <span className="pack__fan">
        <i />
        <i />
        <i>?</i>
      </span>
      <span className="pack__star">
        <b>{PACK_SIZE}</b>
        {t.pack.cardsWord}
      </span>
      <span className="pack__sub">{t.pack.guarantee}</span>
      <span className="pack__foot">
        <span className="pack__legal">{t.pack.legal}</span>
        <span className="pack__code" />
      </span>
      <span className="pack__seal pack__seal--b" />
    </span>
  );
}

/** Una capa del sobre: aluminio impreso, volumen de almohada, brillo y grano. */
function PackLayer({ part }: { part: Part }) {
  return (
    <span className={`pack__foil pack__foil--${part}`} style={{ clipPath: CLIP[part] }}>
      <PackPrint />
      <span className="pack__shade" />
      <span className="pack__crease" />
      <span className="pack__gloss" />
      <span className="pack__grain" />
    </span>
  );
}

/** El sobre cerrado, de una pieza. Lo usa también el montón de la página. */
export function PackArt({ className = '' }: { className?: string }) {
  return (
    <span className={`pack ${className}`} aria-hidden="true">
      <PackLayer part="whole" />
    </span>
  );
}

/* --- El sobre que se rasga ------------------------------------------------- */

interface SealedProps {
  tearing: boolean;
  disabled: boolean;
  stackRef: RefObject<HTMLSpanElement | null>;
  /** Sube en uno cuando se pulsa «Abrir» fuera del sobre. */
  pull: number;
  onTear(): void;
}

/**
 * Sigue al puntero en 3D (el brillo y la sombra dura se mueven con él) y se
 * rasga arrastrando por la tira de arriba. Un clic o Intro lo rasga solo.
 */
function SealedPack({ tearing, disabled, stackRef, pull, onTear }: SealedProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [hover, setHover] = useState(false);
  const [split, setSplit] = useState(false);

  // Inclinación: objetivo y muelle.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const rotateX = useSpring(tx, { stiffness: 150, damping: 16, mass: 0.7 });
  const rotateY = useSpring(ty, { stiffness: 150, damping: 16, mass: 0.7 });
  const gx = useTransform(rotateY, [-22, 22], [0.02, 0.98]);
  const gy = useTransform(rotateX, [16, -16], [0.05, 0.95]);
  const shX = useTransform(rotateY, [-22, 22], [20, 2]);
  const shY = useTransform(rotateX, [16, -16], [4, 20]);
  const filter = useMotionTemplate`drop-shadow(${shX}px ${shY}px 0 var(--sea-ink))`;

  // Rasgado: progreso 0–1 y sentido (1: de la muesca a la derecha).
  const tp = useMotionValue(0);
  const dir = useMotionValue(1);
  const peel = useTransform(() => -dir.get() * tp.get() * 9);
  const peelY = useTransform(() => -tp.get() * 6);
  const peelOrigin = useTransform(() => (dir.get() === 1 ? '100% 14%' : '0% 14%'));
  const cut = useTransform(() => {
    const rest = ((1 - tp.get()) * 100).toFixed(2);
    return dir.get() === 1 ? `inset(-10% ${rest}% -10% 0)` : `inset(-10% 0 -10% ${rest}%)`;
  });
  const drag = useRef<{ x0: number; w: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const done = useRef(false);

  // Un sobre nuevo llega entero.
  useEffect(() => {
    if (!tearing) {
      done.current = false;
      tp.set(0);
      setSplit(false);
    }
  }, [tearing, tp]);

  // En reposo se mece solo, para que el brillo se mueva.
  useEffect(() => {
    if (reduce || hover || tearing) return;
    const a = animate(ty, [-10, 10], { duration: 3.8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' });
    const b = animate(tx, [4, -4], { duration: 2.9, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' });
    return () => {
      a.stop();
      b.stop();
    };
  }, [reduce, hover, tearing, tx, ty]);

  function finish() {
    if (done.current) return;
    done.current = true;
    drag.current = null;
    tx.set(0);
    ty.set(0);
    buzz(18);
    onTear();
  }

  function look(e: React.PointerEvent) {
    if (reduce || tearing) return;
    const r = ref.current!.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    ty.set((px - 0.5) * 40);
    tx.set((0.5 - py) * 30);
  }

  function gripDown(e: React.PointerEvent<HTMLSpanElement>) {
    if (disabled || tearing || reduce) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* puntero sintético: seguimos sin captura */
    }
    drag.current = { x0: e.clientX, w: ref.current!.getBoundingClientRect().width, moved: false };
  }

  function gripMove(e: React.PointerEvent<HTMLSpanElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      dir.set(dx > 0 ? 1 : -1);
      setSplit(true);
    }
    const p = Math.min(1, Math.max(0, (dx * dir.get()) / (d.w * 0.7)));
    tp.set(p);
    if (p > 0.15 && Math.round(p * 10) !== Math.round(tp.getPrevious()! * 10)) buzz(4);
    if (p >= 1) finish();
  }

  function gripUp() {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved || done.current) return;
    swallowClick.current = true;
    if (tp.get() > 0.5) {
      animate(tp, 1, { duration: 0.15 });
      finish();
    } else {
      animate(tp, 0, { type: 'spring', stiffness: 400, damping: 30 });
    }
  }

  function click() {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    autoTear();
  }

  useEffect(() => {
    if (pull > 0) autoTear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pull]);

  async function autoTear() {
    if (disabled || tearing || done.current || drag.current) return;
    if (reduce) return finish();
    dir.set(1);
    setSplit(true);
    await animate(tp, 1, { duration: 0.45, ease: [0.55, 0, 0.45, 1] });
    finish();
  }

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`pko__pack ${tearing ? 'is-tearing' : ''}`}
      onClick={click}
      disabled={disabled}
      aria-label={t.pack.openNow}
      style={{ filter }}
      onPointerEnter={(e) => {
        setHover(true);
        look(e);
      }}
      onPointerMove={look}
      onPointerLeave={() => {
        setHover(false);
        tx.set(0);
        ty.set(0);
      }}
      whileTap={reduce || tearing ? undefined : { scale: 0.98 }}
    >
      <motion.span
        className="pko__tilt"
        style={{ rotateX, rotateY, '--gx': gx, '--gy': gy } as never}
        animate={tearing && !reduce ? { y: [0, 6, -4, 0], transition: { duration: 0.45, delay: 0.05 } } : undefined}
      >
        <span className="pack pack--live">
          {!split ? (
            <PackLayer part="whole" />
          ) : (
            <>
              {/* Las cartas, dentro: salen por la boca cuando la tira se va */}
              <span className="pack__inside">
                <motion.span
                  ref={stackRef}
                  className="pack__stack"
                  initial={{ y: '0%' }}
                  animate={tearing && !reduce ? { y: '-40%' } : { y: '0%' }}
                  transition={{ delay: 0.42, duration: 0.62, ease: EASE_OUT }}
                >
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`pack__card pack__card--${i}`}>
                      <span className="ccard">
                        <CardBack />
                      </span>
                    </span>
                  ))}
                </motion.span>
              </span>
              <span className="pack__part pack__part--body">
                <PackLayer part="body" />
                <motion.span className="pack__cut" style={{ clipPath: tearing ? 'none' : cut }}>
                  <span className="pack__edge" style={{ clipPath: EDGE.body }} />
                </motion.span>
              </span>
              <motion.span
                className="pack__part pack__part--top"
                animate={
                  tearing && !reduce
                    ? {
                        x: dir.get() * 190,
                        y: [0, -90, 420],
                        rotate: dir.get() * -48,
                        opacity: [1, 1, 0],
                        transition: { duration: 0.95, ease: [0.3, 0.6, 0.6, 1], times: [0, 0.35, 1] },
                      }
                    : tearing
                      ? { opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, opacity: 1 }
                }
              >
                <motion.span className="pack__peel" style={{ rotate: peel, y: peelY, transformOrigin: peelOrigin }}>
                  <PackLayer part="top" />
                  <motion.span className="pack__cut" style={{ clipPath: tearing ? 'none' : cut }}>
                    <span className="pack__edge" style={{ clipPath: EDGE.top }} />
                  </motion.span>
                </motion.span>
              </motion.span>
            </>
          )}
        </span>
        {/* Zona de agarre: la tira de arriba */}
        {!tearing && !disabled && (
          <span className="pko__grip" onPointerDown={gripDown} onPointerMove={gripMove} onPointerUp={gripUp} onPointerCancel={gripUp} aria-hidden="true">
            <span className="pko__griphint" />
          </span>
        )}
      </motion.span>
    </motion.button>
  );
}

/* --- Efectos de las cartas buenas ------------------------------------------ */

/** Cuadraditos de papel que salen al revelar una carta épica o legendaria. */
function Burst({ big }: { big: boolean }) {
  const bits = useMemo(
    () =>
      Array.from({ length: big ? 30 : 18 }, (_, i) => {
        const a = (i / (big ? 30 : 18)) * Math.PI * 2 + Math.random() * 0.4;
        const d = 100 + Math.random() * (big ? 160 : 90);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d - 40, r: Math.random() * 540 - 270, s: 6 + Math.random() * 9, tone: i % 3 };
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
          animate={{ x: b.x, y: [0, b.y, b.y + 110], rotate: b.r, opacity: [1, 1, 0], scale: 1 }}
          transition={{ duration: 1.2, ease: EASE_OUT, times: [0, 0.55, 1] }}
        />
      ))}
    </span>
  );
}

interface CardProps {
  card: CollectibleCard;
  index: number;
  shown: boolean;
  isNew: boolean;
  copies: number;
  origin: DOMRect | null;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onReveal(): void;
  onFlash(): void;
}

/**
 * Una carta del sobre: llega repartida desde el mazo, se da la vuelta con
 * peso (se levanta a mitad de giro y la cara se oscurece de canto) y, si es
 * buena, tiembla antes, estalla después y se queda brillando bajo el dedo.
 */
function PackCard({ card, index, shown, isNew, copies, origin, buttonRef, onReveal, onFlash }: CardProps) {
  const reduce = useReducedMotion();
  const li = useRef<HTMLLIElement>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  const big = isBig(card);
  const legend = card.rarity === 'legendaria';
  const [fx, setFx] = useState(false);
  const [charging, setCharging] = useState(false);

  const rot = useMotionValue(180);
  const edge = useTransform(rot, (r) => Math.abs(Math.sin((r * Math.PI) / 180)));
  const flipScale = useTransform(edge, [0, 1], [1, big ? 1.22 : 1.12]);
  const shade = useTransform(edge, [0, 1], [0, 0.55]);
  const liftX = useTransform(edge, [0, 1], [0, 14]);
  const shake = useMotionValue(0);

  // Inclinación de la carta ya vuelta.
  const hx = useSpring(0, { stiffness: 200, damping: 18 });
  const hy = useSpring(0, { stiffness: 200, damping: 18 });

  // Reparto: del mazo del sobre a su hueco.
  useLayoutEffect(() => {
    const el = li.current;
    if (!el || reduce) return;
    const r = el.getBoundingClientRect();
    if (!origin || !r.width) {
      animate(el, { opacity: [0, 1], y: [80, 0] }, { delay: index * 0.08, duration: 0.5, ease: EASE_OUT });
      return;
    }
    const dx = origin.left + origin.width / 2 - (r.left + r.width / 2);
    const dy = origin.top + origin.height / 2 - (r.top + r.width * 0.75);
    const s = origin.width / r.width;
    const spin = (index - 1.5) * 5;
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${s}) rotate(${spin}deg)`;
    animate(
      el,
      { x: [dx, 0], y: [dy, 0], scale: [s, 1], rotate: [spin, (1.5 - index) * 3, 0] },
      { delay: 0.12 + index * 0.13, duration: 0.7, ease: EASE_OUT },
    );
    // Solo al montar: el reparto ocurre una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La vuelta.
  useEffect(() => {
    if (!shown) return;
    if (reduce) {
      rot.set(0);
      return;
    }
    let live = true;
    (async () => {
      if (big) {
        setCharging(true);
        const amp = legend ? 6 : 4;
        await animate(shake, [0, -amp * 0.3, amp * 0.4, -amp * 0.6, amp * 0.7, -amp * 0.85, amp, -amp, amp, 0], {
          duration: legend ? 0.85 : 0.55,
          ease: 'linear',
        });
        if (!live) return;
        setCharging(false);
      }
      const flip = animate(rot, 0, { type: 'spring', stiffness: big ? 110 : 150, damping: big ? 13 : 16 });
      await sleep(big ? 260 : 200);
      if (!live) return;
      if (big) {
        setFx(true);
        buzz(legend ? [30, 60, 40] : 25);
        if (legend) onFlash();
      }
      await flip;
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  function lean(e: React.PointerEvent) {
    if (!shown || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    hy.set((px - 0.5) * 22);
    hx.set((0.5 - py) * 18);
    const el = e.currentTarget as HTMLElement;
    el.style.setProperty('--px', px.toFixed(3));
    el.style.setProperty('--py', py.toFixed(3));
  }
  function rest(e: React.PointerEvent) {
    hx.set(0);
    hy.set(0);
    (e.currentTarget as HTMLElement).style.removeProperty('--px');
    (e.currentTarget as HTMLElement).style.removeProperty('--py');
  }

  return (
    <li ref={li} className={`pko__slot ${shown ? 'is-shown' : ''}`}>
      {fx && <span className={`pko__rays ${legend ? 'is-legend' : ''}`} aria-hidden="true" />}
      <button
        ref={(el) => {
          btn.current = el;
          if (buttonRef) buttonRef.current = el;
        }}
        type="button"
        className={`pko__card r-${card.rarity} ${shown ? 'is-shown' : ''} ${charging ? 'is-charging' : ''}`}
        onClick={onReveal}
        onPointerMove={lean}
        onPointerLeave={rest}
        aria-label={shown ? t.pack.revealed(card.name, RARITY_LABEL[card.rarity].toLowerCase(), isNew) : t.pack.faceDown(index + 1)}
      >
        <motion.span className="pko__lift" style={{ x: shake, scale: flipScale }}>
          <motion.span className="pko__shadow" style={{ x: liftX, y: liftX }} aria-hidden="true" />
          <motion.span className="pko__lean" style={{ rotateX: hx, rotateY: hy }}>
            <motion.span className="pko__flip" style={{ rotateY: rot }}>
              <span className="ccard">
                <CardFace card={card} />
                <span className="pko__glare" aria-hidden="true" />
                <motion.span className="pko__dim" style={{ opacity: shade }} aria-hidden="true" />
              </span>
              <span className="ccard ccard--back">
                <CardBack />
                <motion.span className="pko__dim" style={{ opacity: shade }} aria-hidden="true" />
              </span>
            </motion.span>
          </motion.span>
        </motion.span>
        {fx && <Burst big={legend} />}
      </button>
      {fx && (
        <motion.span
          className="pko__stamp"
          aria-hidden="true"
          initial={{ scale: 2.6, rotate: -18, opacity: 0 }}
          animate={{ scale: [2.6, 0.92, 1, 1, 0.9], rotate: -8, opacity: [0, 1, 1, 1, 0] }}
          transition={{ duration: 2.2, times: [0, 0.12, 0.2, 0.8, 1], ease: EASE_OUT }}
        >
          {RARITY_LABEL[card.rarity]}
        </motion.span>
      )}
      <span className="pko__badge" data-on={shown || undefined}>
        {shown && (isNew ? <span className="tag">{t.pack.isNew}</span> : <span className="tag tag--ink">{t.pack.dup(copies)}</span>)}
      </span>
    </li>
  );
}

/* --- El diálogo ------------------------------------------------------------ */

export function PackOpening({ isOpen, packs, owned, onOpenPack, onClose }: Props) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('pack');
  const [cards, setCards] = useState<CollectibleCard[]>([]);
  const [shown, setShown] = useState<boolean[]>([]);
  const [before, setBefore] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const [round, setRound] = useState(0);
  const [flash, setFlash] = useState(0);
  const [pull, setPull] = useState(0);
  const firstCard = useRef<HTMLButtonElement | null>(null);
  const stackRef = useRef<HTMLSpanElement | null>(null);
  const origin = useRef<DOMRect | null>(null);
  const timers = useRef<number[]>([]);

  // Cada vez que se abre el diálogo, empieza con un sobre cerrado.
  useEffect(() => {
    if (isOpen) {
      setPhase('pack');
      setCards([]);
      setShown([]);
      setError(null);
      setPull(0);
    }
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [isOpen]);

  useEffect(() => {
    if (phase === 'cards') {
      const id = setTimeout(() => firstCard.current?.focus({ preventScroll: true }), reduce ? 0 : 900);
      return () => clearTimeout(id);
    }
  }, [phase, reduce, round]);

  async function tear() {
    if (phase !== 'pack' || packs <= 0) return;
    setError(null);
    setBefore({ ...owned });
    setPhase('tearing');
    try {
      const [got] = await Promise.all([onOpenPack(), sleep(reduce ? 0 : 1250)]);
      origin.current = stackRef.current?.getBoundingClientRect() ?? null;
      setCards(got);
      setShown(got.map(() => false));
      setPhase('cards');
    } catch {
      setError(t.pack.error);
      setPhase('pack');
    }
  }

  function reveal(i: number) {
    setShown((s) => {
      if (s[i]) return s;
      const c = cards[i]!;
      setLive(t.pack.revealed(c.name, RARITY_LABEL[c.rarity].toLowerCase(), !before[c.id] && cards.findIndex((x) => x.id === c.id) === i));
      return s.map((v, j) => (j === i ? true : v));
    });
  }

  function revealAll() {
    let at = 0;
    cards.forEach((c, i) => {
      if (shown[i]) return;
      timers.current.push(window.setTimeout(() => reveal(i), at));
      at += reduce ? 0 : isBig(c) ? 1300 : 260;
    });
  }

  function again() {
    setRound((r) => r + 1);
    setPull(0);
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

          <div className={`pko__stage ${phase === 'cards' ? 'is-cards' : ''}`}>
            <AnimatePresence>
              {phase !== 'cards' ? (
                <motion.div
                  key={`pack-${round}`}
                  className="pko__packwrap"
                  initial={reduce ? false : { y: -260, rotate: -14, opacity: 0 }}
                  animate={{ y: 0, rotate: 0, opacity: 1 }}
                  exit={
                    reduce
                      ? { opacity: 0, transition: { duration: 0 } }
                      : { y: 520, rotate: 12, transition: { duration: 0.55, ease: [0.6, 0, 0.9, 0.4] } }
                  }
                  transition={{ type: 'spring', stiffness: 120, damping: 14 }}
                >
                  <SealedPack tearing={phase === 'tearing'} disabled={packs <= 0} stackRef={stackRef} pull={pull} onTear={tear} />
                  <p className="pko__hint">{packs > 0 ? t.pack.tapToOpen : t.collection.packsNone}</p>
                  {error && (
                    <p className="pko__error" role="alert">
                      {error}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.ul key={`cards-${round}`} className="pko__cards" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                  {cards.map((c, i) => {
                    const firstOfId = cards.findIndex((x) => x.id === c.id) === i;
                    const isNew = !before[c.id] && firstOfId;
                    const copies = (before[c.id] ?? 0) + cards.slice(0, i + 1).filter((x) => x.id === c.id).length;
                    return (
                      <PackCard
                        key={`${c.id}-${i}`}
                        card={c}
                        index={i}
                        shown={!!shown[i]}
                        isNew={isNew}
                        copies={copies}
                        origin={origin.current}
                        buttonRef={i === 0 ? firstCard : undefined}
                        onReveal={() => reveal(i)}
                        onFlash={() => setFlash((f) => f + 1)}
                      />
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
            {flash > 0 && !reduce && (
              <motion.span
                key={flash}
                className="pko__flash"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.5, 0] }}
                transition={{ duration: 0.7, times: [0, 0.15, 1] }}
              />
            )}
          </div>

          <div className="pko__actions">
            {phase === 'pack' && packs > 0 && (
              <button type="button" className="btn btn--red" onClick={() => setPull((p) => p + 1)}>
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
