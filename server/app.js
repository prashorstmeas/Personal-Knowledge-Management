import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as store from './store.js';

const eq = (a, b) => a.toLowerCase() === b.toLowerCase();

const wrap = (fn) => (req, res, next) =>
  fn(req, res).catch((err) => {
    if (res.headersSent) return next(err);
    const status = err.status ?? (err.code === 'ENOENT' ? 404 : 500);
    res.status(status).json({ error: err.message });
  });

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Malformed JSON bodies should answer in JSON like the rest of the API.
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Request body is not valid JSON' });
    }
    next(err);
  });

  app.get(
    '/api/notes',
    wrap(async (_req, res) => {
      res.json(await store.listNotes());
    }),
  );

  app.post(
    '/api/notes',
    wrap(async (req, res) => {
      const id = store.sanitizeTitle(req.body?.title ?? '');
      if (await store.resolveId(id)) {
        return res.status(409).json({ error: `A note named "${id}" already exists` });
      }
      await store.writeNote(id, req.body?.content ?? '');
      res.status(201).json({ id, title: id });
    }),
  );

  app.get(
    '/api/notes/:id',
    wrap(async (req, res) => {
      // One directory scan serves the note, its link targets and its backlinks.
      const all = await store.loadAll();
      const note = all.find((n) => eq(n.id, req.params.id));
      if (!note) return res.status(404).json({ error: 'Note not found' });
      const existing = new Set(all.map((n) => n.id.toLowerCase()));
      res.json({
        id: note.id,
        title: note.title,
        content: note.content,
        // OKF frontmatter, and the body with the block removed. `meta` is null
        // when a note has no frontmatter or its frontmatter does not parse;
        // `metaError` says which.
        meta: note.data,
        metaError: note.error,
        body: note.body,
        links: store
          .extractLinks(note.body)
          .map((t) => ({ target: t, exists: existing.has(t.toLowerCase()) })),
        backlinks: store.backlinksIn(all, note.id),
      });
    }),
  );

  app.put(
    '/api/notes/:id',
    wrap(async (req, res) => {
      let id = req.params.id;
      if (!(await store.exists(id))) {
        return res.status(404).json({ error: 'Note not found' });
      }
      if (typeof req.body?.content === 'string') {
        await store.writeNote(id, req.body.content);
      }
      let relinked = [];
      if (req.body?.title && req.body.title !== id) {
        const newId = store.sanitizeTitle(req.body.title);
        const clash = await store.resolveId(newId);
        if (clash && clash !== id) {
          return res.status(409).json({ error: `A note named "${newId}" already exists` });
        }
        if (newId !== id) {
          await store.renameNote(id, newId);
          // Keep the graph intact: repoint every [[old title]] at the new one.
          relinked = await store.retargetLinks(id, newId);
          id = newId;
        }
      }
      res.json({ id, title: id, relinked });
    }),
  );

  app.delete(
    '/api/notes/:id',
    wrap(async (req, res) => {
      await store.removeNote(req.params.id);
      res.status(204).end();
    }),
  );

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown API endpoint' }));

  // Serve the built client (production); in dev, Vite serves the client itself.
  const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.use((req, res, next) => {
      if (req.method === 'GET') return res.sendFile(path.join(dist, 'index.html'));
      next();
    });
  }

  return app;
}
