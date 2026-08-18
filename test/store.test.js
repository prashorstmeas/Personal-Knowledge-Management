import test, { before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let dir;
let store;

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pkm-store-'));
  process.env.NOTES_DIR = dir;
  store = await import('../server/store.js');
});

beforeEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
});

after(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

const write = (id, content) => fs.writeFile(path.join(dir, `${id}.md`), content);

test('sanitizeTitle strips characters that are illegal in filenames', () => {
  assert.equal(store.sanitizeTitle('a/b:c*d?e"f<g>h|i[j]k#l^m'), 'a b c d e f g h i j k l m');
  assert.equal(store.sanitizeTitle('  spaced   out  '), 'spaced out');
});

test('sanitizeTitle rejects a title with nothing usable left', () => {
  assert.throws(() => store.sanitizeTitle('///'), { status: 400 });
  assert.throws(() => store.sanitizeTitle(''), { status: 400 });
});

test('extractLinks handles labels, headings and case-insensitive duplicates', () => {
  const links = store.extractLinks(
    'See [[Memex]], [[Memex|the memex]], [[memex]] and [[Hypertext#History]].',
  );
  assert.deepEqual(links, ['Memex', 'Hypertext']);
});

test('extractLinks ignores empty and malformed links', () => {
  assert.deepEqual(store.extractLinks('[[]] [[ ]] [not a link] [[unclosed'), []);
});

test('rewriteLinks repoints a target while preserving label and heading', () => {
  const before = 'A [[Memex]], a [[memex|device]], a [[Memex#Trails]], and a [[Hypertext]].';
  assert.equal(
    store.rewriteLinks(before, 'Memex', 'The Memex'),
    'A [[The Memex]], a [[The Memex|device]], a [[The Memex#Trails]], and a [[Hypertext]].',
  );
});

test('rewriteLinks leaves content untouched when nothing matches', () => {
  const content = 'Nothing to see in [[Hypertext]] here.';
  assert.equal(store.rewriteLinks(content, 'Memex', 'The Memex'), content);
});

test('listNotes returns markdown files newest first and ignores subdirectories', async () => {
  await write('Older', 'a');
  await write('Newer', 'b');
  await fs.utimes(path.join(dir, 'Older.md'), new Date(1000), new Date(1000));
  await fs.mkdir(path.join(dir, 'raw'));
  await fs.writeFile(path.join(dir, 'raw', 'source.md'), 'raw source');
  await fs.writeFile(path.join(dir, 'notes.txt'), 'not markdown');

  const ids = (await store.listNotes()).map((n) => n.id);
  assert.deepEqual(ids, ['Newer', 'Older']);
});

test('note ids cannot escape the vault directory', async () => {
  await assert.rejects(() => store.readNote('../escape'), { status: 400 });
  await assert.rejects(() => store.readNote('sub/dir'), { status: 400 });
  await assert.rejects(() => store.writeNote('../escape', 'x'), { status: 400 });
  await assert.rejects(() => store.readNote('nul\0byte'), { status: 400 });
});

test('resolveId matches titles case-insensitively', async () => {
  await write('LLM Wiki', 'x');
  assert.equal(await store.resolveId('llm wiki'), 'LLM Wiki');
  assert.equal(await store.resolveId('missing'), null);
});

test('retargetLinks rewrites every inbound link in the vault', async () => {
  await write('Memex', 'I am [[Memex]] and I link to [[Hypertext]].');
  await write('Hypertext', 'Descends from the [[memex|Memex idea]].');
  await write('Unrelated', 'No links here.');

  const updated = (await store.retargetLinks('Memex', 'The Memex')).sort();

  assert.deepEqual(updated, ['Hypertext', 'Memex']);
  assert.equal(await store.readNote('Hypertext'), 'Descends from the [[The Memex|Memex idea]].');
  assert.equal(
    await store.readNote('Memex'),
    'I am [[The Memex]] and I link to [[Hypertext]].',
  );
  assert.equal(await store.readNote('Unrelated'), 'No links here.');
});

test('backlinks find linking notes and quote the matching line', async () => {
  await write('Memex', '# Memex');
  await write('Hypertext', '# Hypertext\n\nBuilds on the [[Memex]].\nAnother line.');
  await write('Self', 'Links to [[Self]] only.');

  const backlinks = await store.backlinksFor('Memex');

  assert.equal(backlinks.length, 1);
  assert.equal(backlinks[0].id, 'Hypertext');
  assert.equal(backlinks[0].snippet, 'Builds on the [[Memex]].');
});

test('a note is never its own backlink', async () => {
  await write('Self', 'Links to [[self]].');
  assert.deepEqual(await store.backlinksFor('Self'), []);
});
