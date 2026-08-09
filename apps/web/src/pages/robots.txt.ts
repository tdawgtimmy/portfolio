import type { APIContext } from 'astro';
import { site } from '~/config';

/**
 * Generated rather than static so the sitemap URL tracks PUBLIC_SITE_URL
 * instead of drifting from a hardcoded placeholder.
 *
 * Search engines are welcome. AI training and answer-engine crawlers are not:
 * each one below is the token its operator documents for opting out. This is a
 * request, not enforcement — robots.txt is honoured voluntarily.
 */
const AI_CRAWLERS = [
  'AI2Bot',
  'Amazonbot',
  'anthropic-ai',
  'Applebot-Extended',
  'Bytespider',
  'CCBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'cohere-ai',
  'Diffbot',
  'FacebookBot',
  'Google-Extended',
  'GPTBot',
  'ImagesiftBot',
  'meta-externalagent',
  'OAI-SearchBot',
  'omgilibot',
  'Perplexity-User',
  'PerplexityBot',
  'Timpibot',
  'YouBot',
];

export function GET(context: APIContext) {
  const origin = (context.site ?? new URL(site.url)).origin;

  const body = [
    '# Search engines welcome.',
    'User-agent: *',
    'Allow: /',
    '',
    '# AI training and answer-engine crawlers: no.',
    ...AI_CRAWLERS.flatMap((agent) => [`User-agent: ${agent}`, 'Disallow: /', '']),
    `Sitemap: ${origin}/sitemap-index.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
