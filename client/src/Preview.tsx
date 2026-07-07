import { useMemo } from 'react';
import { Marked } from 'marked';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderMarkdown(content: string, existingIds: Set<string>): string {
  const marked = new Marked({
    gfm: true,
    breaks: true,
    extensions: [
      {
        name: 'wikiLink',
        level: 'inline',
        start(src: string) {
          const i = src.indexOf('[[');
          return i < 0 ? undefined : i;
        },
        tokenizer(src: string) {
          const m = /^\[\[([^\][|#]+)(?:#[^\][|]*)?(?:\|([^\][]+))?\]\]/.exec(src);
          if (!m) return undefined;
          return {
            type: 'wikiLink',
            raw: m[0],
            target: m[1].trim(),
            label: (m[2] ?? m[1]).trim(),
          };
        },
        renderer(token) {
          const t = token as unknown as { target: string; label: string };
          const missing = !existingIds.has(t.target.toLowerCase());
          return `<a href="#" class="wikilink${missing ? ' missing' : ''}" data-target="${esc(t.target)}">${esc(t.label)}</a>`;
        },
      },
    ],
  });
  return marked.parse(content, { async: false });
}

export default function Preview({
  content,
  existingIds,
  onNavigate,
}: {
  content: string;
  existingIds: Set<string>;
  onNavigate: (title: string) => void;
}) {
  const html = useMemo(() => renderMarkdown(content, existingIds), [content, existingIds]);

  return (
    <div
      className="preview"
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest('a.wikilink');
        if (a) {
          e.preventDefault();
          onNavigate(a.getAttribute('data-target')!);
        }
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
