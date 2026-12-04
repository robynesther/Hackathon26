import type { CollectibleCard as Card } from '~/lib/domain/types';
import { KIND_LABEL, RARITY_LABEL, RARITY_PIPS, cardNumber } from '~/lib/collectibles/catalog';

/** Cara de una carta del álbum. El tamaño lo pone el contenedor; todo escala en cqi. */
export function CardFace({ card }: { card: Card }) {
  return (
    <div className={`ccard__face r-${card.rarity}`}>
      <div className="ccard__top">
        <span className="ccard__n">{cardNumber(card)}</span>
        <span className="ccard__pips" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <i key={i} className={i < RARITY_PIPS[card.rarity] ? 'on' : ''} />
          ))}
        </span>
      </div>
      <div className={`ccard__art p-${card.pattern}`} aria-hidden="true">
        <span className="ccard__glyph" style={{ '--len': card.glyph.length } as never}>
          {card.glyph}
        </span>
      </div>
      <p className="ccard__name">{card.name}</p>
      <p className="ccard__line">{card.line}</p>
      <div className="ccard__foot">
        <span>{KIND_LABEL[card.kind]}</span>
        <span>{RARITY_LABEL[card.rarity]}</span>
      </div>
      {(card.rarity === 'epica' || card.rarity === 'legendaria') && <span className="ccard__foil" aria-hidden="true" />}
    </div>
  );
}

/** Dorso: igual para todas, tinta y la marca en blanco. */
export function CardBack() {
  return (
    <div className="ccard__back" aria-hidden="true">
      <span className="ccard__mark">SEA</span>
    </div>
  );
}
