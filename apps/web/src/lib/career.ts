/**
 * Career chapters for the About page graph. Skill labels are shared verbatim
 * across chapters so the graph can recognize repeats and grow a single node
 * instead of drawing a duplicate — keep new entries' skill strings identical
 * to existing ones where the skill is really the same thing.
 */
export interface CareerChapter {
  id: string;
  name: string;
  years: string;
  role: string;
  blurb: string;
  skills: string[];
}

export const career: CareerChapter[] = [
  {
    id: 'move',
    name: 'Move Networks',
    years: '2006 – 2007',
    role: 'Web Developer',
    blurb:
      'Lead web developer on pioneering video streaming platforms, building the front end for sites like ABC News, The CW, and BYU-TV. This is where the front-end fundamentals started: interface work, usability testing, and direct client collaboration on requirements.',
    skills: [
      'JavaScript',
      'Front-end development',
      'HTML + CSS',
      'Software engineering',
      'Interface design',
    ],
  },
  {
    id: 'byu',
    name: 'Brigham Young University',
    years: '2010 – 2012',
    role: 'Undergraduate Researcher, Human-Centered Machine Intelligence Lab',
    blurb:
      'Research in the Human-Centered Machine Intelligence Lab while finishing a B.S. in Computer Science after two years of volunteer service following my time at Move Networks. Built a GUI to help therapists program a robot being used for therapy with autistic children and developed a keen interest in human-computer interaction.',
    skills: ['Software engineering', 'Interface design', 'Computer science', 'HCI'],
  },
  {
    id: 'dish-digital',
    name: 'Dish Digital',
    years: '2012 – 2014',
    role: 'Software Developer',
    blurb:
      'Built and maintained IPTV monitoring tools for Dish World and Blockbuster VOD, working across both the front end and the backend services underneath. Python became part of the job here, and so did DevOps, once I was responsible for more than just the interface. I built a lot of internal tooling for our developers to manage and deploy software.',
    skills: ['Python', 'DevOps', 'JavaScript', 'Software engineering', 'Front-end development'],
  },
  {
    id: 'gatech-ms',
    name: 'Georgia Tech',
    years: '2013 – 2015',
    role: 'Graduate Student, HCI',
    blurb:
      'Studied human-computer interaction as a discipline, not just a skill to apply. This is where I received my training in UI/UX and fell in love with information visualization and started research in the area. For me, info vis is the perfect mix of design, tech, and data — requiring an extreme attention to detail that I carry with me to this day. When I graduated, I pitched myself as a "UX Engineer." It wasn\'t a job title used at the time, and little did I know "Design Engineer" would become something.',
    skills: [
      'Data visualization',
      'HCI',
      'Interface design',
      'Interaction design',
      'UI prototyping',
    ],
  },
  {
    id: 'dish-network',
    name: 'Dish Network',
    years: '2015 – 2017',
    role: 'Software Engineering Manager, Analytics & Tools',
    blurb:
      'Designed, architected, and built visualization and analytics tools for SlingTV operations, working hands-on across the stack from data modeling to interface. Design and information visualization stopped being adjacent to the engineering and became the point of it; I applied it to larger problems and systems and started projects with rapid prototyping.',
    skills: ['Software engineering', 'Data visualization', 'HCI', 'Design engineering', 'D3'],
  },
  {
    id: 'gatech-research',
    name: 'Georgia Tech',
    years: '2017 – 2018',
    role: 'HCI Researcher',
    blurb:
      "Built a network visualization tool for an industry client to explore large-scale peer networks, work that later grew into Graphicle and was published at IEEE InfoVis. I continued to balance research, design, development, and data — work that would shape how I'd approach everything I'd build.",
    skills: ['UX research', 'Data visualization', 'HCI', 'TypeScript'],
  },
  {
    id: 'ups',
    name: 'UPS',
    years: '2018 – 2020',
    role: 'Systems Engineering Manager, Advanced Technology Group',
    blurb:
      "Lead developer on UPS's visualization and visual analytics team, personally modeling and building tools to explore logistics network problems, work that produced three patents. I worked with data scientists, systems engineers, and operations researchers, helping them become better coders and more proficient in data storytelling. It was my role as owner of a portfolio of projects that strengthened product design.",
    skills: [
      'Product design',
      'Design engineering',
      'Data visualization',
      'Interaction design',
      'UI prototyping',
    ],
  },
  {
    id: 'encontext',
    name: 'EnContext',
    years: '2021 — present',
    role: 'Co-Founder & CTO',
    blurb:
      'Building products to improve the Employee Experience with actionable insights. Technical lead and full-stack developer for a self-directed product studio, working on projects using modern stacks like Next.js or Swift. However, I support the product lifecycle from end-to-end, from discovery to design, design systems and design engineering, to release, and evaluation.',
    skills: [
      'Product design',
      'Design engineering',
      'Data visualization',
      'UI prototyping',
      'Next.js',
    ],
  },
  {
    id: 'accenture',
    name: 'Accenture',
    years: '2021 — present',
    role: 'Senior Manager, Visualization & Interaction Science',
    blurb:
      'Set design vision and standards for AI and visualization work across the Visualization & Interaction Science practice, and personally build the high-fidelity prototypes that de-risk engineering decisions and prove out the hard technical approaches before a team commits to them. Generative AI, design systems work, and Figma have become central to that as the AI landscape continues to shift expectations for users, designers, and engineers.',
    skills: ['Agentic UI', 'Design systems', 'Figma', 'Design engineering', 'Data visualization'],
  },
];
