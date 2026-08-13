/**
 * Published papers, shown the same way as a "selected screens" set: static
 * data, not Sanity-backed (see `selectScreens.ts` for the same reasoning —
 * a short, rarely-changing list doesn't need a CMS document type). A
 * publication either has a PDF sitting in `public/` (embedded preview +
 * download link) or points out to wherever it actually lives via
 * `externalUrl` — some publications aren't self-hostable. `liveUrl` is a
 * separate, optional link to a live demo/build of the work described.
 */
export interface Publication {
  id: string;
  num: string;
  total: string;
  name: string;
  meta: string;
  /** Taxonomy tags — drive the gallery graph's publication↔skill edges. */
  skills: string[];
  /** Rewritten in plain language from the paper's own abstract. */
  description: string[];
  /** Path under `public/`, e.g. `/Some_Paper.pdf`. */
  pdfPath?: string;
  /** Where to read it when there's no local PDF to embed. */
  externalUrl?: string;
  /** Static cover image shown in place of the PDF embed for an `externalUrl`
   * publication — path under `public/`. */
  thumbnailPath?: string;
  /** Optional link to a live build/demo of the work described. */
  liveUrl?: string;
  /** A `GalleryProject.id` this publication's research became a real product for — draws a
   * connecting line in the gallery graph, same mechanism as `ScreensProject.anchorId`. */
  anchorId?: string;
}

export const publications: Publication[] = [
  {
    id: 'generative-ai-for-visualization',
    num: '01',
    total: '05',
    name: 'Generative AI for Visualization',
    meta: 'IEEE Computer Graphics and Applications · Basole & Major · 2024',
    skills: ['Data Visualization', 'Conversational BI', 'Human-AI Trust'],
    description: [
      "When generative AI started taking off, the obvious question for anyone in visualization was: does this replace what we do? This piece is an attempt to answer that in a disciplined way. Instead of a yes-or-no take, we walked through the actual stages of building a visualization — framing the problem, wrangling data, choosing a representation, building it, and putting it in front of people — and looked at where generative AI pulls real weight, where it's promising but still shaky, and where it just doesn't fit the job.",
      "The short version: it's a strong co-creator for some stages and a poor substitute for others.",
    ],
    pdfPath: '/Generative_AI_for_Visualization_Opportunities_and_Challenges.pdf',
  },
  {
    id: 'graphicle-paper',
    num: '02',
    total: '05',
    name: 'Graphicle',
    meta: 'IEEE Transactions on Visualization and Computer Graphics · Major & Basole · 2018',
    // Left empty since this anchors to the "Graphicle, Rebuilt" project (see
    // `anchorId`) — that project's own skills already supply the graph edges.
    skills: [],
    anchorId: 'graphicle',
    description: [
      'Most real-world data is both attribute-rich and relational at once — you need to know what something is and how it connects to make sense of it. Most visualization tools make you pick one lens: explore the records, or explore the network, not both. Graphicle is a system built to blend the two, so a unit view (filtering and browsing individual records) and a network view (following connections, seeing structure) share the same canvas instead of living in separate tools.',
      'We built and tested it on a real dataset of physician referral networks, and it holds up as a way to move fluidly between "what is this" and "what is it connected to" without losing your place.',
    ],
    pdfPath:
      '/Graphicle_Exploring_Units_Networks_and_Contextin_a_Blended_Visualization_Approach.pdf',
    liveUrl: 'https://graphicle.tmajor.design',
  },
  {
    id: 'intersketch',
    num: '03',
    total: '05',
    name: 'InterSketch',
    meta: 'Georgia Institute of Technology · Edwards, Britton & Major · unpublished manuscript, 2018',
    skills: ['Prototyping', 'Data Visualization'],
    description: [
      "Line charts are easy to read but awkward to query — you're usually stuck either setting explicit constraints or pointing at an example, neither of which matches how casually people actually poke around time-series data. Query-by-sketch (draw the shape you're looking for) is a better fit, but on its own it doesn't handle the fact that people draw curves imprecisely: they exaggerate big moves, flatten small ones, and add noise without meaning to.",
      'InterSketch tackles that by giving sketching a real toolkit of touch interactions for editing and refining a query in place, instead of treating the first stroke as final. We built it out as a working tool and ran it through a real usage scenario to see what held up.',
    ],
    pdfPath: '/InterSketch_Short_Paper.pdf',
    liveUrl: 'https://intersketch.tmajor.design',
  },
  {
    id: 'alliance-portfolios',
    num: '04',
    total: '05',
    name: 'Understanding Alliance Portfolios Using Visual Analytics',
    meta: 'ACM Transactions on Management Information Systems · Basole, Major & Srinivasan · 2017',
    skills: ['Data Visualization'],
    description: [
      "Companies don't grow alone — they partner, and a firm's web of alliances says a lot about where it's headed. The problem is that alliance data is messy: spread across time, geography, and however many dimensions of who's working with whom on what. We worked directly with senior executives to figure out what they actually needed to see, then built an interactive visualization system that moves between the big picture patterns across a firm's whole alliance portfolio and the specific deal: who, when, where.",
      'It supports both a sequential and a timeline view, layered filters that narrow as you go, and the ability to stack multiple portfolios side by side to compare them directly.',
    ],
    externalUrl: 'https://dl.acm.org/doi/pdf/10.1145/3086308',
    thumbnailPath: '/alliance-portfolios-thumb.svg',
    liveUrl: 'https://epheno.tmajor.design',
  },
  {
    id: 'falm',
    num: '05',
    total: '05',
    name: 'Harnessing Business and Media Insights with Large Language Models',
    meta: 'arXiv preprint, 26 authors incl. Basole & Major · 2024',
    // Left empty since this anchors to the Fortune Analytics project (see
    // `anchorId`) — that project's own skills already supply the graph edges.
    skills: [],
    anchorId: 'fortune-analytics',
    description: [
      "Ask a generic chatbot how a sector is trending this quarter and you'll get something plausible-sounding and probably wrong. FALM (Fortune Analytics Language Model) is built specifically for business and media questions, backed by a knowledge base drawn from real professional journalism instead of the open web. Ask it something and it pulls together market trends, company performance, and expert commentary — and can turn a plain-language question straight into a chart.",
      "Most of the work went into trust: reasoning that's aware of when something happened rather than just what, tracking how a topic shifts over time instead of answering as a single snapshot, and requiring every claim to trace back to a real source. This was one of the larger cross-team papers I contributed to — around 25 co-authors across research, design, and Fortune Media.",
    ],
    externalUrl: 'https://arxiv.org/pdf/2406.06559',
    thumbnailPath: '/falm-thumb.svg',
  },
];

export function getPublication(id: string): Publication | undefined {
  return publications.find((p) => p.id === id);
}
