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

/** Writes a page with OKF frontmatter; `meta` is raw YAML lines. */
const write = (id, body, meta = `type: concept\ntitle: ${id}`) =>
  fs.writeFile(path.join(dir, `${id}.md`), `---\n${meta}\n---\n\n${body}`);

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

/** The two-page vault most tests build on. */
async function healthyVault() {
  await write('Index', '# Index\n\n- [[Memex]]\n- [[Hypertext]]', 'type: index\ntitle: Index');
  await write('Memex', '# Memex\n\nSee [[Hypertext]].');
  await write('Hypertext', '# Hypertext\n\nSee [[Memex]].');
}

test('a healthy vault passes', async () => {
  await healthyVault();

  const { code, out } = await lint();
  assert.equal(code, 0, out);
  assert.match(out, /0 error\(s\), 0 warning\(s\)/);
  assert.match(out, /3 pages \(3 with an OKF type\)/);
});

test('a link with no page is an error', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\nSee [[Nowhere]].');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /link to \[\[Nowhere\]\] has no page/);
});

test('links shown as syntax inside code are not treated as real links', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\n[[Hypertext]], `[[Some Page]]` or:\n\n```\n[[Another Page]]\n```');

  const { code, out } = await lint();
  assert.equal(code, 0, out);
});

test('a dangling link can be declared intentional', async () => {
  await healthyVault();
  await write(
    'Memex',
    '# Memex\n\n[[Hypertext]] and a [[Future Page]].\n\n<!-- lint-ignore-link: Future Page -->',
  );

  const { code, out } = await lint();
  assert.equal(code, 0, out);
});

test('a heading that does not match the filename is an error', async () => {
  await healthyVault();
  await write('Memex', '# The Memex\n\nSee [[Hypertext]].');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /heading "The Memex" does not match the filename/);
});

test('a page missing from the index is an error', async () => {
  await healthyVault();
  await write('Folgezettel', '# Folgezettel\n\nSee [[Memex]].');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /Folgezettel\.md: not listed in Index\.md/);
});

test('an orphan page warns but does not fail', async () => {
  await healthyVault();
  await write('Hypertext', '# Hypertext\n\nSee [[Memex]].');
  await write('Memex', '# Memex\n\nNothing links out.');

  const { code, out } = await lint();
  assert.equal(code, 0, out);
  assert.match(out, /Hypertext\.md: orphan/);
  assert.match(out, /0 error\(s\), 1 warning\(s\)/);
});

test('links from the index and log do not save a page from being an orphan', async () => {
  await write('Index', '# Index\n\n- [[Memex]]', 'type: index\ntitle: Index');
  await write('Memex', '# Memex\n\nNothing links here but the Index.');

  const { out } = await lint();
  assert.match(out, /Memex\.md: orphan/);
});

test('Index, Log and Welcome are not reported as orphans', async () => {
  await write('Index', '# Index\n\n- [[Log]]\n- [[Welcome]]', 'type: index\ntitle: Index');
  await write('Log', '# Log\n\nBody.', 'type: log\ntitle: Log');
  await write('Welcome', '# Welcome\n\nBody.', 'type: meta\ntitle: Welcome');

  const { code, out } = await lint();
  assert.equal(code, 0, out);
  assert.match(out, /0 error\(s\), 0 warning\(s\)/);
});

// ---- OKF conformance -------------------------------------------------------

test('a page with no frontmatter is an error', async () => {
  await healthyVault();
  await fs.writeFile(path.join(dir, 'Memex.md'), '# Memex\n\nSee [[Hypertext]].');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /Memex\.md: no YAML frontmatter/);
});

test('frontmatter that does not parse is an error, not a crash', async () => {
  await healthyVault();
  await fs.writeFile(path.join(dir, 'Memex.md'), '---\ntype: [oops\n---\n\n# Memex\n\n[[Hypertext]]');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /Memex\.md: frontmatter does not parse/);
});

test('frontmatter without a type is an error', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\nSee [[Hypertext]].', 'title: Memex');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /Memex\.md: frontmatter has no non-empty "type"/);
});

test('a frontmatter title that contradicts the filename is an error', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\nSee [[Hypertext]].', 'type: concept\ntitle: The Memex');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /frontmatter title "The Memex" does not match the filename/);
});

test('an unknown status is an error', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\n[[Hypertext]]', 'type: concept\ntitle: Memex\nstatus: probably-fine');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /status "probably-fine" is not draft, stable or deprecated/);
});

test('the spec statuses are accepted', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\n[[Hypertext]]', 'type: concept\ntitle: Memex\nstatus: deprecated');

  const { code, out } = await lint();
  assert.equal(code, 0, out);
});

test('an actor outside the OKF convention is an error', async () => {
  await healthyVault();
  await write(
    'Memex',
    '# Memex\n\n[[Hypertext]]',
    'type: concept\ntitle: Memex\ngenerated:\n  by: some robot\n  at: 2026-07-07T00:00:00Z',
  );

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /generated\.by "some robot" is not an OKF actor/);
});

test('the three OKF actor forms are accepted', async () => {
  await healthyVault();
  await write(
    'Memex',
    '# Memex\n\n[[Hypertext]]',
    [
      'type: concept',
      'title: Memex',
      'generated:',
      '  by: acme-agent/1.2',
      '  at: 2026-07-07T00:00:00Z',
      'verified:',
      '  - by: "human:ada"',
      '    at: 2026-07-08T00:00:00Z',
      '  - by: "process:nightly-check"',
      '    at: 2026-07-09T00:00:00Z',
    ].join('\n'),
  );

  const { code, out } = await lint();
  assert.equal(code, 0, out);
});

test('a source without a resource is an error', async () => {
  await healthyVault();
  await write(
    'Memex',
    '# Memex\n\n[[Hypertext]]',
    'type: concept\ntitle: Memex\nsources:\n  - title: A source with no resource',
  );

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /sources\[0\] has no "resource"/);
});

test('a cited source missing from raw/ warns', async () => {
  await healthyVault();
  await write(
    'Memex',
    '# Memex\n\n[[Hypertext]]',
    'type: concept\ntitle: Memex\nsources:\n  - resource: /raw/not-here.md',
  );

  const { code, out } = await lint();
  assert.equal(code, 0, out);
  assert.match(out, /cited source \/raw\/not-here\.md is not in raw\//);
});

test('okf_version outside the root index is an error', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\n[[Hypertext]]', 'type: concept\ntitle: Memex\nokf_version: "0.2"');

  const { code, out } = await lint();
  assert.equal(code, 1);
  assert.match(out, /okf_version belongs only in the bundle-root index/);
});

test('a malformed stale_after is an error and a past one warns', async () => {
  await healthyVault();
  await write('Memex', '# Memex\n\n[[Hypertext]]', 'type: concept\ntitle: Memex\nstale_after: soon');
  const bad = await lint();
  assert.equal(bad.code, 1);
  assert.match(bad.out, /stale_after "soon" is not a YYYY-MM-DD date/);

  await write('Memex', '# Memex\n\n[[Hypertext]]', 'type: concept\ntitle: Memex\nstale_after: 2020-01-01');
  const stale = await lint();
  assert.equal(stale.code, 0, stale.out);
  assert.match(stale.out, /past its stale_after date \(2020-01-01\)/);
});
