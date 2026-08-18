import test from 'node:test';
import assert from 'node:assert/strict';
import { splitFrontmatter, stripFrontmatter, joinFrontmatter } from '../server/frontmatter.js';

test('splits frontmatter from the body', () => {
  const { data, body, error } = splitFrontmatter('---\ntype: concept\ntags: [a, b]\n---\n\n# Memex\n\nBody.');
  assert.deepEqual(data, { type: 'concept', tags: ['a', 'b'] });
  assert.equal(body, '# Memex\n\nBody.');
  assert.equal(error, null);
});

test('a document with no frontmatter is all body', () => {
  const { data, body, error } = splitFrontmatter('# Memex\n\nBody.');
  assert.equal(data, null);
  assert.equal(body, '# Memex\n\nBody.');
  assert.equal(error, null);
});

test('a horizontal rule partway down the file is not frontmatter', () => {
  const { data, body } = splitFrontmatter('# Memex\n\n---\n\nBody.');
  assert.equal(data, null);
  assert.match(body, /^# Memex/);
});

test('an empty frontmatter block parses to empty metadata', () => {
  const { data, body, error } = splitFrontmatter('---\n\n---\n\n# Memex');
  assert.deepEqual(data, {});
  assert.equal(body, '# Memex');
  assert.equal(error, null);
});

test('malformed YAML reports an error and still yields the body', () => {
  const { data, body, error } = splitFrontmatter('---\ntype: [oops\n---\n\n# Memex');
  assert.equal(data, null);
  assert.equal(body, '# Memex');
  assert.match(error, /./);
});

test('frontmatter that is not a mapping is rejected', () => {
  const { data, error } = splitFrontmatter('---\n- one\n- two\n---\n\n# Memex');
  assert.equal(data, null);
  assert.match(error, /must be a mapping/);
});

test('CRLF line endings are handled', () => {
  const { data, body } = splitFrontmatter('---\r\ntype: concept\r\n---\r\n\r\n# Memex');
  assert.deepEqual(data, { type: 'concept' });
  assert.match(body, /# Memex/);
});

test('stripFrontmatter returns just the markdown', () => {
  assert.equal(stripFrontmatter('---\ntype: concept\n---\n\n# Memex'), '# Memex');
  assert.equal(stripFrontmatter('# Memex'), '# Memex');
});

test('join and split round-trip', () => {
  const meta = { type: 'concept', title: 'Memex', tags: ['history'] };
  const { data, body } = splitFrontmatter(joinFrontmatter(meta, '# Memex\n\nBody.\n'));
  assert.deepEqual(data, meta);
  assert.equal(body.trim(), '# Memex\n\nBody.');
});

test('joining empty metadata leaves the body alone', () => {
  assert.equal(joinFrontmatter({}, '# Memex'), '# Memex');
  assert.equal(joinFrontmatter(null, '# Memex'), '# Memex');
});
