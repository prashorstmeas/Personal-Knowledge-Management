import { useCallback, useEffect, useRef, useState } from 'react';
import { Note, saveNote, deleteNote } from './api';
import Preview from './Preview';
import MetaBar from './MetaBar';

type SaveState = 'saved' | 'dirty' | 'saving';

export default function NoteView({
  note,
  existingIds,
  onNavigate,
  onRenamed,
  onDeleted,
  onSaved,
}: {
  note: Note;
  existingIds: Set<string>;
  onNavigate: (title: string) => void;
  onRenamed: (oldId: string, newId: string) => void;
  onDeleted: (id: string) => void;
  onSaved: () => void;
}) {
  const [content, setContent] = useState(note.content);
  const [title, setTitle] = useState(note.title);
  const [mode, setMode] = useState<'preview' | 'edit'>(note.content ? 'preview' : 'edit');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [error, setError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  // Text typed but not yet written to disk, or null when everything is saved.
  const pending = useRef<string | null>(null);

  useEffect(() => {
    setContent(note.content);
    setTitle(note.title);
    setMode(note.content ? 'preview' : 'edit');
    setSaveState('saved');
    setError(null);
  }, [note.id]);

  const persist = useCallback(
    async (text: string) => {
      clearTimeout(saveTimer.current);
      setSaveState('saving');
      try {
        await saveNote(note.id, { content: text });
        if (pending.current === text) pending.current = null;
        setSaveState('saved');
        setError(null);
        onSaved();
      } catch (e) {
        setSaveState('dirty');
        setError((e as Error).message);
      }
    },
    [note.id, onSaved],
  );

  const onEdit = (text: string) => {
    setContent(text);
    pending.current = text;
    setSaveState('dirty');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(text), 800);
  };

  // The view is keyed by note id, so switching notes unmounts it. Flush any
  // debounced edit on the way out instead of dropping it on the floor.
  useEffect(
    () => () => {
      clearTimeout(saveTimer.current);
      const unsaved = pending.current;
      if (unsaved !== null) {
        pending.current = null;
        // Nothing left to render an error into, so just leave a trace.
        saveNote(note.id, { content: unsaved }).catch((e) =>
          console.warn(`Failed to save "${note.id}" on close:`, e),
        );
      }
    },
    [note.id],
  );

  // Last line of defence: the browser asks before discarding unsaved text.
  useEffect(() => {
    if (saveState === 'saved') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  const commitRename = async () => {
    const next = title.trim();
    if (!next || next === note.id) {
      setTitle(note.id);
      return;
    }
    // Write pending edits under the current name before the file moves.
    if (pending.current !== null) await persist(pending.current);
    try {
      const { id } = await saveNote(note.id, { title: next });
      onRenamed(note.id, id);
    } catch (e) {
      setError((e as Error).message);
      setTitle(note.id);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${note.id}"? The markdown file will be removed.`)) return;
    try {
      pending.current = null;
      clearTimeout(saveTimer.current);
      await deleteNote(note.id);
      onDeleted(note.id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="note-view">
      <header className="note-header">
        <input
          className="note-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Note title"
        />
        <span className={`save-state ${saveState}`}>
          {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving…' : 'Unsaved'}
        </span>
        <button
          className="btn"
          onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
        >
          {mode === 'edit' ? 'Preview' : 'Edit'}
        </button>
        <button className="btn danger" onClick={remove}>
          Delete
        </button>
      </header>

      <MetaBar meta={note.meta} metaError={note.metaError} />

      {error && <div className="error-bar">{error}</div>}

      <div className="note-body">
        {mode === 'edit' ? (
          <textarea
            className="editor"
            value={content}
            onChange={(e) => onEdit(e.target.value)}
            placeholder="Write markdown here. Link to other notes with [[Note Title]]."
            autoFocus
          />
        ) : (
          <Preview content={content} existingIds={existingIds} onNavigate={onNavigate} />
        )}
      </div>

      <section className="backlinks">
        <h3>Linked mentions ({note.backlinks.length})</h3>
        {note.backlinks.length === 0 ? (
          <p className="muted">No other notes link here yet.</p>
        ) : (
          <ul>
            {note.backlinks.map((b) => (
              <li key={b.id}>
                <a href="#" onClick={(e) => { e.preventDefault(); onNavigate(b.id); }}>
                  {b.title}
                </a>
                {b.snippet && <span className="snippet">{b.snippet}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
