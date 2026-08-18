import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';

let dir;
let server;
let base;

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pkm-api-'));
  process.env.NOTES_DIR = dir;
  const { createApp } = await import('../server/app.js');
  server = createApp().listen(0);
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
});

after(async () => {
  server?.close();
  await fs.rm(dir, { recursive: true, force: true });
});

const api = (method, url, body) =>
  fetch(base + url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const seed = (id, content) => fs.writeFile(path.join(dir, `${id}.md`), content);

test('creates, reads, updates and deletes a note', async () => {
  const created = await api('POST', '/api/notes', { title: 'First Note', content: 'hello' });
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { id: 'First Note', title: 'First Note' });

  const read = await api('GET', '/api/notes/First%20Note');
  assert.equal(read.status, 200);
  assert.equal((await read.json()).content, 'hello');

  assert.equal((await api('PUT', '/api/notes/First%20Note', { content: 'goodbye' })).status, 200);
  assert.equal(await fs.readFile(path.join(dir, 'First Note.md'), 'utf8'), 'goodbye');

  assert.equal((await api('DELETE', '/api/notes/First%20Note')).status, 204);
  assert.equal((await api('GET', '/api/notes/First%20Note')).status, 404);
});

test('a created title is sanitized into a legal filename', async () => {
  const res = await api('POST', '/api/notes', { title: 'in/valid:name' });
  assert.equal((await res.json()).id, 'in valid name');
});

test('creating a note that already exists conflicts, ignoring case', async () => {
  await seed('Memex', 'x');
  const res = await api('POST', '/api/notes', { title: 'memex' });
  assert.equal(res.status, 409);
  assert.match((await res.json()).error, /already exists/);
});

test('creating a note with an unusable title is a 400', async () => {
  assert.equal((await api('POST', '/api/notes', { title: '///' })).status, 400);
  assert.equal((await api('POST', '/api/notes', {})).status, 400);
});

test('reading a note resolves the title case-insensitively', async () => {
  await seed('LLM Wiki', '# LLM Wiki');
  const res = await api('GET', '/api/notes/llm%20wiki');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).id, 'LLM Wiki');
});

test('reading a note reports which of its links resolve', async () => {
  await seed('Hypertext', 'Links to [[Memex]] and [[Nothing Here]].');
  await seed('Memex', '# Memex');

  const body = await (await api('GET', '/api/notes/Hypertext')).json();

  assert.deepEqual(body.links, [
    { target: 'Memex', exists: true },
    { target: 'Nothing Here', exists: false },
  ]);
});

test('reading a note lists its backlinks with snippets', async () => {
  await seed('Memex', '# Memex');
  await seed('Hypertext', 'Builds on the [[Memex]].');

  const body = await (await api('GET', '/api/notes/Memex')).json();

  assert.equal(body.backlinks.length, 1);
  assert.equal(body.backlinks[0].id, 'Hypertext');
  assert.equal(body.backlinks[0].snippet, 'Builds on the [[Memex]].');
});

test('renaming a note repoints every inbound link', async () => {
  await seed('Memex', '# Memex');
  await seed('Hypertext', 'Builds on the [[Memex]] and [[memex|the idea]].');

  const res = await api('PUT', '/api/notes/Memex', { title: 'The Memex' });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.id, 'The Memex');
  assert.deepEqual(body.relinked, ['Hypertext']);
  assert.equal(
    await fs.readFile(path.join(dir, 'Hypertext.md'), 'utf8'),
    'Builds on the [[The Memex]] and [[The Memex|the idea]].',
  );
  assert.equal((await api('GET', '/api/notes/Memex')).status, 404);
});

test('renaming saves content and moves the file in one request', async () => {
  await seed('Draft', 'old');
  const res = await api('PUT', '/api/notes/Draft', { content: 'new', title: 'Final' });

  assert.equal(res.status, 200);
  assert.equal(await fs.readFile(path.join(dir, 'Final.md'), 'utf8'), 'new');
});

test('renaming onto an existing title conflicts', async () => {
  await seed('One', 'a');
  await seed('Two', 'b');
  assert.equal((await api('PUT', '/api/notes/One', { title: 'Two' })).status, 409);
  assert.equal(await fs.readFile(path.join(dir, 'One.md'), 'utf8'), 'a');
});

test('updating or deleting a missing note is a 404', async () => {
  assert.equal((await api('PUT', '/api/notes/Ghost', { content: 'x' })).status, 404);
  assert.equal((await api('DELETE', '/api/notes/Ghost')).status, 404);
});

test('note ids cannot escape the vault directory', async () => {
  const res = await fetch(`${base}/api/notes/..%2F..%2Fescape`);
  assert.equal(res.status, 404);
  const put = await api('PUT', '/api/notes/..%2F..%2Fescape', { content: 'pwned' });
  assert.equal(put.status, 404);
  assert.deepEqual(await fs.readdir(dir), []);
});

test('a malformed JSON body gets a JSON error, not an HTML page', async () => {
  const res = await fetch(`${base}/api/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ not json',
  });
  assert.equal(res.status, 400);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.match((await res.json()).error, /valid JSON/);
});

test('an unknown API route answers with JSON', async () => {
  const res = await api('GET', '/api/nope');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /application\/json/);
});

test('listing returns notes newest first', async () => {
  await seed('Older', 'a');
  await seed('Newer', 'b');
  await fs.utimes(path.join(dir, 'Older.md'), new Date(1000), new Date(1000));

  const list = await (await api('GET', '/api/notes')).json();
  assert.deepEqual(list.map((n) => n.id), ['Newer', 'Older']);
});

test('reading a note returns its parsed OKF frontmatter and body', async () => {
  await seed('Memex', '---\ntype: concept\ntitle: Memex\ntags: [history]\n---\n\n# Memex\n\nSee [[Nothing]].');

  const body = await (await api('GET', '/api/notes/Memex')).json();

  assert.deepEqual(body.meta, { type: 'concept', title: 'Memex', tags: ['history'] });
  assert.equal(body.metaError, null);
  assert.equal(body.body, '# Memex\n\nSee [[Nothing]].');
  // `content` stays whole so the editor round-trips the file.
  assert.match(body.content, /^---\ntype: concept/);
});

test('a note without frontmatter reports null metadata', async () => {
  await seed('Plain', '# Plain\n\nNo metadata here.');

  const body = await (await api('GET', '/api/notes/Plain')).json();

  assert.equal(body.meta, null);
  assert.equal(body.metaError, null);
  assert.equal(body.body, '# Plain\n\nNo metadata here.');
});

test('unparseable frontmatter is reported rather than failing the request', async () => {
  await seed('Broken', '---\ntype: [oops\n---\n\n# Broken');

  const res = await api('GET', '/api/notes/Broken');

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.meta, null);
  assert.match(body.metaError, /./);
  assert.equal(body.body, '# Broken');
});

test('links and backlinks come from the body, not the metadata', async () => {
  await seed('Memex', '---\ntype: concept\ndescription: mentions [[Hypertext]] in metadata\n---\n\n# Memex');
  await seed('Hypertext', '---\ntype: concept\n---\n\n# Hypertext\n\nSee [[Memex]].');

  const memex = await (await api('GET', '/api/notes/Memex')).json();
  assert.deepEqual(memex.links, []);
  assert.equal(memex.backlinks.length, 1);

  const hypertext = await (await api('GET', '/api/notes/Hypertext')).json();
  assert.deepEqual(hypertext.backlinks, []);
});
