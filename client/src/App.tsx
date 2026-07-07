import { useCallback, useEffect, useMemo, useState } from 'react';
import { NoteMeta, Note, listNotes, getNote, createNote } from './api';
import NoteView from './NoteView';

export default function App() {
  const [notes, setNotes] = useState<NoteMeta[]>([]);
  const [note, setNote] = useState<Note | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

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

  // Open a note by title; create it first if it doesn't exist (wiki-link behavior).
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => n.title.toLowerCase().includes(q));
  }, [notes, query]);

  const existingIds = useMemo(() => new Set(notes.map((n) => n.id.toLowerCase())), [notes]);

  const exactMatch = notes.some((n) => n.id.toLowerCase() === query.trim().toLowerCase());

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="brand">Knowledge Base</h1>
        <input
          className="search"
          placeholder="Search or create… (Enter)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !query.trim()) return;
            const target = filtered.length > 0 && exactMatch ? query.trim() : null;
            if (target) openOrCreate(target);
            else if (filtered.length === 1) openNote(filtered[0].id);
            else openOrCreate(query);
          }}
        />
        <nav className="note-list">
          {filtered.map((n) => (
            <button
              key={n.id}
              className={`note-item ${note?.id === n.id ? 'active' : ''}`}
              onClick={() => openNote(n.id)}
            >
              {n.title}
            </button>
          ))}
          {filtered.length === 0 && query.trim() && (
            <p className="muted hint">Press Enter to create “{query.trim()}”</p>
          )}
        </nav>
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
            <p>Select a note on the left, or type a title in the search box and press Enter to create one.</p>
          </div>
        )}
      </main>
    </div>
  );
}
