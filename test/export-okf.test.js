import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { splitFrontmatter } from '../server/frontmatter.js';

const run = promisify(execFile);
const script = fileURLToPath(new URL('../scripts/export-okf.js', import.meta.url));

let vault;
let out;

const page = (id, body, meta) => fs.writeFile(path.join(vault, `${id}.md`), `---\n${meta}\n---\n\n${body}`);
const read = (rel) => fs.readFile(path.join(out, rel), 'utf8');
const exists = (rel) => fs.access(path.join(out, rel)).then(() => true, () => false);

before(async () => {
  vault = await fs.mkdtemp(path.join(os.tmpdir(), 'pkm-vault-'));
  out = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'pkm-okf-')), 'bundle');

  await fs.mkdir(path.join(vault, 'raw'));
  await fs.writeFile(
    path.join(vault, 'raw', 'bush-as-we-may-think.md'),
    'Source: https://example.com/bush\n\n# As We May Think\n\nThe original essay.\n',
  );

  await page('Index', '# Index\n\n- [[Memex]]\n- [[Vannevar Bush]]', 'type: index\ntitle: Index\ndescription: the catalog');
  await page(
    'Memex',
    [
      '# Memex',
      '',
      'Devised by [[Vannevar Bush|Bush]]. See [[Memex#Trails]] and [[Nowhere At All]].',
      '',
      'Syntax stays put: `[[Not A Link]]`.',
      '',
      '```',
      '[[Also Not A Link]]',
      '```',
      '',
      '## Trails',
      '',
      'Associative trails.',
    ].join('\n'),
    'type: concept\ntitle: Memex\ndescription: the 1945 device\ntags:\n  - history',
  );
  await page('Vannevar Bush', '# Vannevar Bush\n\nWrote about the [[Memex]].', 'type: person\ntitle: Vannevar Bush');
  await page('Welcome', '# Welcome\n\nStart at [[Memex]].', 'type: meta\ntitle: Welcome');
  await page(
    'Log',
    [
      '# Log',
      '',
      '## [2026-07-07] ingest | First batch',
      '',
      'Wrote [[Memex]].',
      '',
      '## [2026-08-01] lint | Second pass',
      '',
      'Checked everything.',
    ].join('\n'),
    'type: log\ntitle: Log',
  );

  await run(process.execPath, [script, out], { env: { ...process.env, NOTES_DIR: vault } });
});

after(async () => {
  await fs.rm(vault, { recursive: true, force: true });
  await fs.rm(path.dirname(out), { recursive: true, force: true });
});

test('files are filed by type under slugged names', async () => {
  assert.ok(await exists('concepts/memex.md'));
  assert.ok(await exists('people/vannevar-bush.md'));
  assert.ok(await exists('meta/welcome.md'));
  assert.ok(await exists('sources/bush-as-we-may-think.md'));
});

test('the reserved filenames are lowercase at the bundle root', async () => {
  assert.ok(await exists('index.md'));
  assert.ok(await exists('log.md'));
  assert.equal(await exists('Index.md'), false);
});

test('wiki links become bundle-relative markdown links', async () => {
  const memex = await read('concepts/memex.md');
  assert.match(memex, /\[Bush\]\(\/people\/vannevar-bush\.md\)/);
});

test('a heading anchor survives the rewrite', async () => {
  assert.match(await read('concepts/memex.md'), /\[Memex\]\(\/concepts\/memex\.md#trails\)/);
});

test('wiki links shown as syntax in code are left verbatim', async () => {
  const memex = await read('concepts/memex.md');
  assert.match(memex, /`\[\[Not A Link\]\]`/);
  assert.match(memex, /\[\[Also Not A Link\]\]/);
});

test('a link with no target is flattened to plain text', async () => {
  const memex = await read('concepts/memex.md');
  assert.match(memex, /Nowhere At All/);
  assert.doesNotMatch(memex, /\[\[Nowhere At All\]\]/);
  assert.doesNotMatch(memex, /\[Nowhere At All\]\(/);
});

test('no wiki-link syntax escapes into the bundle outside code', async () => {
  for (const rel of ['index.md', 'log.md', 'people/vannevar-bush.md', 'meta/welcome.md']) {
    assert.doesNotMatch(await read(rel), /\[\[/, `${rel} still contains wiki links`);
  }
});

test('only the root index declares the OKF version', async () => {
  const root = splitFrontmatter(await read('index.md')).data;
  assert.equal(root.okf_version, '0.2');
  assert.equal(root.type, 'index');

  const section = splitFrontmatter(await read('concepts/index.md')).data;
  assert.equal(section.okf_version, undefined);
  assert.equal(section.type, 'index');
});

test('indexes list their pages in the shape OKF specifies', async () => {
  assert.match(await read('concepts/index.md'), /^\* \[Memex\]\(\/concepts\/memex\.md\) - the 1945 device$/m);
  assert.match(await read('index.md'), /^## Concepts$/m);
});

test('page metadata is carried through unchanged', async () => {
  const meta = splitFrontmatter(await read('concepts/memex.md')).data;
  assert.equal(meta.type, 'concept');
  assert.equal(meta.title, 'Memex');
  assert.deepEqual(meta.tags, ['history']);
});

test('the log is regrouped newest first under ISO date headings', async () => {
  const log = await read('log.md');
  assert.match(log, /## 2026-08-01/);
  assert.match(log, /## 2026-07-07/);
  assert.ok(log.indexOf('## 2026-08-01') < log.indexOf('## 2026-07-07'), 'newest date should come first');
  assert.match(log, /\*\*Creation\*\* — First batch\./);
  assert.match(log, /\*\*Update\*\* — Second pass\./);
});

test('raw sources are exported as concepts with their origin URL', async () => {
  const { data, body } = splitFrontmatter(await read('sources/bush-as-we-may-think.md'));
  assert.equal(data.type, 'source');
  assert.equal(data.title, 'As We May Think');
  assert.equal(data.resource, 'https://example.com/bush');
  assert.match(body, /The original essay\./);
  assert.doesNotMatch(body, /^Source:/m);
});

test('exporting never touches the raw sources', async () => {
  const original = await fs.readFile(path.join(vault, 'raw', 'bush-as-we-may-think.md'), 'utf8');
  assert.match(original, /^Source: https:\/\/example\.com\/bush/);
});

test('every file in the bundle satisfies the one OKF requirement', async () => {
  const walk = async (dir) => {
    const out = [];
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...(await walk(full)));
      else if (e.name.endsWith('.md')) out.push(full);
    }
    return out;
  };

  const files = await walk(out);
  assert.ok(files.length >= 10);
  for (const file of files) {
    const { data, error } = splitFrontmatter(await fs.readFile(file, 'utf8'));
    assert.equal(error, null, `${file}: ${error}`);
    assert.ok(data && typeof data.type === 'string' && data.type, `${file} has no type`);
  }
});
