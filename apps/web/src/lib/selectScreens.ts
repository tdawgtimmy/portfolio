/**
 * "Selected screens" — a shorter alternative to a full case study: a handful
 * of framed screens with captions, no hero/At a Glance/fold. Content is
 * static (not Sanity-backed) because these sets don't all correspond to a
 * published project; see the Claude Design import this was built from.
 * Screenshots still go through Sanity, same as every other image on the
 * site — uploaded directly as assets (not attached to a document, since
 * there's no document here) and referenced by asset ID, so nothing but
 * text lives in git. See `urlForAssetId` in `~/lib/sanity/image`.
 */
export interface ScreenImage {
  assetId: string;
  alt: string;
  /** Sanity doesn't expose asset dimensions without a document round-trip; recorded once at import time instead. */
  aspectRatio: number;
}

const afpHome: ScreenImage = {
  assetId: 'image-f2076625b7819419954c37c8da7345bf134213af-2400x2540-png',
  alt: 'Home page scorecard and AI-ranked signals list',
  aspectRatio: 2400 / 2540,
};
const afpModal: ScreenImage = {
  assetId: 'image-32a2eb358cc2502c29fb453e426cec79100f6a32-1728x1130-png',
  alt: 'Alert detail dialog with summary, diagnosis, and simulation tabs',
  aspectRatio: 1728 / 1130,
};
const afpScenarios: ScreenImage = {
  assetId: 'image-c6864ba9788e9e9d5180db2cca233f6c57ea1e34-2400x944-png',
  alt: 'Scenario list with owner, source, and status columns',
  aspectRatio: 2400 / 944,
};
const afpDrivers: ScreenImage = {
  assetId: 'image-0b28d846422e02d4924d09603e7fba47cb881d85-2400x1573-png',
  alt: 'Driver inputs with file upload history',
  aspectRatio: 2400 / 1573,
};
const afpResults: ScreenImage = {
  assetId: 'image-236603970fd496d8041919aa1fea8294c86e8055-2400x1622-png',
  alt: 'Results chart with waterfall breakdown of drivers',
  aspectRatio: 2400 / 1622,
};
const icpHome: ScreenImage = {
  assetId: 'image-f8879a11dee02968cd1d2b6409c7159f2747ddc6-2445x1413-png',
  alt: 'General manager dashboard with performance, decisions, and team activity',
  aspectRatio: 2445 / 1413,
};
const icpScenario: ScreenImage = {
  assetId: 'image-5c6becaed4061b953e389322db22f77255be5426-2400x1350-png',
  alt: 'Scenario workspace with a recorded workflow conversation',
  aspectRatio: 2400 / 1350,
};
const icpForecast: ScreenImage = {
  assetId: 'image-d7e790b4362d8b9343ce37133d459ebcc1879cfd-2400x1350-png',
  alt: 'Supply planner forecast accuracy tracked against demand',
  aspectRatio: 2400 / 1350,
};
const icpAgents: ScreenImage = {
  assetId: 'image-eb81d2a267c9e2a61ad4fddda9c14568f81ebe0d-2400x1350-png',
  alt: 'Agentic AI operator workbench for monitoring agent activity',
  aspectRatio: 2400 / 1350,
};

