import {
  bump,
  clamp,
  type DrawnLine,
  drawnLine,
  easeOutBack,
  easeOutCubic,
  hashString,
} from '~/lib/aboutMath';
import type { CareerChapter } from '~/lib/career';
import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';

const SPINE_X = 190;
const ENTRY_SPAN = 0.8;
const REVEAL_WINDOW = 0.4;
const SKILL_LEAD = 0.35;

interface SkillMeta {
  firstIdx: number;
  using: number[];
  offX: number;
  startDX: number;
  startDY: number;
}

export function initAbout(root: HTMLElement, chapters: CareerChapter[]): void {
  const section = root.querySelector<HTMLElement>('[data-graph-section]');
  const overlaySvg = root.querySelector<SVGSVGElement>('[data-graph-svg]');
  const companyLayer = root.querySelector<HTMLElement>('[data-company-layer]');
  const ctaSection = root.querySelector<HTMLElement>('[data-cta-section]');
  const ctaSvg = root.querySelector<SVGSVGElement>('[data-cta-svg]');
  const ctaCompanyLayer = root.querySelector<HTMLElement>('[data-cta-company-layer]');
  const topRight = document.querySelector<HTMLElement>('[data-chrome-topright]');
  const chapterEls = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]'));
  if (!section || !overlaySvg || !companyLayer || !chapterEls.length || !topRight) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = chapters.length;

  const startOffsets = chapters.map((c) => {
    const h = hashString(c.id);
    return {
      startDX: (h % 2 === 0 ? 1 : -1) * (180 + (Math.abs(h >> 3) % 220)),
      startDY: ((h >> 5) % 2 === 0 ? 1 : -1) * (60 + (Math.abs(h >> 7) % 140)),
    };
  });

  const skillOrder: string[] = [];
  const skillMeta: Record<string, SkillMeta> = {};
  // A skill's vertical fan offset is computed per-owner, from that owner's
  // own skill list — not a single value carried from wherever the skill
  // first appeared. Otherwise several skills pulled into the same company
  // from different origins land on top of each other instead of fanning
  // around that company's node.
  const ownerOffY: Record<number, Record<string, number>> = {};
  chapters.forEach((c, i) => {
    const slots = c.skills.length;
    ownerOffY[i] = {};
    c.skills.forEach((s, slotIdx) => {
      const centered = slotIdx - (slots - 1) / 2;
      ownerOffY[i]![s] = centered * 48;
      if (!skillMeta[s]) {
        const h = hashString(s);
        skillMeta[s] = {
          firstIdx: i,
          using: [],
          offX: (h % 2 === 0 ? 1 : -1) * (120 + (Math.abs(h >> 3) % 80)),
          startDX: ((h >> 9) % 2 === 0 ? 1 : -1) * (120 + (Math.abs(h >> 11) % 180)),
          startDY: ((h >> 13) % 2 === 0 ? 1 : -1) * (60 + (Math.abs(h >> 15) % 120)),
        };
        skillOrder.push(s);
      }
      skillMeta[s]!.using.push(i);
    });
  });

  // --- Build fixed-count SVG/DOM elements up front; frames just update attrs.
  const ns = 'http://www.w3.org/2000/svg';
  const companyLinkEls: SVGLineElement[] = [];
  for (let i = 1; i < N; i++) {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('stroke', '#5B87A6');
    line.setAttribute('stroke-width', '1.5');
    overlaySvg.appendChild(line);
    companyLinkEls.push(line);
  }
  const skillLinkTotal = chapters.reduce((sum, c) => sum + c.skills.length, 0);
  const skillLinkEls: SVGLineElement[] = [];
  for (let i = 0; i < skillLinkTotal; i++) {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('stroke', '#8A8F92');
    line.setAttribute('stroke-width', '1');
    overlaySvg.appendChild(line);
    skillLinkEls.push(line);
  }
  const skillNodeEls: SVGCircleElement[] = [];
  const skillTextEls: SVGTextElement[] = [];
  skillOrder.forEach((name) => {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('r', '7');
    c.setAttribute('fill', '#C9CCC6');
    overlaySvg.appendChild(c);
    skillNodeEls.push(c);
    const t = document.createElementNS(ns, 'text');
    t.setAttribute('dy', '22');
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('font-family', "'JetBrains Mono',monospace");
    t.setAttribute('font-size', '12');
    t.setAttribute('fill', '#8A8F92');
    t.setAttribute('letter-spacing', '0.02em');
    t.textContent = name;
    overlaySvg.appendChild(t);
    skillTextEls.push(t);
  });
  const companyNodeEls = chapters.map(() => {
    const el = document.createElement('div');
    el.className = 'pv-company-node';
    companyLayer.appendChild(el);
    return el;
  });

  function compute() {
    const sectionRect = section!.getBoundingClientRect();
    const sectionTop = sectionRect.top;
    const sectionHeight = section!.offsetHeight;
    overlaySvg!.style.height = `${sectionHeight}px`;
    companyLayer!.style.height = `${sectionHeight}px`;

    const layout = chapterEls.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - sectionTop, height: r.height };
    });

    const thirdLine = window.innerHeight / 3;
    let t: number | null = null;
    for (let i = 0; i < N; i++) {
      const r = chapterEls[i]!.getBoundingClientRect();
      if (thirdLine >= r.top && thirdLine <= r.bottom) {
        t = i + (thirdLine - r.top) / r.height;
        break;
      }
    }
    if (t === null) {
      const r0 = chapterEls[0]!.getBoundingClientRect();
      const rl = chapterEls[N - 1]!.getBoundingClientRect();
      if (thirdLine < r0.top) t = (thirdLine - r0.top) / r0.height;
      else t = N - 1 + (thirdLine - rl.top) / rl.height;
    }
    t = clamp(t, -1.3, N - 1 + 1.3);

    const activeIndex = clamp(Math.round(t), 0, N - 1);
    const active = t > -0.5 ? chapters[activeIndex] : null;
    topRight!.textContent = active
      ? `${String(activeIndex + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')} — ${active.name}`
      : `00 / ${String(N).padStart(2, '0')}`;

    const companyPos = chapters.map((_c, i) => {
      const targetY = layout[i]!.top + layout[i]!.height / 2;
      const entryRaw = clamp((t! - (i - ENTRY_SPAN)) / ENTRY_SPAN, 0, 1);
      const decay = 1 - clamp(entryRaw, 0, 1);
      const off = startOffsets[i]!;
      return {
        x: SPINE_X + off.startDX * decay,
        y: targetY + off.startDY * decay,
        opacity: clamp(entryRaw / 0.25, 0, 1),
        targetY,
      };
    });

    chapters.forEach((_c, i) => {
      const p = companyPos[i]!;
      const d = t! - (i - SKILL_LEAD);
      const scale = 1 + 0.4 * bump(d, REVEAL_WINDOW);
      const isActive = i === activeIndex;
      const size = Math.round(56 * scale);
      const el = companyNodeEls[i]!;
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.opacity = String(p.opacity);
      el.style.borderWidth = isActive ? '3px' : '2px';
      el.style.borderColor = isActive ? '#5B87A6' : '#8A8F92';
    });

    for (let i = 1; i < N; i++) {
      const a = companyPos[i - 1]!;
      const b = companyPos[i]!;
      const growP = clamp((t! - (i - 0.5)) / 0.5, 0, 1);
      const line = drawnLine(a.x, a.y, b.x, b.y, growP);
      const el = companyLinkEls[i - 1]!;
      el.setAttribute('x1', String(line.x1));
      el.setAttribute('y1', String(line.y1));
      el.setAttribute('x2', String(line.x2));
      el.setAttribute('y2', String(line.y2));
      el.setAttribute('stroke-dasharray', String(line.len));
      el.setAttribute('stroke-dashoffset', String(line.dashoffset));
      el.style.opacity = '0.55';
    }

    const skillPosByName: Record<
      string,
      {
        x: number;
        y: number;
        curOwner: number;
        prevOwner: number | null;
        firstIdx: number;
        newProgress: number;
        grow: number;
      }
    > = {};
    skillOrder.forEach((name, si) => {
      const meta = skillMeta[name]!;
      const owners = meta.using;
      let activeIdx = -1;
      for (let k = 0; k < owners.length; k++) {
        if (t! >= owners[k]! - SKILL_LEAD) activeIdx = k;
        else break;
      }
      const circleEl = skillNodeEls[si]!;
      const textEl = skillTextEls[si]!;
      if (activeIdx === -1) {
        circleEl.style.opacity = '0';
        textEl.style.opacity = '0';
        return;
      }
      const curOwner = owners[activeIdx]!;
      const prevOwner = activeIdx > 0 ? owners[activeIdx - 1]! : null;
      const base = curOwner - SKILL_LEAD;
      let x: number;
      let y: number;
      let opacity: number;
      let newProgress = 1;
      let grow = 1;
      if (prevOwner === null) {
        newProgress = clamp((t! - base) / REVEAL_WINDOW, 0, 1);
        const factor = easeOutBack(newProgress);
        const decay = 1 - newProgress;
        x = SPINE_X + meta.offX * factor + meta.startDX * decay;
        y =
          companyPos[curOwner]!.targetY +
          ownerOffY[curOwner]![name]! * factor +
          meta.startDY * decay;
        opacity = newProgress;
      } else {
        const growSpan = 0.15;
        const pullSpan = 0.35;
        const localT = t! - base;
        grow = clamp(localT / growSpan, 0, 1);
        const pullP = clamp((localT - growSpan) / pullSpan, 0, 1);
        // No overshoot here: a back-ease bounce on a node hopping between
        // two anchors read as a stray "skip" mid-scroll.
        const eased = easeOutCubic(pullP);
        const yOld = companyPos[prevOwner]!.targetY + ownerOffY[prevOwner]![name]!;
        const yNew = companyPos[curOwner]!.targetY + ownerOffY[curOwner]![name]!;
        x = SPINE_X + meta.offX;
        y = yOld + (yNew - yOld) * eased;
        opacity = 1;
      }
      skillPosByName[name] = {
        x,
        y,
        curOwner,
        prevOwner,
        firstIdx: meta.firstIdx,
        newProgress,
        grow,
      };
      circleEl.setAttribute('cx', String(x));
      circleEl.setAttribute('cy', String(y));
      circleEl.style.opacity = String(opacity);
      textEl.setAttribute('x', String(x));
      textEl.setAttribute('y', String(y));
      textEl.style.opacity = String(opacity);
    });

    let linkCursor = 0;
    chapters.forEach((c, i) => {
      const cPos = companyPos[i]!;
      c.skills.forEach((s) => {
        const el = skillLinkEls[linkCursor++]!;
        const sp = skillPosByName[s];
        if (!sp || i > sp.curOwner) {
          el.style.opacity = '0';
          return;
        }
        let line: DrawnLine;
        let opacity: number;
        if (i === sp.curOwner) {
          // The active edge: either the skill's original spawn-in (its
          // first-ever owner), or the growing edge from wherever it just
          // got pulled to.
          if (i === sp.firstIdx) {
            line = drawnLine(sp.x, sp.y, cPos.x, cPos.y, 1);
            opacity = 0.5 * sp.newProgress;
          } else {
            line = drawnLine(cPos.x, cPos.y, sp.x, sp.y, sp.grow);
            opacity = 0.5 * sp.grow;
          }
        } else if (i === sp.prevOwner) {
          // The edge being handed off — fades out exactly as the new
          // owner's edge grows in, so only one edge is ever visible.
          line = drawnLine(cPos.x, cPos.y, sp.x, sp.y, 1);
          opacity = 0.5 * (1 - sp.grow);
        } else {
          // An older owner this skill has already moved on from.
          el.style.opacity = '0';
          return;
        }
        el.setAttribute('x1', String(line.x1));
        el.setAttribute('y1', String(line.y1));
        el.setAttribute('x2', String(line.x2));
        el.setAttribute('y2', String(line.y2));
        el.setAttribute('stroke-dasharray', String(line.len));
        el.setAttribute('stroke-dashoffset', String(line.dashoffset));
        el.style.opacity = String(opacity);
      });
    });

    if (ctaSection) {
      const ctaTop = ctaSection.getBoundingClientRect().top;
      const startAt = window.innerHeight * 0.65;
      const endAt = window.innerHeight * 0.15;
      const ctaFade = clamp((startAt - ctaTop) / (startAt - endAt), 0, 1);
      ctaSection.style.setProperty(
        '--pv-cta-fade',
        String(reduceMotion ? (ctaFade > 0.5 ? 1 : 0) : ctaFade),
      );
    }
  }

  let ticking = false;
  function onScrollOrResize() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      compute();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  compute();

  // --- Frozen duplicate graph in the CTA section: a real force layout,
  // ticked to convergence once and never touched again.
  if (ctaSvg && ctaCompanyLayer) {
    const w = 380;
    const h = 260;
    // Seed with a small scatter, not one exact coincident point — with this
    // many nodes, starting them all stacked at the center makes the first
    // few ticks' repulsion direction arbitrary, which biased the whole
    // layout into a near-straight diagonal chain instead of spreading.
    // Hash-derived, not Math.random(): this graph is "frozen" (ticked once
    // and never touched again), so a random seed meant reloading the page
    // re-ran the whole simulation from a new starting point and could
    // converge to a different, sometimes tangled, layout every time.
    const seed = (id: string, axis: 'x' | 'y'): number => {
      const h = hashString(`${id}:${axis}`);
      return ((Math.abs(h) % 4000) / 100 - 20) * 1; // deterministic ±20
    };
    const nodes: ForceNode[] = [
      ...chapters.map((c) => ({
        id: c.id,
        kind: 'project' as const,
        radius: 14,
        x: w / 2 + seed(c.id, 'x'),
        y: h / 2 + seed(c.id, 'y'),
        vx: 0,
        vy: 0,
      })),
      ...skillOrder.map((name) => ({
        id: name,
        kind: 'skill' as const,
        radius: 6,
        x: w / 2 + seed(name, 'x'),
        y: h / 2 + seed(name, 'y'),
        vx: 0,
        vy: 0,
      })),
    ];
    const links: ForceLink[] = [];
    for (let i = 1; i < N; i++)
      links.push({ source: chapters[i - 1]!.id, target: chapters[i]!.id });
    chapters.forEach((c) => {
      c.skills.forEach((s) => {
        links.push({ source: c.id, target: s });
      });
    });
    const sim = new ForceGraph(nodes, links, {
      width: w,
      height: h,
      chargeStrength: () => -170,
      linkDistance: (a, b) => (a.kind === 'skill' || b.kind === 'skill' ? 34 : 60),
      linkStrength: 0.45,
      alphaDecay: 0.02,
    });
    sim.warmUp(500);
    sim.clampToBounds(w, h);

    const byId = new Map(nodes.map((n) => [n.id, n]));
    links.forEach((link) => {
      const line = document.createElementNS(ns, 'line');
      const source = byId.get(link.source)!;
      const target = byId.get(link.target)!;
      const isSkill = source.kind === 'skill' || target.kind === 'skill';
      line.setAttribute('x1', String(source.x));
      line.setAttribute('y1', String(source.y));
      line.setAttribute('x2', String(target.x));
      line.setAttribute('y2', String(target.y));
      line.setAttribute('stroke', isSkill ? '#8A8F92' : '#5B87A6');
      line.setAttribute('stroke-width', isSkill ? '1' : '1.3');
      line.setAttribute('opacity', isSkill ? '0.4' : '0.55');
      ctaSvg.appendChild(line);
    });
    nodes.forEach((n) => {
      if (n.kind === 'skill') {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(n.x));
        c.setAttribute('cy', String(n.y));
        c.setAttribute('r', '4');
        c.setAttribute('fill', '#C9CCC6');
        ctaSvg.appendChild(c);
      } else {
        const el = document.createElement('div');
        el.className = 'pv-cta-company-node';
        el.style.left = `${n.x}px`;
        el.style.top = `${n.y}px`;
        ctaCompanyLayer.appendChild(el);
      }
    });
  }
}
