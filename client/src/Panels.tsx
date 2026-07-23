import { useEffect, useState } from 'react';
import { getTags, getHealth, TagInfo, Health } from './api';

export function TagsPanel({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    getTags().then(setTags).catch(() => setTags([]));
  }, []);

  if (tags.length === 0) {
    return (
      <p className="muted hint">
        No tags yet. Add <code>#tags</code> anywhere in a note to group it here.
      </p>
    );
  }
  return (
    <div className="panel">
      {tags.map((t) => (
        <div key={t.tag}>
          <button
            className="panel-row"
            onClick={() => setOpen(open === t.tag ? null : t.tag)}
          >
            <span className="tag-chip">#{t.tag}</span>
            <span className="count">{t.count}</span>
          </button>
          {open === t.tag &&
            t.notes.map((n) => (
              <button key={n.id} className="panel-sub" onClick={() => onNavigate(n.id)}>
                {n.title}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}

export function HealthPanel({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  if (!health) return <p className="muted hint">Loading…</p>;
  return (
    <div className="panel">
      <h4 className="panel-title">Unresolved links ({health.unresolved.length})</h4>
      {health.unresolved.length === 0 ? (
        <p className="muted hint">Every link resolves. 🎉</p>
      ) : (
        health.unresolved.map((u) => (
          <button
            key={u.target}
            className="panel-row wrap"
            title={`Linked from: ${u.from.map((f) => f.title).join(', ')}`}
            onClick={() => onNavigate(u.target)}
          >
            <span className="missing-name">{u.target}</span>
            <span className="count">{u.from.length}</span>
          </button>
        ))
      )}

      <h4 className="panel-title">Orphan notes ({health.orphans.length})</h4>
      {health.orphans.length === 0 ? (
        <p className="muted hint">No orphans — every note is linked.</p>
      ) : (
        health.orphans.map((o) => (
          <button key={o.id} className="panel-sub" onClick={() => onNavigate(o.id)}>
            {o.title}
          </button>
        ))
      )}
    </div>
  );
}
