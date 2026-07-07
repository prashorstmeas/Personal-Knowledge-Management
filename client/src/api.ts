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

export interface Note {
  id: string;
  title: string;
  content: string;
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
