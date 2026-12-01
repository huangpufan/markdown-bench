export const engines = [
  'commonmark-js', 'markdown-it-commonmark', 'markdown-it-default', 'marked-commonmark',
  'marked-gfm', 'micromark-gfm', 'remark-gfm'
] as const;
export type Engine = typeof engines[number];
export const production = ['marked-dompurify', 'remark-sanitize', 'markdown-it-safe', 'micromark-safe', 'jotmori-safe'] as const;
export const stressPipelines = [...engines, 'jotmori-safe'] as const;
export type Pipeline = Engine | typeof production[number] | 'commonmark-safe';
export type Render = (markdown: string) => string | Promise<string>;
export const streamArms = ['marked-gfm', 'markdown-it-default', 'micromark-gfm', 'remark-gfm', 'remend-marked', 'jotmori-safe'] as const;
export type StreamArm = typeof streamArms[number];
export type DocumentSize = 'small' | 'medium' | 'large';
export type Gate = 'PASS' | 'FAIL' | 'UNVERIFIED';

export function percentile(samples: number[], fraction: number) {
  if (!samples.length) throw new Error('Empty timing sample');
  const ordered = [...samples].sort((a, b) => a - b);
  return ordered[Math.ceil(fraction * ordered.length) - 1];
}
