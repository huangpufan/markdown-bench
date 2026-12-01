import MarkdownIt from 'markdown-it';
import type { Assertion, Observation, T3Case } from './types.js';

const commonmark = new MarkdownIt('commonmark').enable('table');

function check(rule: Assertion, sample: Observation, c: T3Case, samples: Observation[]) {
  const md = sample.markdown;
  switch (rule.kind) {
    case 'exact': return md === rule.value;
    case 'contains': return md.includes(rule.value);
    case 'pattern': return new RegExp(rule.value, 'u').test(md);
    case 'composition': return sample.compositions.includes(rule.value);
    case 'sameStructure': return commonmark.render(md) === commonmark.render(rule.value);
    case 'same': return md === samples[Number(rule.value) - 1]?.markdown;
    case 'unrelated': {
      const before = c.initial_markdown.split('\n');
      const after = md.split('\n');
      return after.length === before.length && before.includes(rule.value) &&
        before.every((line, index) => line === rule.value || line === after[index]);
    }
    case 'noOverflow': return sample.overflow <= 1;
    case 'anchorStable': return sample.scrollDelta !== null && sample.scrollDelta <= 4 && sample.targetVisible;
    case 'safe': return sample.safe;
    case 'noErrors': return !sample.errors.length;
    case 'validText': return !!md.trim() && !/[\uD800-\uDFFF]/u.test(md);
  }
}
export function failures(c: T3Case, samples: Observation[]): string[] {
  return c.assertions.flatMap(rule => {
    const step = rule.at ?? c.steps.length;
    const sample = samples[step - 1];
    return sample && check(rule, sample, c, samples) ? [] : [`step ${step} ${JSON.stringify(rule)}`];
  });
}
