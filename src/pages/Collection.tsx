import { ArrowLeft, Plus, SearchX } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CollectionCard, unitFor } from '../components/CollectionCard';
import { SearchBox } from '../components/SearchBox';
import { SongRow } from '../components/songMeta';
import { EmptyState, IconButton } from '../components/ui';
import { CATEGORIES, categoryInfo, type Category } from '../data/types';
import { compareSongs, normalize } from '../lib/search';
import { useLibrary } from '../state/library';

/** Apartado de una colección: todas sus canciones desplegadas, en orden numérico. */
export default function Collection() {
  const { cat = '' } = useParams();
  const navigate = useNavigate();
  const { songs, ready } = useLibrary();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const valid = CATEGORIES.some((c) => c.id === cat);
  const category = cat as Category;

  const all = useMemo(() => songs.filter((s) => s.category === category).sort(compareSongs), [songs, category]);
  const shown = useMemo(() => {
    const nq = normalize(dq).trim();
    if (!nq) return all;
    return all.filter((s) => nq.split(/\s+/).every((w) => normalize(`${s.number ?? ''} ${s.title}`).includes(w)));
  }, [all, dq]);
  const numbers = all.flatMap((s) => (s.number && /^\d+$/.test(s.number) ? [Number(s.number)] : []));

  if (!valid) return <Navigate to="/himnario" replace />;
  if (!ready) return null;
  const info = categoryInfo(category);

  return (
    <div className="pt-safe mx-auto max-w-5xl">
      <div className="flex items-center justify-between px-2 pt-2 md:px-7">
        <IconButton label="Volver" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}>
          <ArrowLeft size={21} />
        </IconButton>
        <Link
          to={`/editar/nueva?cat=${category}`}
          className="mr-2 inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-faint"
          aria-label={`Agregar a ${info.label}`}
        >
          <Plus size={16} strokeWidth={1.75} /> Agregar
        </Link>
      </div>
      <div className="px-5 pt-3 md:px-10">
        <h1 className="sr-only">{info.label}</h1>
        <CollectionCard category={category} count={all.length} numbers={numbers} />
      </div>

      {all.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Aún no hay ${info.label.toLowerCase()}`}>
          <Link to={`/editar/nueva?cat=${category}`} className="font-medium text-accent">
            Agregar la primera
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="sticky top-0 z-20 bg-bg/95 px-5 pb-3 pt-4 backdrop-blur-md md:px-10">
            <SearchBox value={q} onChange={setQ} placeholder="Buscar por título o número" />
          </div>
          {shown.length === 0 ? (
            <p className="px-5 py-10 text-[15px] text-muted md:px-10">No hay {unitFor(category, 2)} que coincidan con «{q}».</p>
          ) : (
            <ul aria-label={info.label}>
              {shown.map((s) => (
                <SongRow key={s.id} song={s} to={`/cancion/${s.id}`} showCategory={false} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
