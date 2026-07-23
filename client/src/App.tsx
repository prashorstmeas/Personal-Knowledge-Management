import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  NoteMeta,
  Note,
  GraphData,
  SearchHit,
  listNotes,
  getNote,
  createNote,
  searchNotes,
  getGraph,
} from './api';
import NoteView from './NoteView';
import { TagsPanel, HealthPanel } from './Panels';
import GraphView from './GraphView';

type View = 'notes' | 'tags' | 'health';

export default function App() {
  const [notes, setNotes] = useState<NoteMeta[]>([]);
  const [note, setNote] = useState<Note | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [view, setView] = useState<View>('notes');
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('pkm-theme') as 'light' | 'dark') || 'light',
  );
  const searchTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pkm-theme', theme);
  }, [theme]);

  const refreshList = useCallback(async () => {
    setNotes(await listNotes());
  }, []);

  const openNote = useCallback(async (id: string) => {
    try {
      setNote(await getNote(id));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    refreshList().catch((e) => setError((e as Error).message));
  }, [refreshList]);

  // Debounced full-text search across titles + body.
  useEffect(() => {
    clearTimeout(searchTimer.current);
    const q = query.trim();
    if (!q) {
      setHits(null);
      return;
    }
    searchTimer.current = setTimeout(() => {
      searchNotes(q)
        .then(setHits)
        .catch(() => setHits(null));
    }, 180);
    return () => clearTimeout(searchTimer.current);
  }, [query]);

  const openOrCreate = useCallback(
    async (title: string) => {
      const existing = notes.find((n) => n.id.toLowerCase() === title.trim().toLowerCase());
      try {
        if (existing) {
          await openNote(existing.id);
        } else {
          const { id } = await createNote(title.trim());
          await refreshList();
          await openNote(id);
        }
        setQuery('');
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [notes, openNote, refreshList],
  );

  const openGraph = useCallback(async () => {
    try {
      setGraph(await getGraph());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const existingIds = useMemo(() => new Set(notes.map((n) => n.id.toLowerCase())), [notes]);
  const exactMatch = notes.some((n) => n.id.toLowerCase() === query.trim().toLowerCase());

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand-row">
          <h1 className="brand">Knowledge Base</h1>
          <button
            className="icon-btn"
            title="Toggle dark mode"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>

        <input
          className="search"
          placeholder="Search notes & text… (Enter)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') return setQuery('');
            if (e.key !== 'Enter' || !query.trim()) return;
            if (hits && hits.length > 0 && !exactMatch) openNote(hits[0].id);
            else openOrCreate(query);
          }}
        />

        {hits !== null ? (
          <nav className="note-list">
            {hits.map((h) => (
              <button
                key={h.id}
                className={`note-item ${note?.id === h.id ? 'active' : ''}`}
                onClick={() => openNote(h.id)}
              >
                <span className="hit-title">{h.title}</span>
                {h.snippet && <span className="hit-snippet">{h.snippet}</span>}
              </button>
            ))}
            {!exactMatch && query.trim() && (
              <button className="note-item create" onClick={() => openOrCreate(query)}>
                + Create “{query.trim()}”
              </button>
            )}
            {hits.length === 0 && !query.trim() && (
              <p className="muted hint">No matches.</p>
            )}
          </nav>
        ) : (
          <>
            <div className="tabs">
              {(['notes', 'tags', 'health'] as View[]).map((v) => (
                <button
                  key={v}
                  className={`tab ${view === v ? 'active' : ''}`}
                  onClick={() => setView(v)}
                >
                  {v[0].toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>

            {view === 'notes' && (
              <nav className="note-list">
                {notes.map((n) => (
                  <button
                    key={n.id}
                    className={`note-item ${note?.id === n.id ? 'active' : ''}`}
                    onClick={() => openNote(n.id)}
                  >
                    {n.title}
                  </button>
                ))}
              </nav>
            )}
            {view === 'tags' && <TagsPanel onNavigate={openOrCreate} />}
            {view === 'health' && <HealthPanel onNavigate={openOrCreate} />}
          </>
        )}

        <button className="btn graph-btn" onClick={openGraph}>
          ◕ Open graph view
        </button>
      </aside>

      <main className="main">
        {error && <div className="error-bar">{error}</div>}
        {note ? (
          <NoteView
            key={note.id}
            note={note}
            existingIds={existingIds}
            onNavigate={openOrCreate}
            onRenamed={async (_oldId, newId) => {
              await refreshList();
              await openNote(newId);
            }}
            onDeleted={async () => {
              setNote(null);
              await refreshList();
            }}
            onSaved={refreshList}
          />
        ) : (
          <div className="empty">
            <p>
              Select a note on the left, or type a title in the search box and press Enter to
              create one.
            </p>
          </div>
        )}
      </main>

      {graph && (
        <GraphView
          data={graph}
          activeId={note?.id}
          onNavigate={(id) => {
            setGraph(null);
            openNote(id);
          }}
          onClose={() => setGraph(null)}
        />
      )}
    </div>
  );
}
