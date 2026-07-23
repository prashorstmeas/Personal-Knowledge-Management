import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as store from './store.js';

const PORT = process.env.PORT || 3001;
const app = express();
app.use(express.json({ limit: '5mb' }));

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    const status = err.status ?? (err.code === 'ENOENT' ? 404 : 500);
    res.status(status).json({ error: err.message });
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
  '/api/search',
  wrap(async (req, res) => {
    res.json(await store.searchNotes(String(req.query.q ?? '')));
  }),
);

app.get(
  '/api/graph',
  wrap(async (_req, res) => {
    res.json(await store.graph());
  }),
);

app.get(
  '/api/tags',
  wrap(async (_req, res) => {
    res.json(await store.allTags());
  }),
);

app.get(
  '/api/health',
  wrap(async (_req, res) => {
    res.json(await store.health());
  }),
);

app.get(
  '/api/notes/:id',
  wrap(async (req, res) => {
    const id = req.params.id;
    const content = await store.readNote(id);
    const existing = new Set((await store.listNotes()).map((n) => n.id.toLowerCase()));
    res.json({
      id,
      title: id,
      content,
      links: store
        .extractLinks(content)
        .map((t) => ({ target: t, exists: existing.has(t.toLowerCase()) })),
      backlinks: await store.backlinksFor(id),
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
    if (req.body?.title && req.body.title !== id) {
      const newId = store.sanitizeTitle(req.body.title);
      const clash = await store.resolveId(newId);
      if (clash && clash !== id) {
        return res.status(409).json({ error: `A note named "${newId}" already exists` });
      }
      await store.renameNote(id, newId);
      const relinked = await store.rewriteLinks(id, newId);
      id = newId;
      return res.json({ id, title: id, relinked });
    }
    res.json({ id, title: id });
  }),
);

app.delete(
  '/api/notes/:id',
  wrap(async (req, res) => {
    await store.removeNote(req.params.id);
    res.status(204).end();
  }),
);

// Serve the built client (production); in dev, Vite serves the client itself.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
      return res.sendFile(path.join(dist, 'index.html'));
    }
    next();
  });
}

await store.ensureDir();
app.listen(PORT, () => {
  console.log(`PKM server on http://localhost:${PORT} (notes in ${store.NOTES_DIR})`);
});
