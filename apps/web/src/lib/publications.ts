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
      'When generative AI started taking off, I was frequently asked by BI practitioners: does this replace what we do? This paper takes readers through the end-to-end visualization lifecycle and outlines the opportunities and challenges for AI to impact not only what visualization creators do, but also what visualization consumers can do.',
      'This content has served as the backbone for training and upskilling the Visualization & Interaction Science practice at Accenture. And while we have seen tremendous progress in AI tool capabilities for working with data and data visualizations, I would argue that they still fall under the buckets outlined in this paper. It has become my most cited work.',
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
      'Most real-world data is both attribute-rich and relational. However, many visualization tools focus on either exploring records and attributes or exploring networks, but not both. Graphicle is a system built to blend the two, so a unit view (filtering and browsing individual records) and a network view (following connections, seeing structure) share the same canvas instead of living in separate tools. It also includes widgets focused around the importance of understanding context while exploring data.',
      'The Graphicle system was both fun to design and build. It required good software pattern discipline and cleverness to allow tens of thousands of nodes edges to be displayed on the canvas at the same time. I am currently rebuilding the system on a modern front-end stack, implementing a WebGL renderer, and designing and building an AI layer for natural language queries and insights. To be frank, data exploration has become less important in the age of AI and I want to sharpen my skills in Human-AI Interaction and systems.',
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
      "I always enjoy spending time in the details of interaction and data visualization, hoping to find something novel to experiment on. And in this case, my research partner and I looked at the wave of personal health data and applications enabled by mobile devices and felt there was a need for more straightforward, casual ways to filter timelines using touch gestures. Query-by-sketch (draw the shape you're looking for) was a promising fit, but prior work was limited in the functionality it provided and the challenges it addressed.",
      'InterSketch tackles those shortcomings by giving query-by-sketch a broader set of touch interactions for editing and refining a query in place. We built it out as a working tool and ran it through a real usage scenario to see what worked.',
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
      "Understanding a firm's relationship portfolio and the strategy underlying its evolution is difficult given the multi-dimensional, temporal, and geospatial nature of the data. However, such a problem space drew me in. The result was a novel interactive visualization system that allows both systemic (macro) and detailed (micro) insights across sequences and time.",
      'The end-to-end design and development process for this was fulfilling for my "both-sided" brain. We worked with senior executives to gather requirements, sketched out visual representations for the data and settled on a pixel-based version, and even got into Markov chains and how they could be represented. I led the design and was the sole developer.',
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
      'After ChatGPT disrupted the way we work with information, companies quickly moved to capitalize on the promise of LLMs. However, ensuring LLMs provide correct answers tuned to a specific data set or business context requires work. And at the time this project kicked off, how LLMs could generate charts and graphs was still an open area of research. FALM (Fortune Analytics Language Model) was built specifically for business and media questions, backed by a knowledge base drawn from real professional journalism instead of the open web, and was designed to turn data-related questions into a chart.',
      'I was the workstream lead for the visualization aspect of this product. Most of the work went into two activites. One: teaching the project team and the model what a "golden" answer should look like in response to a data-focused query. Two: designing the AI behavior and UI elements that properly sustain a user\'s trust when a chatbox invites a user to ask anything they would like. This tension between the ambiguity of natural language and specificity needed for data queries still exists.',
    ],
    externalUrl: 'https://arxiv.org/pdf/2406.06559',
    thumbnailPath: '/falm-thumb.svg',
  },
];

export function getPublication(id: string): Publication | undefined {
  return publications.find((p) => p.id === id);
}
