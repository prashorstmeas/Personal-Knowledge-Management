import { useCallback, useEffect, useRef, useState } from 'react';
import { Note, saveNote, deleteNote } from './api';
import Preview from './Preview';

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
  const [notice, setNotice] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setContent(note.content);
    setTitle(note.title);
    setMode(note.content ? 'preview' : 'edit');
    setSaveState('saved');
    setError(null);
    setNotice(null);
  }, [note.id]);

  const persist = useCallback(
    async (text: string) => {
      setSaveState('saving');
      try {
        await saveNote(note.id, { content: text });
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
    setSaveState('dirty');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(text), 800);
  };

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const commitRename = async () => {
    const next = title.trim();
    if (!next || next === note.id) {
      setTitle(note.id);
      return;
    }
    try {
      const { id, relinked } = await saveNote(note.id, { title: next });
      if (relinked && relinked > 0) {
        setError(null);
        setNotice(`Renamed — rewrote links in ${relinked} note${relinked > 1 ? 's' : ''}.`);
        setTimeout(() => setNotice(null), 4000);
      }
      onRenamed(note.id, id);
    } catch (e) {
      setError((e as Error).message);
      setTitle(note.id);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${note.id}"? The markdown file will be removed.`)) return;
    await deleteNote(note.id);
    onDeleted(note.id);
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

      {error && <div className="error-bar">{error}</div>}
      {notice && <div className="notice-bar">{notice}</div>}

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
