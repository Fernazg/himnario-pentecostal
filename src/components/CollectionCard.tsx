import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoryInfo, type Category } from '../data/types';
import { CATEGORY_ICON } from './songMeta';
import { cx } from './ui';

/** Himnos va en la tarjeta oscura (carbón); Alabanzas y Coros, en crema. */
export const isStrongCollection = (c: Category) => c === 'himnos';

const UNIT: Record<Category, [string, string]> = {
  himnos: ['himno', 'himnos'],
  alabanzas: ['alabanza', 'alabanzas'],
  coros: ['coro', 'coros'],
};
export const unitFor = (c: Category, n: number) => UNIT[c][n === 1 ? 0 : 1];

export function cardTone(c: Category) {
  return isStrongCollection(c)
    ? { card: 'bg-deep text-on-deep', tile: 'bg-deep-tile', sub: 'text-on-deep-muted', ring: 'border-on-deep/35', faint: 'text-on-deep-muted/80' }
    : { card: 'border border-line bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.03)]', tile: 'bg-tile', sub: 'text-muted', ring: 'border-faint/70', faint: 'text-faint' };
}

function range(numbers: number[]) {
  if (!numbers.length) return null;
  const max = Math.max(...numbers);
  const w = String(max).length < 3 && max < 100 ? 2 : 3;
  return `N.º ${String(Math.min(...numbers)).padStart(w, '0')} — ${String(max).padStart(w, '0')}`;
}

/** Tarjeta grande de una colección (Inicio y portada de cada colección). */
export function CollectionCard({
  category,
  count,
  numbers,
  to,
  className,
}: {
  category: Category;
  count: number;
  numbers: number[];
  to?: string;
  className?: string;
}) {
  const info = categoryInfo(category);
  const Icon = CATEGORY_ICON[category];
  const t = cardTone(category);
  const body = (
    <>
      <div className="flex items-center gap-3.5">
        <span className={cx('grid size-12 shrink-0 place-items-center rounded-[14px]', t.tile)}>
          <Icon size={22} strokeWidth={1.5} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="display text-[25px] leading-[1.05]">{info.label}</h3>
          <p className={cx('mt-1 font-serif text-[16px] italic first-letter:lowercase', t.sub)}>{info.description}</p>
        </div>
        {to && (
          <span className={cx('grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] transition-transform group-hover:translate-x-0.5', t.ring)}>
            <ArrowRight size={18} strokeWidth={1.6} aria-hidden />
          </span>
        )}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <span className={cx('eyebrow', t.faint)}>{range(numbers)}</span>
        <span className="display leading-none">
          <span className="text-[34px] font-semibold tabular-nums">{count}</span>
          <span className={cx('ml-1.5 text-[17px]', t.sub)}>{unitFor(category, count)}</span>
        </span>
      </div>
    </>
  );
  const cls = cx('group block rounded-[22px] px-[18px] pb-4 pt-[18px]', t.card, className);
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Tarjeta compacta que encabeza cada colección en el índice del Himnario. */
export function CollectionHeader({ category, count }: { category: Category; count: number }) {
  const info = categoryInfo(category);
  const Icon = CATEGORY_ICON[category];
  const t = cardTone(category);
  return (
    <Link to={`/coleccion/${category}`} className={cx('group flex items-center gap-3.5 rounded-[20px] px-4 py-3.5', t.card)}>
      <span className={cx('grid size-10 shrink-0 place-items-center rounded-[12px]', t.tile)}>
        <Icon size={19} strokeWidth={1.5} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="display block text-[21px] leading-tight">{info.label}</span>
        <span className={cx('block font-serif text-[14px] italic', t.sub)}>
          {count} {unitFor(category, count)}
        </span>
      </span>
      <span className={cx('grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] transition-transform group-hover:translate-x-0.5', t.ring)}>
        <ArrowRight size={15} strokeWidth={1.6} aria-hidden />
      </span>
    </Link>
  );
}
