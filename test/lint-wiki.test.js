import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const script = fileURLToPath(new URL('../scripts/lint-wiki.js', import.meta.url));

let dir;

beforeEach(async () => {
  await fs.rm(dir ?? '', { recursive: true, force: true });
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pkm-lint-'));
});

after(async () => {
  await fs.rm(dir ?? '', { recursive: true, force: true });
});

const write = (id, content) => fs.writeFile(path.join(dir, `${id}.md`), content);

/** Runs the linter against the fixture vault; never throws on a non-zero exit. */
async function lint() {
  try {
    const { stdout, stderr } = await run(process.execPath, [script], {
      env: { ...process.env, NOTES_DIR: dir },
    });
    return { code: 0, out: stdout + stderr };
  } catch (e) {
    return { code: e.code, out: e.stdout + e.stderr };
  }
}

test('a healthy vault passes', async () => {
  await write('Index', '# Index\n\n- [[Memex]]\n- [[Hypertext]]');
  await write('Memex', '# Memex\n\nSee [[Hypertext]].');
  await write('Hypertext', '# Hypertext\n\nSee [[Memex]].');

  const { code, out } = await lint();
  assert.equal(code, 0, out);
  assert.match(out, /0 error\(s\), 0 warning\(s\)/);
});

test('a link with no page is an error', async () => {
  await write('Index', '# Index\n\n- [[Memex]]');
  await write('Memex', '# Memex\n\nSee [[Nowhere]].');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /link to \[\[Nowhere\]\] has no page/);
});

test('links shown as syntax inside code are not treated as real links', async () => {
  await write('Index', '# Index\n\n- [[Memex]]');
  await write('Memex', '# Memex\n\nWrite `[[Some Page]]` or:\n\n```\n[[Another Page]]\n```');

  const { code } = await lint();
  assert.equal(code, 0);
});

test('a dangling link can be declared intentional', async () => {
  await write('Index', '# Index\n\n- [[Memex]]');
  await write('Memex', '# Memex\n\nA [[Future Page]].\n\n<!-- lint-ignore-link: Future Page -->');

  const { code } = await lint();
  assert.equal(code, 0);
});

test('a heading that does not match the filename is an error', async () => {
  await write('Index', '# Index\n\n- [[Memex]]');
  await write('Memex', '# The Memex\n\nBody.');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /heading "The Memex" does not match the filename/);
});

test('a page missing from the index is an error', async () => {
  await write('Index', '# Index\n\n- [[Memex]]');
  await write('Memex', '# Memex\n\nSee [[Hypertext]].');
  await write('Hypertext', '# Hypertext\n\nBody.');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /Hypertext\.md: not listed in Index\.md/);
});

test('an orphan page warns but does not fail', async () => {
  await write('Index', '# Index\n\n- [[Memex]]\n- [[Hypertext]]');
  await write('Memex', '# Memex\n\nBody.');
  await write('Hypertext', '# Hypertext\n\nSee [[Memex]].');

  const { code, out } = await lint();
  assert.equal(code, 0);
  assert.match(out, /Hypertext\.md: orphan/);
  assert.match(out, /0 error\(s\), 1 warning\(s\)/);
});

test('Index, Log and Welcome are not reported as orphans', async () => {
  await write('Index', '# Index\n\n- [[Log]]\n- [[Welcome]]');
  await write('Log', '# Log\n\nBody.');
  await write('Welcome', '# Welcome\n\nBody.');

  const { code, out } = await lint();
  assert.equal(code, 0);
  assert.match(out, /0 error\(s\), 0 warning\(s\)/);
});
