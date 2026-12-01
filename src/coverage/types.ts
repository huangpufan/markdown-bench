import type { Track } from '../core/types.js';

export interface FsmState {
  id: string;
}
export interface FsmTransition {
  id: string;
  from: string;
  event: string;
  to: string;
  category: string;
  description: string;
}
export interface TransitionObservation extends Omit<FsmTransition, 'description'> {
  covered: boolean;
  hit_count: number;
  witness_ids: string[];
}
export interface Totals {
  states_total: number;
  states_covered: number;
  state_coverage_rate: number;
  transitions_total: number;
  transitions_covered: number;
  transition_coverage_rate: number;
}
export interface TrackCoverageReport extends Totals {
  track: Track;
  fsm_id: string;
  name: string;
  corpus_cases_scanned: number;
  covered_states: string[];
  uncovered_states: string[];
  transitions: TransitionObservation[];
  uncovered_transitions: string[];
  per_category: Record<string, { covered: number; total: number; rate: number }>;
}
export interface CoverageReceipt {
  schema_version: '1';
  timestamp_utc: string;
  benchmark_version: string;
  corpus_digests: { t1_t2: string; t3: string; t4: string };
  overall: Totals;
  tracks: Record<Track, TrackCoverageReport>;
  top_gaps: { track: Track; transition_id: string; category: string; description: string }[];
}

export type Rule<C> = FsmTransition & { matches: (c: C) => boolean };
export function rules<C>(category: string) {
  return (from: string, event: string, to: string, matches: Rule<C>['matches'], description?: string): Rule<C> => ({
    id: event,
    from,
    event,
    to,
    category,
    matches,
    description: description ?? from + ' → ' + to + ' (' + event.replaceAll('_', ' ') + ')'
  });
}
export function totals(
  states_total: number,
  states_covered: number,
  transitions_total: number,
  transitions_covered: number
): Totals {
  return {
    states_total,
    states_covered,
    state_coverage_rate: states_covered / states_total,
    transitions_total,
    transitions_covered,
    transition_coverage_rate: transitions_covered / transitions_total
  };
}
export function observe<C extends { id: string }>(
  track: Track,
  name: string,
  cases: C[],
  catalog: Rule<C>[],
  predicates: (FsmState & { matches: (c: C) => boolean })[] = []
): TrackCoverageReport {
  const ids = cases.map((c) => c.id);
  if (new Set(ids).size !== ids.length || new Set(catalog.map((r) => r.id)).size !== catalog.length)
    throw Error('Duplicate case or transition in ' + track);
  const states = new Set<string>(),
    covered = new Set<string>();
  for (const state of predicates) {
    states.add(state.id);
    if (cases.some(state.matches)) covered.add(state.id);
  }
  const per_category: TrackCoverageReport['per_category'] = {};
  const transitions = catalog.map(({ matches, description, ...edge }) => {
    states.add(edge.from).add(edge.to);
    const hits = cases
      .filter(matches)
      .map((c) => c.id)
      .sort();
    const category = (per_category[edge.category] ??= { covered: 0, total: 0, rate: 0 });
    category.total++;
    if (hits.length) {
      covered.add(edge.from).add(edge.to);
      category.covered++;
    }
    category.rate = category.covered / category.total;
    return { ...edge, covered: hits.length > 0, hit_count: hits.length, witness_ids: hits.slice(0, 5) };
  });
  const gaps = transitions.filter((t) => !t.covered).map((t) => t.id);
  return {
    track,
    name,
    fsm_id: track.toLowerCase() + '-v1',
    corpus_cases_scanned: cases.length,
    ...totals(states.size, covered.size, transitions.length, transitions.length - gaps.length),
    covered_states: [...covered].sort(),
    uncovered_states: [...states].filter((s) => !covered.has(s)).sort(),
    transitions,
    uncovered_transitions: gaps,
    per_category
  };
}
