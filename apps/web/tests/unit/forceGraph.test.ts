import { describe, expect, it } from 'vitest';
import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';

function makeNode(id: string, kind: ForceNode['kind'], x: number, y: number): ForceNode {
  return { id, kind, radius: kind === 'project' ? 112 : 3, x, y, vx: 0, vy: 0 };
}

describe('ForceGraph', () => {
  it('settles to alpha below the stopping threshold within a bounded number of ticks', () => {
    const nodes: ForceNode[] = [
      makeNode('a', 'project', 100, 100),
      makeNode('b', 'project', 400, 100),
      makeNode('skill', 'skill', 250, 100),
    ];
    const links: ForceLink[] = [
      { source: 'a', target: 'skill' },
      { source: 'b', target: 'skill' },
    ];
    const sim = new ForceGraph(nodes, links, { width: 800, height: 600 });

    let ticks = 0;
    while (sim.tick() && ticks < 1000) ticks++;

    expect(ticks).toBeLessThan(1000);
    expect(sim.alpha).toBeLessThan(0.001 + Number.EPSILON);
  });

  it('pulls linked nodes toward their rest distance rather than leaving them static', () => {
    const nodes: ForceNode[] = [makeNode('a', 'project', 0, 0), makeNode('b', 'skill', 1000, 0)];
    const links: ForceLink[] = [{ source: 'a', target: 'b' }];
    const sim = new ForceGraph(nodes, links, { width: 800, height: 600 });
    sim.warmUp(300);

    const a = nodes[0]!;
    const b = nodes[1]!;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    // Started 1000px apart with a ~190px rest length — should have closed substantially.
    expect(dist).toBeLessThan(900);
  });

  it('separates colliding nodes rather than letting them overlap indefinitely', () => {
    const nodes: ForceNode[] = [
      makeNode('a', 'project', 400, 300),
      makeNode('b', 'project', 410, 300),
    ];
    const sim = new ForceGraph(nodes, [], { width: 800, height: 600 });
    sim.warmUp(50);

    const a = nodes[0]!;
    const b = nodes[1]!;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    expect(dist).toBeGreaterThan(10);
  });
});
