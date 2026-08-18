export interface NoteMeta {
  id: string;
  title: string;
  mtime: number;
}

export interface Backlink {
  id: string;
  title: string;
  snippet: string;
}

/** OKF frontmatter. Only `type` is required by the spec; the rest is advisory. */
export interface NoteMetadata {
  type?: string;
  title?: string;
  description?: string;
  resource?: string;
  tags?: string[];
  status?: 'draft' | 'stable' | 'deprecated';
  stale_after?: string;
  generated?: { by?: string; at?: string };
  verified?: { by?: string; at?: string } | { by?: string; at?: string }[];
  sources?: { id?: string; title?: string; resource?: string; author?: string }[];
  [key: string]: unknown;
}

export interface Note {
  id: string;
  title: string;
  /** The whole file, frontmatter included — this is what the editor edits. */
  content: string;
  /** Parsed frontmatter, or null when absent or malformed. */
  meta: NoteMetadata | null;
  /** Why the frontmatter failed to parse, when it did. */
  metaError: string | null;
  /** The markdown after the frontmatter block. */
  body: string;
  links: { target: string; exists: boolean }[];
  backlinks: Backlink[];
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const listNotes = (): Promise<NoteMeta[]> => fetch('/api/notes').then((r) => json(r));

export const getNote = (id: string): Promise<Note> =>
  fetch(`/api/notes/${encodeURIComponent(id)}`).then((r) => json(r));

export const createNote = (title: string, content = ''): Promise<{ id: string }> =>
  fetch('/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  }).then((r) => json(r));

export const saveNote = (id: string, body: { content?: string; title?: string }): Promise<{ id: string }> =>
  fetch(`/api/notes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => json(r));

export const deleteNote = (id: string): Promise<void> =>
  fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }).then((r) => json(r));
