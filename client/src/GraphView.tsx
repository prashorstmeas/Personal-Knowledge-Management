import { useEffect, useMemo, useRef, useState } from 'react';
import { GraphData } from './api';

interface Sim {
  id: string;
  title: string;
  degree: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * A dependency-free force-directed graph. Runs a lightweight spring/repulsion
 * simulation on a canvas-sized SVG. Node size scales with link degree; click a
 * node to open it. Drag the background isn't needed at this scale.
 */
export default function GraphView({
  data,
  activeId,
  onNavigate,
  onClose,
}: {
  data: GraphData;
  activeId?: string;
  onNavigate: (id: string) => void;
  onClose: () => void;
}) {
  const W = 900;
  const H = 620;
  const [nodes, setNodes] = useState<Sim[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const frame = useRef<number>();

  // Adjacency for highlighting a node's neighbourhood on hover.
  const neighbours = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const e of data.edges) {
      if (!m.has(e.source)) m.set(e.source, new Set());
      if (!m.has(e.target)) m.set(e.target, new Set());
      m.get(e.source)!.add(e.target);
      m.get(e.target)!.add(e.source);
    }
    return m;
  }, [data.edges]);

  useEffect(() => {
    // Seed nodes on a circle so the layout unfolds deterministically.
    const seeded: Sim[] = data.nodes.map((n, i) => {
      const a = (i / Math.max(1, data.nodes.length)) * Math.PI * 2;
      return {
        ...n,
        x: W / 2 + Math.cos(a) * 220,
        y: H / 2 + Math.sin(a) * 220,
        vx: 0,
        vy: 0,
      };
    });
    const index = new Map(seeded.map((n, i) => [n.id, i]));
    let ticks = 0;

    const step = () => {
      const k = 0.02; // spring strength
      const rest = 90; // ideal edge length
      const repel = 5200; // node repulsion
      for (let i = 0; i < seeded.length; i++) {
        const a = seeded[i];
        // Repulsion between all pairs.
        for (let j = i + 1; j < seeded.length; j++) {
          const b = seeded[j];
          let dx = a.x - b.x;
          let dy = a.y - b.y;
          let d2 = dx * dx + dy * dy || 0.01;
          const f = repel / d2;
          const d = Math.sqrt(d2);
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          a.vx += fx;
          a.vy += fy;
          b.vx -= fx;
          b.vy -= fy;
        }
        // Gentle pull to centre keeps disconnected nodes on screen.
        a.vx += (W / 2 - a.x) * 0.002;
        a.vy += (H / 2 - a.y) * 0.002;
      }
      // Spring along edges.
      for (const e of data.edges) {
        const a = seeded[index.get(e.source)!];
        const b = seeded[index.get(e.target)!];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const f = (d - rest) * k;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }
      for (const n of seeded) {
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x = Math.max(24, Math.min(W - 24, n.x + n.vx));
        n.y = Math.max(24, Math.min(H - 24, n.y + n.vy));
      }
      setNodes(seeded.map((n) => ({ ...n })));
      if (++ticks < 300) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [data]);

  const pos = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const isLit = (id: string) =>
    !hover || hover === id || neighbours.get(hover)?.has(id) === true;

  return (
    <div className="graph-overlay" onClick={onClose}>
      <div className="graph-panel" onClick={(e) => e.stopPropagation()}>
        <header className="graph-head">
          <strong>Graph view</strong>
          <span className="muted">
            {data.nodes.length} notes · {data.edges.length} links
          </span>
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </header>
        <svg className="graph-svg" viewBox={`0 0 ${W} ${H}`} role="img">
          {data.edges.map((e, i) => {
            const a = pos.get(e.source);
            const b = pos.get(e.target);
            if (!a || !b) return null;
            const lit = hover ? e.source === hover || e.target === hover : false;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`graph-edge ${lit ? 'lit' : ''}`}
              />
            );
          })}
          {nodes.map((n) => {
            const r = 5 + Math.min(14, n.degree * 1.5);
            const lit = isLit(n.id);
            return (
              <g
                key={n.id}
                className="graph-node"
                transform={`translate(${n.x},${n.y})`}
                opacity={lit ? 1 : 0.25}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onNavigate(n.id)}
              >
                <circle r={r} className={n.id === activeId ? 'active' : ''} />
                {(lit || n.degree >= 4) && (
                  <text x={r + 3} y={4}>
                    {n.title}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