const dwdAlert: ScreenImage = {
  assetId: 'image-665aeb69104d766569c096e0ca11626203e04026-741x783-png',
  alt: 'Notification of a predicted supply shortage',
  aspectRatio: 741 / 783,
};
const dwdMap1: ScreenImage = {
  assetId: 'image-07373be2481ff40439ff4ae047460afbc003a928-2160x1350-png',
  alt: 'Workspace with AI summary and a map of the predicted hurricane path',
  aspectRatio: 2160 / 1350,
};
const dwdTomford: ScreenImage = {
  assetId: 'image-4c3ba81fe8c11c9f4293a32f5e818a4004ef23ae-907x884-png',
  alt: 'Rationale panel with a colleague comment surfaced by the agent',
  aspectRatio: 907 / 884,
};
const dwdFactsheet: ScreenImage = {
  assetId: 'image-052c4691614015a56d7d6faea46a4235cebdbb26-1231x840-png',
  alt: 'Cited fact sheet document with a supporting photo',
  aspectRatio: 1231 / 840,
};
const dwdInline: ScreenImage = {
  assetId: 'image-abe7e55acd83fb10ae9617794f1591530a9cab5d-2160x1350-png',
  alt: 'Action plan editor with an artifact library panel',
  aspectRatio: 2160 / 1350,
};
const dwdShare: ScreenImage = {
  assetId: 'image-a6e5113a7721c10bf600eafe12940eb2003e1012-594x783-png',
  alt: 'Share document dialog with named collaborators',
  aspectRatio: 594 / 783,
};

const wOverview: ScreenImage = {
  assetId: 'image-1009e98c17f446464d5f2decc9399ab32a35a26d-2160x1514-png',
  alt: 'Overview of book of business against available opportunity',
  aspectRatio: 2160 / 1514,
};
const wOpps: ScreenImage = {
  assetId: 'image-96cc5566b89dcabd8a034d2450aaed4aaa8f7876-2160x1514-png',
  alt: 'Opportunities table ranked by probability to sell',
  aspectRatio: 2160 / 1514,
};
const wPerf: ScreenImage = {
  assetId: 'image-9b5e6012592653936bbfc6aa7c3d33237844798d-2160x1514-png',
  alt: 'Performance leaderboard against office and national rankings',
  aspectRatio: 2160 / 1514,
};

export type ScreensBlock =
  | { type: 'subhead'; text: string }
  | { type: 'text'; text: string }
  | { type: 'kicker'; text: string }
  | { type: 'screen'; title: string; caption: string; footnote?: string; images: ScreenImage[] }
  | { type: 'note'; label: string; text: string };

export interface ScreensProject {
  id: string;
  num: string;
  total: string;
  name: string;
  meta: string;
  /** One or two sentences for the work index: the list row and the graph tooltip. */
  summary: string;
  /** Taxonomy tags — drive the gallery graph's screens↔skill edges. Left
   * empty for a screens set that anchors to a published project (see
   * `anchorId` in gallery-types.ts): the project's own `skills` already
   * supplies those edges, so repeating them here would just duplicate
   * lines in the graph. */
  skills: string[];
  /** Set when a full case study exists for this set, so the standalone page
   * can link back to it directly — it isn't reachable via a graph edge. */
  caseStudyHref?: string;
  intro: string[];
  blocks: ScreensBlock[];
}

