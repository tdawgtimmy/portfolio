/**
 * Career chapters for the About page graph. Placeholder content carried over
 * from the design prototype — replace with the real history and skill
 * taxonomy once that's finalized.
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
    years: '2010 – 2012',
    role: 'Product Designer',
    blurb:
      'Early UI work on adaptive video streaming products — the first job that taught me how much of "design" is systems thinking once a product has to hold up across a hundred device profiles.',
    skills: ['Front-end craft', 'Visual design'],
  },
  {
    id: 'dish',
    name: 'DISH',
    years: '2012 – 2015',
    role: 'UX Designer',
    blurb:
      'Designed set-top box interfaces and the DISH Anywhere companion app, across a shared component language that had to work on a remote control and a phone screen alike.',
    skills: ['Systems design', 'Front-end craft'],
  },
  {
    id: 'ups',
    name: 'UPS',
    years: '2015 – 2018',
    role: 'Senior Product Designer',
    blurb:
      'Built internal logistics tools for dispatch and field staff — my first real exposure to enterprise software, where the constraint is legacy data, not taste.',
    skills: ['Systems design', 'Full-stack'],
  },
  {
    id: 'accenture',
    name: 'Accenture',
    years: '2018 – 2021',
    role: 'Design Technologist',
    blurb:
      'Led design-systems engagements for enterprise clients, translating fragmented product suites into shared component libraries and documented patterns.',
    skills: ['Design systems', 'Full-stack'],
  },
  {
    id: 'encontext',
    name: 'EnContext',
    years: '2021 — present',
    role: 'Staff Product Designer',
    blurb:
      'Designing AI-native tools where the interface’s job is making autonomous and semi-autonomous work legible to the humans overseeing it.',
    skills: ['Design systems', 'Agentic UI'],
  },
];
