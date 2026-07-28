import { useMemo } from 'react';
import { renderMarkdown } from './markdown';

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