export const selectScreensProjects: ScreensProject[] = [
  {
    id: 'agentic-financial-planning',
    num: '01',
    total: '03',
    name: 'Agentic Financial Planning Platform',
    meta: 'Global Consumer Goods Brand · Design Lead · 2025-2026',
    summary:
      'An AI-assisted planning workspace for diagnosing forecast changes, understanding their likely causes, and evaluating recommended actions.',
    skills: [],
    caseStudyHref: '/work/agentic-financial-planning/',
    intro: [
      'A sales forecasting and planning platform for a global consumer goods brand. It was designed and built around a very common business analytics pattern: determine what is going wrong, why, what should be done, and then validating the expected impact by modeling changes. Today, this process can be supercharged by AI agents. However, integrating them within existing business workflows is not straightforward. As lead designer, I needed solutions to questions such as: How can AI be proactive and augment the planning and forecasting process? When is conversational AI helpful? What is the right interface for AI output that needs to be verifiable?',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Home page',
        caption:
          'Planners came in every morning asking whether anything had moved enough to care about. The scorecard keeps the numbers they were already checking. The signals list below it is generated and ranked by AI, which I directed to order by money at stake rather than by reporting hierarchy, and each row names the retailer, the brand, and the indicators missed or exceeded.',
        images: [afpHome],
      },
      { type: 'kicker', text: '— What should be done?' },
      {
        type: 'screen',
        title: 'Alert detail',
        caption:
          'Agentic AI can assist in making the alert → root cause → recommendation → simulation → decision loop visible and actionable. The latest signal dialog follows that sequence as tabs: a summary of the alert and why it fired, a diagnosis of the root causes, and recommended actions that can be simulated and promoted to a scenario for fuller modeling.',
        images: [afpModal],
      },
      { type: 'kicker', text: '— Will the solution be effective?' },
      {
        type: 'screen',
        title: 'Scenario list',
        caption:
          'Once more than one person is modeling, there is a risk of somebody circulating an experiment as a decision. Every scenario is based on another scenario (either human or system generated), has an owner, and has a status.',
        images: [afpScenarios],
      },
      {
        type: 'screen',
        title: 'Driver inputs',
        caption:
          'Many planners would rather start in Excel, so the product lets them. Changes to the sales model can be submitted several ways, including through file upload, with the upload history visible.',
        images: [afpDrivers],
      },
      {
        type: 'screen',
        title: 'Results',
        caption:
          'Users must be able to determine the reason for differences when modeling different scenarios. The chart compares it against the statistical forecast and the plan, and the waterfalls underneath break the difference into drivers (financial users love their waterfall charts). Manual adjustments are in their own tab, separating the modeled number and the overriding number for a cleaner user experience.',
        images: [afpResults],
      },
      {
        type: 'note',
        label: 'BUILD NOTE',
        text: 'Components were based on shadcn/ui so AI tooling could contribute on both sides of the design and development handoff. I put on my design engineering hat and built the front-end in our production stack against stubbed data so engineering could implement against something already working.',
      },
      { type: 'subhead', text: 'The same platform, configured per engagement' },
      {
        type: 'text',
        text: 'The pages above are a client-specific build. This one is the foundational design, with stronger emphasis on working with agentic AI directly through conversation. It covers different personas: a general manager, a supply planner, and an agentic AI operator.',
      },
      {
        type: 'screen',
        title: 'Clockwise from top left',
        caption:
          'General manager: performance alongside decisions waiting on sign-off and team activity, then the scenario workspace, where teams collaborate with the AI in a recorded workflow conversation. Supply planner: forecast accuracy tracked next to demand. Agentic AI operator: the workbench for monitoring agent performance and resolving issues.',
        images: [icpHome, icpScenario, icpForecast, icpAgents],
      },
      {
        type: 'note',
        label: 'BUILD NOTE',
        text: 'This was built with modern Figma patterns, including nested components and slots, but is deliberately shallower than the tool allows. Past a certain depth, state management in the prototype started to break.',
      },
    ],
  },
  {
    id: 'dialog-for-data',
    num: '02',
    total: '03',
    name: 'Dialog for Data',
    meta: 'Accenture · Solo Designer · 2024 · Concept and Workshop Demo',
    summary:
      'A proof of concept for enterprise data conversations. Users turn AI responses into artifacts they can verify, then assemble those artifacts into a shareable action plan.',
    skills: [
      'Conversational BI',
      'Prototyping',
      'Human-AI Trust',
      'Systems Thinking',
      'End-to-End Design',
    ],
    intro: [
      'A proof of concept I built about where human and AI interaction was heading. It demonstrates how responses in a workflow conversation can be treated as distinct objects and used alongside AI to build an action plan that can be shared and questioned later.',
      'It follows a fictional VP of supply chain from an alert to a shared action plan.',
      'The general-purpose LLM tools were experimenting with artifact interfaces in 2024 as well. This asked the same question of enterprise operational data, where the artifact has to carry its sourcing and survive being forwarded to someone who was not in the conversation.',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Alert and workspace',
        caption:
          'In the world of AI, work can be continuous and its proactivity allows humans to focus on high-value tasks. An AI agent watching supply signals, including external ones, raises a notification. Opening it drops the user into a workspace where the situation has already been assembled. The conversation stays on the left and the working area holding generated, interactive artifacts stays on the right. Summaries, actions, data, maps, and documents appear in the conversation as interactive chips and cards.',
        images: [dwdAlert, dwdMap1],
      },
      { type: 'kicker', text: '— From answer to artifact' },
      {
        type: 'text',
        text: 'What comes out of dialoging with data is an action plan: executive summary, proposed orders, the financial analysis underneath them, and a link back to the workflow that produced it. This enriches the user experience and ensures recommendations and decisions can be tested and validated against evidence and reasoning.',
      },
      {
        type: 'screen',
        title: 'Gathering evidence',
        caption:
          'The agent pulls from internal and external sources, including notes left by colleagues. Supporting material arrives as its own citable document with its sources named rather than as a paragraph in a chat. The exchange runs both ways. The agent offers to widen the search, and the human pushes back with questions about whether the supplier should be kept at all.',
        images: [dwdTomford, dwdFactsheet],
      },
      {
        type: 'screen',
        title: 'Creating and sharing an action plan',
        caption:
          'Everything gathered along the way stays available in the left panel. The author drags in what they want and rearranges sections to fit the case they are making, giving human judgment and experience the priority. The finished document goes to named colleagues with the workflow attached so they can query the analysis. It is not a static document.',
        images: [dwdInline, dwdShare],
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: 'A persistent artifact surface is expensive. It needs an editing model, versioning, and permissions, and it pulls the product toward being a document tool. When work is transactional, it may not be worth it, as discussed in the Agentic OS case study.',
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: 'This pattern is sometimes labeled Chat+. The technical infrastructure to support it is arriving in protocols like AG-UI and A2UI, which shrink the gaps between UI renderers, agentic frontends, and agentic backends. However, they do not address user experience needs.',
      },
    ],
  },
  {
    id: 'wealth-advisor',
    num: '03',
    total: '03',
    name: 'Wealth Advisor Platform',
    meta: 'Financial Services · Solo Designer · 2022',
    summary:
      'A book-of-business platform for bank relationship managers, highlighting priority actions and opportunities alongside performance measures and benchmarks.',
    skills: ['Data Visualization', 'Workflow Design', 'Systems Thinking', 'End-to-End Design'],
    intro: [
      'A book-of-business platform for relationship managers at a bank. It shows what they manage, top actions, top opportunities, and performance against their office and their targets.',
      'Information density was the main design problem. A relationship manager needs their whole book, their open pipeline, and their relative performance relative legible at a glance. I made sure that almost every figure on these screens appears with something to read it against.',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Overview',
        caption:
          'The gap between holdings and potential upsell/cross-sell is the first thing on the page. Top Actions mix revenue with relationship management and end with a call to action. This turns the suggestion into a task.',
        images: [wOverview],
      },
      {
        type: 'screen',
        title: 'Opportunities',
        caption:
          'Probability to sell sits between opportunity size and estimated revenue, allowing users to prioritize based on that metric. Above the table, Smart Goals explains its own recommendation, tying a suggested product back to the two metrics it would move.',
        images: [wOpps],
      },
      {
        type: 'screen',
        title: 'Performance',
        caption:
          'Almost no number here stands alone. It is $1.02M and top 20% in the office and top 40% among all RMs, and the product mix is stacked against target, office, region, and national. Relative positioning is the comparison advisors act on.',
        images: [wPerf],
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: "Built today, this would ship with an AI assistant. Every number here is already positioned against a benchmark, so the assistant's job would be explaining why a number sits where it does and what moves it.",
      },
    ],
  },
];

export function getSelectScreensProject(id: string): ScreensProject | undefined {
  return selectScreensProjects.find((p) => p.id === id);
}
