/**
 * "Selected screens" — a shorter alternative to a full case study: a handful
 * of framed screens with captions, no hero/At a Glance/fold. Content is
 * static (not Sanity-backed) because these sets don't all correspond to a
 * published project; see the Claude Design import this was built from.
 */

export type ScreensBlock =
  | { type: 'subhead'; text: string }
  | { type: 'text'; text: string }
  | { type: 'kicker'; text: string }
  | { type: 'screen'; title: string; caption: string; footnote?: string }
  | { type: 'note'; label: string; text: string };

export interface ScreensProject {
  id: string;
  num: string;
  total: string;
  name: string;
  meta: string;
  /** Taxonomy tags — drive the gallery graph's screens↔skill edges. Left
   * empty for a screens set that anchors to a published project (see
   * `anchorId` in gallery-types.ts): the project's own `skills` already
   * supplies those edges, so repeating them here would just duplicate
   * lines in the graph. */
  skills: string[];
  intro: string[];
  blocks: ScreensBlock[];
}

export const selectScreensProjects: ScreensProject[] = [
  {
    id: 'agentic-financial-planning',
    num: '01',
    total: '04',
    name: 'Agentic Financial Planning Platform',
    meta: 'Global Consumer Goods Brand · Lead Designer · 2025–2026',
    skills: [],
    intro: [
      "A sales forecasting and planning platform for a global consumer goods brand. Planners use it to track performance against forecast and plan, work out why the two have diverged, and model what to do about it. Agents run underneath, generating the signals, diagnosing causes, and proposing actions, which added a question on top of the usual ones about what data to show and when: how much of the model's reasoning does a planner need to see before acting on it?",
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Home page',
        caption:
          'Planners came in every morning asking whether anything had moved enough to care about. The scorecard keeps the numbers they were already checking. The signals list below it is generated and ranked by AI, which I directed to order by money at stake rather than by reporting hierarchy, and each row names the retailer, the brand, and the indicators missed or exceeded.',
      },
      { type: 'kicker', text: '— What should be done?' },
      {
        type: 'screen',
        title: 'Alert detail',
        caption:
          'Agentic AI makes a pattern in financial planning visible and actionable: alert, root cause, recommendation, simulation, decision. The dialog follows that sequence as tabs. A summary of the alert and why it fired, a diagnosis of the root causes, and recommended actions that can be simulated and promoted to a scenario for fuller modeling.',
      },
      { type: 'kicker', text: '— Will the solution be effective?' },
      {
        type: 'screen',
        title: 'Scenario list',
        caption:
          'Once more than one person is modeling, there is a risk of somebody circulating an experiment as a decision. Every scenario carries an owner, a source, and a status. A draft looks like a draft.',
      },
      {
        type: 'screen',
        title: 'Driver inputs',
        caption:
          'Many planners would rather start in Excel, so the product lets them. Changes to the sales model can be submitted several ways, including through file upload, with the upload history visible.',
      },
      {
        type: 'screen',
        title: 'Results',
        caption:
          'A scenario is only useful if someone can say why it moved. The chart compares it against the statistical forecast and the plan, and the waterfalls underneath break the difference into drivers (financial users love waterfall charts). Manual adjustments live on their own tab, so the modeled number and the overriding number stay separate.',
      },
      {
        type: 'note',
        label: 'BUILD NOTE',
        text: 'Components were based on shadcn/ui so engineering could work straight from the file and AI tooling could contribute on both sides of the handoff. The library was chosen for what it would cost to build, not only for how it looked.',
      },
      { type: 'subhead', text: 'The same platform, configured per engagement' },
      {
        type: 'text',
        text: 'The pages above are a client-specific build. This one is the foundational design, with stronger emphasis on working with agentic AI directly. It covers different personas: a general manager, a supply planner, and an agentic AI operator.',
      },
      {
        type: 'screen',
        title: 'Clockwise from top left',
        caption:
          'General manager: performance alongside decisions waiting on sign-off and team activity, then the scenario workspace, where teams collaborate with the AI in a recorded workflow conversation. Supply planner: forecast accuracy tracked next to demand. Agentic AI operator: the workbench for monitoring agent performance and resolving issues.',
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
    total: '04',
    name: 'Dialog for Data',
    meta: 'Accenture · Solo Designer · 2024 · Concept and Workshop Demo',
    skills: [
      'Conversational AI',
      'Prototyping',
      'Human-AI Trust',
      'Systems Thinking',
      'End-to-End Design',
    ],
    intro: [
      'A proof of concept about where human and AI interaction was heading. It demonstrates how responses in a workflow conversation can be treated as distinct objects and used alongside AI to build an action plan that can be shared and questioned later.',
      'It follows a fictional VP of supply chain from an alert to a shared action plan.',
      'The general-purpose LLM tools were experimenting with artifact interfaces in 2024 as well. This asked the same question of enterprise operational data, where the artifact has to carry its sourcing and survive being forwarded to someone who was not in the conversation.',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Alert and workspace',
        caption:
          'The work starts before anything is opened. An AI agent watching supply signals, including external ones, raises a notification. Opening it drops the user into a workspace where the situation has already been assembled. The conversation stays on the left and the working area holding generated artifacts stays on the right. Summaries, actions, data, maps, and documents appear in the conversation as interactive chips and cards.',
      },
      { type: 'kicker', text: '— From answer to artifact' },
      {
        type: 'text',
        text: 'What comes out is an action plan rather than a message: executive summary, proposed orders, the financial analysis underneath them, and a link back to the workflow that produced it.',
      },
      {
        type: 'screen',
        title: 'Gathering evidence',
        caption:
          'The agent pulls from internal and external sources, including notes left by colleagues. Supporting material arrives as its own citable document with its sources named, rather than as a paragraph in a chat. The exchange runs both ways. The agent offers to widen the search, and the human pushes back with questions about whether the supplier should be kept at all.',
      },
      {
        type: 'screen',
        title: 'Creating and sharing an action plan',
        caption:
          'Everything gathered along the way stays available in the left panel, and the author drags in what they want and rearranges sections to fit the case they are making — human judgment and experience are always given priority. The finished document goes to named colleagues with the workflow attached, so they can query the analysis instead of accepting it.',
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: 'A persistent artifact surface is expensive. It needs an editing model, versioning, and permissions, and it pulls the product toward being a document tool. When work is transactional, it may not be worth it, as discussed in the Agentic OS case study.',
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: 'This pattern is sometimes labeled Chat+. The infrastructure is arriving in protocols like AG-UI, which connects agentic frontends to agentic backends. However, none of them cover editing, versioning, and permissions on an artifact the user owns.',
      },
    ],
  },
  {
    id: 'talent-navigator',
    num: '03',
    total: '04',
    name: 'Talent Navigator',
    meta: 'Accenture · Lead Designer · 2025 – present',
    skills: [
      'Data Visualization',
      'Information Architecture',
      'Coordinated Views',
      'Design Systems',
      'Component Architecture',
    ],
    intro: [
      'Talent Navigator estimates how AI changes the shape of a workforce: which tasks move, which skills to keep, build, or retire, and what capacity that frees. The screens here tell a data-driven story intended to precede tools to act on the analysis. Every element of that story is a model judgment that needs to be defensible.',
      'There is no AI assistant in the product today, and one would be welcome. However, the constraint we set was to answer as much as possible through good data visualization principles, so conversation would not become the workaround for things the screen should already show and facilitate.',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Enterprise Overview',
        caption:
          'The entry point. Current and future headcount are shown at the org level before anything else, broken into role categories each carrying their own capacity-unlocked figure — Customer Service, IT Operations, Finance & Accounting, and so on. A reader gets the shape of the whole transformation before opening a single role, following the visual information-seeking mantra "Overview first, zoom and filter, then details on demand."',
        footnote:
          'Ben Shneiderman, "The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations," in Proceedings of the IEEE Symposium on Visual Languages (Washington, DC: IEEE Computer Society Press, 1996), 336–343.',
      },
      {
        type: 'screen',
        title: 'Impact analysis',
        caption:
          'Roles are sized and placed by capacity unlocked against headcount to direct users to where the change is biggest instead of the top of an alphabetical list. A simple AI narrative summarizes what the charts show, with brushing and linking active between the summary, category ranking, and bubble chart to keep users oriented across the representations.',
      },
      {
        type: 'screen',
        title: 'Legacy to target',
        caption:
          'Roles do not map one to one. Ten budget analysts become six budget analysts, one budgetary control architect, and unlocked capacity, and the flow shows where each part went. A headline percentage would have hidden the fact that the transformation splits rather than shrinks.',
      },
      {
        type: 'screen',
        title: 'Skills transition',
        caption:
          'Budget planning becomes strategic planning, variance analysis becomes scenario modeling, forecasting becomes predictive analytics. Placed against the role flow above it, this is the same change viewed from the perspective of the person living through it rather than the org chart.',
      },
      {
        type: 'screen',
        title: 'Task table',
        caption:
          'Each task carries its current skills, the work mode predicted for it, and the reason for that prediction. Nobody has to know to ask for the reasoning.',
      },
      {
        type: 'note',
        label: 'BUILD NOTE',
        text: 'This design uses variables and tokens to support both light and dark modes in Figma and development.',
      },
    ],
  },
  {
    id: 'wealth-advisor',
    num: '04',
    total: '04',
    name: 'Wealth Advisor Platform',
    meta: 'Financial Services · Solo Designer · 2022',
    skills: [
      'Data Visualization',
      'Information Architecture',
      'Workflow Design',
      'Systems Thinking',
      'End-to-End Design',
    ],
    intro: [
      'A book-of-business platform for relationship managers at a bank. It shows what they hold, what is worth pursuing, and how they are tracking against their office and their targets.',
      'The design problem was density. A relationship manager needs their whole book, their open pipeline, and their standing among peers legible at a glance, which is why almost no figure on these screens appears without something to read it against.',
    ],
    blocks: [
      {
        type: 'screen',
        title: 'Overview',
        caption:
          'The three figures put what the advisor holds beside what the models say is available, so the gap is the first thing on the page. Top Actions mix revenue with relationship management and end with a call to action, which turns the suggestion into a task without leaving the page.',
      },
      {
        type: 'screen',
        title: 'Opportunities',
        caption:
          'Probability to sell sits between opportunity size and estimated revenue, formatted like every other figure and sortable like every other column. Nothing marks it as a prediction. Above the table, Smart Goals explains its own recommendation, tying a suggested product back to the two metrics it would move.',
      },
      {
        type: 'screen',
        title: 'Performance',
        caption:
          'Almost no number here stands alone. It is $1.02M and top 20% in the office and top 40% among all RMs, and the product mix is stacked against target, office, region, and national. Relative position is the through line of the whole platform, because it is the comparison advisors actually act on.',
      },
      {
        type: 'note',
        label: 'DESIGN NOTE',
        text: 'Built today, this product would ship with an AI assistant. It would help answer questions these screens do not anticipate.',
      },
    ],
  },
];

export function getSelectScreensProject(id: string): ScreensProject | undefined {
  return selectScreensProjects.find((p) => p.id === id);
}
