import { NoteMetadata } from './api';

/**
 * OKF trust tier, derived from the `verified` field exactly as the spec
 * defines it: absent means unverified, an entry whose actor carries the
 * `human:` prefix means a person reviewed it, anything else is machine-confirmed.
 */
export function trustTier(meta: NoteMetadata): 'unverified' | 'machine-confirmed' | 'human-reviewed' {
  const verified = meta.verified;
  if (!verified) return 'unverified';
  const entries = Array.isArray(verified) ? verified : [verified];
  if (entries.length === 0) return 'unverified';
  return entries.some((v) => v.by?.startsWith('human:')) ? 'human-reviewed' : 'machine-confirmed';
}

const isStale = (meta: NoteMetadata): boolean =>
  typeof meta.stale_after === 'string' && meta.stale_after < new Date().toISOString().slice(0, 10);

/** The metadata strip under a note's title: what this page is and how much to trust it. */
export default function MetaBar({
  meta,
  metaError,
}: {
  meta: NoteMetadata | null;
  metaError: string | null;
}) {
  if (metaError) {
    return <div className="meta-bar"><span className="chip warn">Frontmatter: {metaError}</span></div>;
  }
  if (!meta || Object.keys(meta).length === 0) return null;

  const tier = trustTier(meta);
  const sources = meta.sources?.length ?? 0;

  return (
    <div className="meta-bar">
      {meta.type && <span className="chip type">{meta.type}</span>}
      {meta.status && meta.status !== 'stable' && (
        <span className={`chip ${meta.status === 'deprecated' ? 'warn' : ''}`}>{meta.status}</span>
      )}
      <span className={`chip trust ${tier}`} title="OKF trust tier, from the `verified` field">
        {tier.replace('-', ' ')}
      </span>
      {sources > 0 && (
        <span className="chip" title="Raw sources this page is drawn from">
          {sources} source{sources === 1 ? '' : 's'}
        </span>
      )}
      {isStale(meta) && (
        <span className="chip warn" title={`Marked stale after ${meta.stale_after}`}>
          needs review
        </span>
      )}
      {meta.tags?.map((t) => (
        <span key={t} className="chip tag">
          #{t}
        </span>
      ))}
    </div>
  );
}
