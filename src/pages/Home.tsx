import { ArrowUpRight, Search, WifiOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CollectionCard } from '../components/CollectionCard';
import { SongRow } from '../components/songMeta';
import { SectionLabel } from '../components/ui';
import { THEMES, toneVar } from '../data/themes';
import { CATEGORIES } from '../data/types';
import { useOnline } from '../hooks/useOnline';
import { useLibrary } from '../state/library';
import { useSongsByTheme } from './Themes';

export default function Home() {
  const { songs, recents, songsById, lists, error } = useLibrary();
  const navigate = useNavigate();
  const online = useOnline();
  const byTheme = useSongsByTheme();
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, songs.filter((s) => s.category === c.id).length]));
  const numbersFor = (c: string) => songs.flatMap((s) => (s.category === c && s.number && /^\d+$/.test(s.number) ? [Number(s.number)] : []));
  const recentSongs = recents.map((r) => songsById.get(r.songId)).filter((s) => !!s).slice(0, 6);
  const upcoming = lists
    .filter((l) => l.kind === 'culto')
    .sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))
    .slice(0, 3);

  return (
    <div>
      <div className="pt-safe mx-auto max-w-5xl px-5 md:px-10">
        <header className="flex items-baseline justify-between gap-3 pt-7 md:pt-12">
          <h1 className="display text-[28px] leading-none md:text-[40px]">
            Himnario <em className="font-normal italic text-chord">EA</em>
          </h1>
          <p className="eyebrow text-muted">
            <span className="num">{songs.length}</span> canciones
          </p>
        </header>
        <button
          type="button"
          onClick={() => navigate('/himnario?buscar=1')}
          className="mt-6 flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3.5 text-left text-[15px] text-faint transition-colors hover:border-faint md:max-w-xl"
        >
          <Search size={19} strokeWidth={1.75} className="text-muted" />
          <span className="flex-1">Título, número, letra o tema</span>
          <span className="num hidden rounded border border-line px-1.5 py-0.5 text-[11px] md:inline">/</span>
        </button>
        {!online && (
          <p className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted">
            <WifiOff size={14} /> Sin conexión — todo sigue disponible
          </p>
        )}
        {error && <p className="mt-4 rounded-[10px] border border-[#a3302a]/30 p-3 text-sm text-[#a3302a]">{error}</p>}

        {/* Colecciones: tarjetas */}
        <section className="mt-5 border-t border-line pt-5" aria-label="Colecciones">
          <ul className="grid gap-3 md:grid-cols-3">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <CollectionCard category={c.id} count={counts[c.id]} numbers={numbersFor(c.id)} to={`/coleccion/${c.id}`} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mx-auto max-w-5xl">
        {/* Temas */}
        <section className="pt-10" aria-labelledby="temas-title">
          <div className="px-5 md:px-10">
            <SectionLabel
              action={
                <Link to="/categorias" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent">
                  Ver los {THEMES.length} <ArrowUpRight size={14} />
                </Link>
              }
            >
              <span id="temas-title">Explorar por tema</span>
            </SectionLabel>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-4 md:flex-wrap md:px-10">
            {THEMES.slice(0, 12).map((t) => {
              const Icon = t.icon;
              return (
                <Link
                  key={t.id}
                  to={`/categorias/${t.id}`}
                  className="flex shrink-0 items-center gap-2 rounded-[8px] border border-line bg-surface px-3 py-2 text-[13px] font-medium transition-colors hover:border-accent/50"
                >
                  <Icon size={15} strokeWidth={1.6} style={{ color: toneVar(t.tone) }} />
                  {t.name}
                  <span className="num text-[11px] text-faint">{byTheme.get(t.id)?.length ?? 0}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {upcoming.length > 0 && (
          <section className="px-5 pt-10 md:px-10">
            <SectionLabel
              action={
                <Link to="/listas" className="text-[13px] font-medium text-accent">
                  Ver listas
                </Link>
              }
            >
              Cultos y reuniones
            </SectionLabel>
            <ul>
              {upcoming.map((l) => (
                <li key={l.id} className="border-b border-line last:border-b-0">
                  <Link to={`/listas/${l.id}`} className="flex items-baseline gap-4 py-4">
                    <span className="num w-16 shrink-0 text-[12px] uppercase text-muted">
                      {l.date ? new Date(l.date + 'T12:00').toLocaleDateString('es', { day: '2-digit', month: 'short' }) : '—'}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{l.name}</span>
                    <span className="num text-[12px] text-faint">{l.songIds.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="pt-10">
          <div className="px-5 md:px-10">
            <SectionLabel>Recientes</SectionLabel>
          </div>
          {recentSongs.length ? (
            <ul>
              {recentSongs.map((s) => (
                <SongRow key={s.id} song={s} to={`/cancion/${s.id}`} />
              ))}
            </ul>
          ) : (
            <p className="px-5 py-5 text-[15px] text-muted md:px-10">
              Las canciones que abra aparecerán aquí.{' '}
              <Link to="/himnario" className="font-medium text-accent underline decoration-accent/30 underline-offset-4">
                Explorar el himnario
              </Link>
            </p>
          )}
        </section>

        <footer className="px-5 pb-6 pt-12 md:hidden">
          <p className="eyebrow text-faint">Creado por Fernando Silva</p>
        </footer>
      </div>
    </div>
  );
}
