import { ArrowLeft, ClipboardPaste, Info, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PasteSheet } from '../components/PasteSheet';
import { CATEGORY_ICON, categoryColor } from '../components/songMeta';
import { SongView } from '../components/SongView';
import { Button, ConfirmDialog, EmptyState, Field, IconButton, Segmented, cx, inputClass } from '../components/ui';
import { CATEGORIES, type Category, type SongInput } from '../data/types';
import { THEMES, toneVar } from '../data/themes';
import { allKeys, isChord, isFlatKey, keyName, parseKey } from '../lib/chords';
import { chordsOverToInline, extractChords, isChordLine } from '../lib/songText';
import { useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { useSync } from '../state/sync';
import { useToast } from '../state/toast';

const EMPTY: SongInput = { title: '', number: '', category: 'himnos', lyrics: '', author: '', composer: '', key: '', notes: '' };

const FORMAT_HELP = `# Estrofa 1
[Do]Escriba el acorde entre [Fa]corchetes
justo antes de la [Sol7]sílaba que lo [Do]lleva.

{soc}
[Fa]Las líneas entre {soc} y {eoc} se [Do]muestran como coro.
{eoc}

{c: Comentario, p. ej. Repetir dos veces}`;

export default function SongEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'nueva';
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = useSettings();
  const { songsById, saveSong, deleteSong, ready } = useLibrary();
  const sync = useSync();
  const existing = !isNew ? songsById.get(id!) : undefined;

  const [form, setForm] = useState<SongInput>(EMPTY);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [showHelp, setShowHelp] = useState(false);
  const [params] = useSearchParams();
  const [pasteOpen, setPasteOpen] = useState(() => isNew && params.get('pegar') === '1');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const loaded = useRef(false);

  const location = useLocation();
  useEffect(() => {
    if (loaded.current || !ready) return;
    const pasted = (location.state as { pasted?: { title: string; number?: string; key?: string; lyrics: string } } | null)?.pasted;
    if (existing) setForm({ ...EMPTY, ...existing, ...(pasted ? { title: pasted.title, lyrics: pasted.lyrics, number: pasted.number ?? existing.number, key: pasted.key ?? existing.key } : {}) });
    else if (isNew) {
      const c = params.get('cat');
      if (c === 'himnos' || c === 'alabanzas' || c === 'coros') setForm((f) => ({ ...f, category: c }));
    }
    if (pasted) setTab('preview');
    loaded.current = true;
  }, [ready, existing, location.state, isNew, params]);

  const set = <K extends keyof SongInput>(k: K, v: SongInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const chords = useMemo(() => extractChords(form.lyrics), [form.lyrics]);
  const invalidChords = useMemo(() => [...new Set(chords.filter((c) => c && !isChord(c)))], [chords]);
  const hasChordLines = useMemo(() => form.lyrics.split('\n').some(isChordLine), [form.lyrics]);
  const keyValid = !form.key?.trim() || !!parseKey(form.key);
  const titleError = submitted && !form.title.trim();

  const keyOptions = useMemo(
    () => [...allKeys(false), ...allKeys(true)].map((k) => keyName(k, settings.notation)),
    [settings.notation],
  );

  if (!ready) return null;
  if (!isNew && !existing) {
    return (
      <EmptyState icon={<Info size={28} />} title="Canción no encontrada">
        No existe o fue eliminada.
      </EmptyState>
    );
  }

  const save = async () => {
    setSubmitted(true);
    if (!form.title.trim() || !keyValid) {
      toast(!form.title.trim() ? 'El título es obligatorio' : 'La tonalidad no es válida');
      return;
    }
    const clean = (s?: string) => (s?.trim() ? s.trim() : undefined);
    // Si no se indica tonalidad, se toma la del primer acorde.
    const firstChord = parseKey(chords[0]);
    const song = await saveSong(
      {
        title: form.title.trim(),
        number: clean(form.number),
        category: form.category,
        lyrics: form.lyrics.replace(/\s+$/, ''),
        author: clean(form.author),
        composer: clean(form.composer),
        key: clean(form.key) ?? (firstChord ? keyName(firstChord, 'es') : undefined),
        notes: clean(form.notes),
        themes: form.themes?.length ? form.themes : undefined,
      },
      existing?.id,
    );
    toast(sync.isAdmin ? 'Guardado y publicado para la iglesia' : isNew ? 'Canción agregada' : 'Cambios guardados');
    navigate(`/cancion/${song.id}`, { replace: true });
  };

  return (
    <div className="pt-safe mx-auto max-w-3xl pb-28">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg/92 px-2 py-1.5 backdrop-blur-xl md:px-7">
        <IconButton label="Volver" onClick={() => navigate(-1)}>
          <ArrowLeft size={22} />
        </IconButton>
        <h1 className="display flex-1 truncate text-[21px]">{isNew ? 'Nueva canción' : 'Editar canción'}</h1>
        <Button variant="primary" onClick={save}>
          Guardar
        </Button>
      </header>

      <div className="space-y-7 px-5 pt-7 md:px-10">
        {isNew && (
          <button
            type="button"
            onClick={() => setPasteOpen(true)}
            className="flex w-full items-center gap-4 rounded-[10px] border border-dashed border-accent/45 p-4 text-left transition-colors hover:bg-accent-soft/50"
          >
            <ClipboardPaste size={22} className="shrink-0 text-accent" />
            <span>
              <span className="block font-medium">Pegar desde documento</span>
              <span className="block text-sm text-muted">Copie la letra del PDF o Word y la app la ordena sola. Admite varias canciones.</span>
            </span>
          </button>
        )}

        <Field label="Título *">
          <input
            className={cx(inputClass, titleError && 'border-red-600')}
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Título de la canción"
            aria-invalid={titleError}
            maxLength={150}
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium">Colección</span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Categoría">
            {CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICON[c.id];
              const selected = form.category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => set('category', c.id as Category)}
                  className={cx(
                    'flex flex-col items-start gap-3 rounded-[10px] border px-3 py-3 text-left text-[13px] font-medium transition-colors',
                    selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-accent/40',
                  )}
                >
                  <Icon size={18} strokeWidth={1.5} style={{ color: categoryColor(c.id) }} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Número">
            <input
              className={inputClass}
              value={form.number ?? ''}
              onChange={(e) => set('number', e.target.value)}
              placeholder="Opcional"
              inputMode="numeric"
              maxLength={10}
            />
          </Field>
          <Field label="Tonalidad original" hint={!keyValid ? <span className="text-red-600">No es una tonalidad válida</span> : 'Ej.: Sol, Lam, D'}>
            <input
              className={cx(inputClass, !keyValid && 'border-red-600')}
              value={form.key ?? ''}
              onChange={(e) => set('key', e.target.value)}
              placeholder="Automática"
              list="key-options"
              autoCapitalize="words"
              maxLength={8}
            />
            <datalist id="key-options">
              {keyOptions.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Autor (letra)">
            <input className={inputClass} value={form.author ?? ''} onChange={(e) => set('author', e.target.value)} placeholder="Solo si se conoce" maxLength={120} />
          </Field>
          <Field label="Compositor (música)">
            <input className={inputClass} value={form.composer ?? ''} onChange={(e) => set('composer', e.target.value)} placeholder="Solo si se conoce" maxLength={120} />
          </Field>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-3 text-sm font-medium">
              Letra y acordes
              <button type="button" onClick={() => setPasteOpen(true)} className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                <ClipboardPaste size={14} /> Pegar documento
              </button>
            </span>
            <Segmented
              label="Modo"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'edit', label: 'Editar' },
                { value: 'preview', label: 'Vista previa' },
              ]}
            />
          </div>

          {tab === 'edit' ? (
            <>
              {hasChordLines && (
                <div className="mb-3 flex flex-wrap items-center gap-3 border-l-2 border-accent bg-accent-soft/50 py-3 pl-4 pr-3 text-[14px]">
                  <span className="flex-1">Hay acordes escritos en líneas separadas. ¿Desea alinearlos automáticamente sobre la letra?</span>
                  <Button variant="primary" onClick={() => set('lyrics', chordsOverToInline(form.lyrics))}>
                    <Wand2 size={16} /> Convertir
                  </Button>
                </div>
              )}
              <textarea
                className={cx(inputClass, 'min-h-[22rem] font-mono text-[15px] leading-relaxed')}
                value={form.lyrics}
                onChange={(e) => set('lyrics', e.target.value)}
                placeholder={FORMAT_HELP}
                spellCheck={false}
                autoCapitalize="sentences"
                aria-label="Letra y acordes"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {['# Estrofa', '{soc}\n\n{eoc}', '{c: Repetir}'].map((snippet) => (
                  <button
                    key={snippet}
                    type="button"
                    onClick={() => set('lyrics', (form.lyrics ? form.lyrics.replace(/\n*$/, '\n\n') : '') + snippet)}
                    className="rounded-[6px] border border-line px-2.5 py-1.5 font-mono text-[12px] transition-colors hover:border-faint"
                  >
                    + {snippet.split('\n')[0] === '{soc}' ? 'Coro' : snippet}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="ml-auto inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-accent hover:bg-surface-2"
                  aria-expanded={showHelp}
                >
                  <Info size={14} /> Formato
                </button>
              </div>
              {showHelp && (
                <div className="mt-3 space-y-2 border-l-2 border-line py-1 pl-4 text-[14px] leading-relaxed text-muted">
                  <p>
                    Escriba cada acorde entre corchetes justo antes de la sílaba donde se toca: <code className="text-chord">[Sol]Ala[Re]bad</code>.
                    Se aceptan notación española (Do, Rem, Sol7, Si°, Fa#m7/Do#) e internacional (C, Dm, G7).
                  </p>
                  <p>
                    También puede pegar la letra con los acordes en la línea de arriba y pulsar <strong>Convertir</strong>.
                  </p>
                  <p>
                    <code># Nombre</code> crea una sección, <code>{'{soc}'}</code>…<code>{'{eoc}'}</code> marca el coro y{' '}
                    <code>{'{c: texto}'}</code> agrega una indicación.
                  </p>
                </div>
              )}
              {invalidChords.length > 0 && (
                <p className="mt-2 text-sm text-red-700 dark:text-red-400">
                  Acordes no reconocidos (no se transpondrán): {invalidChords.join(', ')}
                </p>
              )}
            </>
          ) : (
            <div className="min-h-[22rem] rounded-[10px] border border-line bg-surface p-5 md:p-7">
              <SongView
                lyrics={form.lyrics}
                steps={0}
                notation={settings.notation}
                preferFlats={(() => {
                  const k = parseKey(form.key) ?? parseKey(chords[0]);
                  return k ? isFlatKey(k) : false;
                })()}
                showChords
                fontSize={18}
                font={settings.lyricsFont}
              />
            </div>
          )}
        </div>

        <div>
          <span className="mb-1 block text-[13px] font-medium">Categorías temáticas</span>
          <p className="mb-2 text-xs text-muted">
            Elija los temas del mensaje de la letra (no solo palabras sueltas). El primero que marque será el tema principal.
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Categorías temáticas">
            {THEMES.map((t) => {
              const sel = form.themes ?? [];
              const idx = sel.indexOf(t.id);
              const on = idx >= 0;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set('themes', on ? sel.filter((x) => x !== t.id) : [...sel, t.id])}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors',
                    on ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface text-muted hover:border-accent/40',
                  )}
                >
                  <Icon size={14} style={{ color: toneVar(t.tone) }} />
                  {t.name}
                  {idx === 0 && <span className="eyebrow rounded-[4px] bg-accent px-1.5 py-px !text-[9px] text-on-accent">principal</span>}
                </button>
              );
            })}
          </div>
        </div>

        <Field label="Observaciones">
          <textarea
            className={cx(inputClass, 'min-h-24')}
            value={form.notes ?? ''}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Indicaciones para músicos, ritmo, fuente, permisos…"
          />
        </Field>

        {sync.enabled && (
          <p className={cx('border-l-2 py-1 pl-4 text-[14px] leading-relaxed', sync.isAdmin ? 'border-accent' : 'border-line text-muted')}>
            {sync.isAdmin
              ? 'Usted es administrador: al guardar, este cambio se publicará para toda la iglesia.'
              : 'Este cambio se guardará solo en este dispositivo. Para publicarlo para toda la iglesia, inicie sesión como administrador en Ajustes.'}
          </p>
        )}

        <p className="flex gap-2 border-t border-line pt-4 text-[12px] leading-relaxed text-muted">
          <Info size={16} className="shrink-0" />
          Agregue solo contenido propio, de dominio público o con autorización. Indique autor y compositor únicamente cuando estén verificados.
        </p>

        {!isNew && (
          <Button variant="ghost" className="text-red-700 dark:text-red-400" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={17} /> Eliminar canción
          </Button>
        )}
      </div>

      <PasteSheet
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        defaultCategory={isNew ? 'alabanzas' : form.category}
        onUseSingle={(p, category, match) => {
          if (match && match.id !== existing?.id) {
            // Ya existe (mismo número o título): se edita esa canción en lugar de duplicarla.
            navigate(`/editar/${match.id}`, { replace: true, state: { pasted: p } });
            toast(`Se actualizará «${match.title}»: revise y pulse Guardar`);
            return;
          }
          setForm((f) => ({
            ...f,
            title: p.title,
            number: p.number ?? f.number,
            key: p.key ?? f.key,
            category,
            lyrics: p.lyrics,
          }));
          setTab('preview');
          toast('Revise la vista previa y pulse Guardar');
        }}
        onSavedMany={(n, category) => {
          toast(`${n} ${n === 1 ? 'canción guardada' : 'canciones guardadas'}${sync.isAdmin ? ' y publicadas' : ''}`);
          navigate(`/coleccion/${category}`, { replace: true });
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="¿Eliminar canción?"
        message={<>Se eliminará «{existing?.title}» del himnario, de favoritos y de todas las listas. Esta acción no se puede deshacer.</>}
        onConfirm={async () => {
          await deleteSong(existing!.id);
          toast('Canción eliminada');
          navigate('/himnario', { replace: true });
        }}
      />
    </div>
  );
}
