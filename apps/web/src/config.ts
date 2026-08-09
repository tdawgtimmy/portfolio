/** Single source of truth for site chrome. Edit here, not in components. */
export const site = {
  name: 'Tim Major',
  role: 'Design Engineer',
  description:
    'Design engineering and product design work by Tim Major, focused on data visualization, design systems, and interfaces that hold up under real complexity.',
  // `||`, not `??`: an unset GitHub repository variable interpolates to an
  // empty string in CI, which `??` would happily accept as the site URL.
  url: import.meta.env.PUBLIC_SITE_URL || 'https://tmajor.design',
  locale: 'en',
  email: 't.major86@gmail.com',
} as const;

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/work/', label: 'Work' },
  { href: '/notes/', label: 'Notes' },
  { href: '/about/', label: 'About' },
] as const;

export const socials = [
  { href: 'https://github.com/', label: 'GitHub' },
  { href: 'https://github.com/tdawgtimmy', label: 'LinkedIn' },
] as const;
