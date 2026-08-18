import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, safeHref } from '../client/src/markdown.ts';

const existing = new Set(['memex']);
const render = (md) => renderMarkdown(md, existing);

test('renders wiki links and flags targets that do not exist yet', () => {
  const html = render('[[Memex]] and [[Nothing Here]]');
  assert.match(html, /class="wikilink" data-target="Memex">Memex<\/a>/);
  assert.match(html, /class="wikilink missing" data-target="Nothing Here">Nothing Here<\/a>/);
});

test('renders a wiki link label and strips the heading anchor', () => {
  const html = render('[[Memex#Trails|associative trails]]');
  assert.match(html, /data-target="Memex">associative trails<\/a>/);
});

test('escapes HTML embedded in note content', () => {
  const html = render('<img src=x onerror="alert(1)">\n\nand <b>inline</b> too');
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /<b>/);
  assert.match(html, /&lt;img/);
  assert.match(html, /&lt;b&gt;/);
});

test('escapes HTML that arrives through a wiki link label', () => {
  const html = render('[[Memex|<script>alert(1)</script>]]');
  assert.doesNotMatch(html, /<script>/);
});

test('drops links with an unsafe scheme but keeps their text', () => {
  const html = render('[click me](javascript:alert(1))');
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /click me/);
});

test('keeps ordinary links and marks them safe to open', () => {
  const html = render('[docs](https://example.com/page)');
  assert.match(html, /href="https:\/\/example\.com\/page"/);
    assert.match(html, /rel="noopener noreferrer"/);
});

test('drops images with an unsafe source', () => {
  assert.doesNotMatch(render('![x](javascript:alert(1))'), /<img/);
  assert.match(render('![alt](https://example.com/a.png)'), /<img src="https:\/\/example\.com\/a\.png"/);
});

test('safeHref allows relative and allowlisted URLs only', () => {
  assert.equal(safeHref('/notes/x'), '/notes/x');
  assert.equal(safeHref('#section'), '#section');
  assert.equal(safeHref('https://example.com'), 'https://example.com');
  assert.equal(safeHref('mailto:a@b.c'), 'mailto:a@b.c');
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('data:text/html,<script>'), null);
});

test('safeHref is not fooled by control characters inside the scheme', () => {
  assert.equal(safeHref('java\nscript:alert(1)'), null);
  assert.equal(safeHref('  JavaScript:alert(1)'), null);
  assert.equal(safeHref('java\tscript:alert(1)'), null);
});

test('renders standard markdown', () => {
  assert.match(render('# Title'), /<h1>Title<\/h1>/);
  assert.match(render('- one\n- two'), /<li>one<\/li>/);
  assert.match(render('`code`'), /<code>code<\/code>/);
});

test('frontmatter is metadata, not content, so it is never rendered', () => {
  const html = render('---\ntype: concept\ntitle: Memex\n---\n\n# Memex\n\nBody.');
  assert.doesNotMatch(html, /type: concept/);
  assert.doesNotMatch(html, /<hr>/);
  assert.match(html, /<h1>Memex<\/h1>/);
});

test('a horizontal rule in the body still renders', () => {
  assert.match(render('Above\n\n---\n\nBelow'), /<hr>/);
});
