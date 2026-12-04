import { useEffect, useRef, useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { motion, useReducedMotion } from 'motion/react';
import type { CollectibleCard } from '~/lib/domain/types';
import { CATALOG, KIND_LABEL, RARITY_LABEL, cardNumber } from '~/lib/collectibles/catalog';
import { CardFace } from './CollectibleCard';
import { Tilt } from './Tilt';
import { EASE_OUT } from './motion-utils';
import { t } from './copy';

interface Props {
  collection: Record<string, number>;
  /** Cartas recién sacadas: se pegan en el álbum con el gesto del póster. */
  fresh: Set<string>;
}

export function Binder({ collection, fresh }: Props) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<CollectibleCard | null>(null);
  const list = useRef<HTMLOListElement>(null);
  let freshOrder = 0;

  // Al volver del sobre, lleva la vista a la primera carta nueva.
  useEffect(() => {
    if (!fresh.size) return;
    const el = list.current?.querySelector('.is-fresh');
    el?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [fresh, reduce]);

  return (
    <>
      <ol ref={list} className="binder" aria-label={t.collection.binderLabel}>
        {CATALOG.map((c) => {
          const n = collection[c.id] ?? 0;
          if (!n)
            return (
              <li key={c.id} className="binder__slot is-missing">
                <span className="binder__num">{String(c.n).padStart(2, '0')}</span>
                <span className="binder__miss">{t.collection.missing}</span>
                <span className="vh">{`${cardNumber(c)}: ${t.collection.missing.toLowerCase()}`}</span>
              </li>
            );
          const isFresh = fresh.has(c.id);
          const d = isFresh ? freshOrder++ : 0;
          return (
            <motion.li
              key={`${c.id}-${isFresh ? 'f' : 'o'}`}
              className={`binder__slot ${isFresh ? 'is-fresh' : ''}`}
              initial={isFresh && !reduce ? { x: -14, y: -14, boxShadow: '14px 14px 0 #141414', opacity: 0 } : false}
              animate={{ x: 0, y: 0, boxShadow: '0px 0px 0 #141414', opacity: 1 }}
              transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.25 + d * 0.12 }}
            >
              <button type="button" className="binder__card" onClick={() => setOpen(c)} aria-label={`${c.name}, ${RARITY_LABEL[c.rarity].toLowerCase()}, ${t.inspect.copies(n)}`}>
                <span className="ccard">
                  <CardFace card={c} />
                </span>
              </button>
              {n > 1 && <span className="binder__copies tag tag--ink">{t.collection.copies(n)}</span>}
              {isFresh && <span className="binder__new tag">{t.collection.newTag}</span>}
            </motion.li>
          );
        })}
      </ol>

      <ModalOverlay isOpen={!!open} onOpenChange={(o) => !o && setOpen(null)} isDismissable className="pko-overlay">
        <Modal className="pko-modal">
          <Dialog className="pko insp" aria-label={open?.name}>
            {open && (
              <>
                <div className="pko__top">
                  <Heading slot="title" className="pko__title">
                    {open.name}
                  </Heading>
                  <span className="pko__left">
                    {cardNumber(open)} · {KIND_LABEL[open.kind]} · {RARITY_LABEL[open.rarity]} · {t.inspect.copies(collection[open.id] ?? 0)}
                  </span>
                  <button type="button" className="pko__close" onClick={() => setOpen(null)}>
                    <svg className="icon" aria-hidden="true">
                      <use href="#i-x" />
                    </svg>
                    <span>{t.inspect.close}</span>
                  </button>
                </div>
                <div className="pko__stage">
                  <motion.div
                    className="insp__card"
                    initial={reduce ? false : { scale: 0.6, rotate: -6, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ duration: 0.5, ease: EASE_OUT }}
                  >
                    <Tilt max={16}>
                      <span className="ccard">
                        <CardFace card={open} />
                      </span>
                    </Tilt>
                  </motion.div>
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </>
  );
}
