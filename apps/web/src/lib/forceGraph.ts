/**
 * A minimal force-directed layout — charge repulsion, link springs, weak
 * centering, and collision — hand-rolled instead of pulling in d3-force.
 * The gallery graph is tiny (a handful of projects and skill tags), so a
 * ~100-line integrator is plenty and keeps this the one deliberate island
 * of client JS on the site (see ADR 2) rather than a new dependency.
 */

export interface ForceNode {
  id: string;
  kind: 'project' | 'skill' | 'screens' | 'publication';
  radius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Set while a node is being dragged: pins it to this position every tick
   * (still fully participating in charge/collision, so everything else
   * keeps reacting to it) instead of letting the simulation move it. */
  fx?: number;
  fy?: number;
  /** Extra clamp margin beyond `radius`, in px, added on each axis when
   * `clampToBounds` computes how close to an edge this node may sit. For a
   * node whose rendered footprint reaches past its own circle — a skill
   * node's label, which can land on either side of the dot — this is the
   * measured label size, so the label itself (not just the dot) stays clear
   * of the edge. Defaults to 0, which reproduces the old radius-only clamp. */
  boundsMarginX?: number;
  boundsMarginY?: number;
}

export interface ForceLink {
  source: string;
  target: string;
}

export interface ForceGraphOptions {
  width: number;
  height: number;
  /** Where nodes converge, as a fraction of width/height (project graph is left-weighted). */
  centerX?: number;
  centerY?: number;
  chargeStrength?: (node: ForceNode) => number;
  linkDistance?: (source: ForceNode, target: ForceNode) => number;
  linkStrength?: number;
  alphaDecay?: number;
  velocityDecay?: number;
}

const DEFAULT_ALPHA_MIN = 0.001;

export class ForceGraph {
  nodes: ForceNode[];
  links: ForceLink[];
  alpha = 1;
  private centerX: number;
  private centerY: number;
  private centerXFrac: number;
  private centerYFrac: number;
  private chargeStrength: (node: ForceNode) => number;
  private linkDistance: (source: ForceNode, target: ForceNode) => number;
  private linkStrength: number;
  private alphaDecay: number;
  private velocityDecay: number;

  constructor(nodes: ForceNode[], links: ForceLink[], options: ForceGraphOptions) {
    this.nodes = nodes;
    this.links = links;
    this.centerXFrac = options.centerX ?? 0.5;
    this.centerYFrac = options.centerY ?? 0.5;
    this.centerX = options.width * this.centerXFrac;
    this.centerY = options.height * this.centerYFrac;
    this.chargeStrength =
      options.chargeStrength ??
      ((n) =>
        n.kind === 'project'
          ? -1300
          : n.kind === 'screens'
            ? -420
            : n.kind === 'publication'
              ? -380
              : -340);
    const isSatellite = (n: ForceNode) => n.kind === 'screens' || n.kind === 'publication';
    this.linkDistance =
      options.linkDistance ??
      ((a, b) =>
        (a.kind === 'project' && isSatellite(b)) || (isSatellite(a) && b.kind === 'project')
          ? 220
          : isSatellite(a) || isSatellite(b)
            ? 170
            : a.kind === 'project' || b.kind === 'project'
              ? 230
              : 150);
    this.linkStrength = options.linkStrength ?? 0.22;
    this.alphaDecay = options.alphaDecay ?? 0.03;
    this.velocityDecay = options.velocityDecay ?? 0.6;
  }

  private byId(id: string): ForceNode | undefined {
    return this.nodes.find((n) => n.id === id);
  }

  /** Advances the simulation by one step. Returns false once it has settled. */
  tick(): boolean {
    if (this.alpha < DEFAULT_ALPHA_MIN) return false;

    // Charge: pairwise repulsion, inverse-square, damped by alpha.
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      if (!a) continue;
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        if (!b) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 1) {
          // Coincident points need a nudge to avoid a divide-by-zero, but it
          // has to be deterministic — a random one here made a "frozen,
          // ticked once" simulation re-converge differently on every reload.
          const angle = ((i * 12.9898 + j * 78.233) % 1) * Math.PI * 2;
          dx = Math.cos(angle) * 0.1;
          dy = Math.sin(angle) * 0.1;
          distSq = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(distSq);
        const strength = ((this.chargeStrength(a) + this.chargeStrength(b)) / 2) * this.alpha;
        const force = strength / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    // Links: spring toward a rest distance.
    for (const link of this.links) {
      const source = this.byId(link.source);
      const target = this.byId(link.target);
      if (!source || !target) continue;
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const rest = this.linkDistance(source, target);
      const force = ((dist - rest) / dist) * this.linkStrength * this.alpha;
      const fx = dx * force;
      const fy = dy * force;
      source.vx += fx;
      source.vy += fy;
      target.vx -= fx;
      target.vy -= fy;
    }

    // Centering: gentle pull toward the layout center.
    for (const node of this.nodes) {
      node.vx += (this.centerX - node.x) * 0.01 * this.alpha;
      node.vy += (this.centerY - node.y) * 0.01 * this.alpha;
    }

    // Collision: separate overlapping circles.
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      if (!a) continue;
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        if (!b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.radius + b.radius;
        if (dist < minDist) {
          const overlap = ((minDist - dist) / dist) * 0.5;
          const ox = dx * overlap;
          const oy = dy * overlap;
          a.x -= ox;
          a.y -= oy;
          b.x += ox;
          b.y += oy;
        }
      }
    }

    // Integrate velocity, apply damping, keep within bounds loosely. A
    // dragged node snaps to its pinned position instead: it already pushed
    // everything else around above, but its own placement is the pointer's
    // to decide, not the integrator's.
    for (const node of this.nodes) {
      if (node.fx !== undefined && node.fy !== undefined) {
        node.x = node.fx;
        node.y = node.fy;
        node.vx = 0;
        node.vy = 0;
        continue;
      }
      node.vx *= this.velocityDecay;
      node.vy *= this.velocityDecay;
      node.x += node.vx;
      node.y += node.vy;
    }

    this.alpha += (0 - this.alpha) * this.alphaDecay;
    return this.alpha >= DEFAULT_ALPHA_MIN;
  }

  /** Recomputes the center point (kept at the same width/height fraction the
   * graph was constructed with) after a viewport resize, so the centering
   * force pulls toward where the layout should actually converge rather than
   * the stale point from the previous size. Doesn't touch node positions
   * itself — pair with bumping `alpha` so the sim actually moves toward it. */
  resize(width: number, height: number): void {
    this.centerX = width * this.centerXFrac;
    this.centerY = height * this.centerYFrac;
  }

  /** Runs up to `n` synchronous ticks (e.g. to pre-converge before first paint). */
  warmUp(n: number): void {
    for (let i = 0; i < n; i++) {
      if (!this.tick()) break;
    }
  }

  /**
   * Hard-clamps every node inside [0,width]x[0,height]. The spring/charge
   * balance is tuned by hand for a given node count; if that count grows
   * (more career entries, more skills) the layout can settle stretched
   * past its intended box instead of shrinking to fit. This is the backstop
   * that keeps it visually contained regardless.
   */
  clampToBounds(width: number, height: number): void {
    for (const node of this.nodes) {
      const marginX = node.radius + (node.boundsMarginX ?? 0);
      const marginY = node.radius + (node.boundsMarginY ?? 0);
      node.x = Math.min(width - marginX, Math.max(marginX, node.x));
      node.y = Math.min(height - marginY, Math.max(marginY, node.y));
    }
  }
}
