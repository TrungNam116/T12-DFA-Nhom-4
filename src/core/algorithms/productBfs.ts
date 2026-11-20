import type { Pair } from '../normalize';
import { clock, reconstruct } from './shared';
import type { Parent, Result, StatePair } from './shared';

export interface ProductNode extends Parent { pair: StatePair; mismatch: boolean; depth: number }
export interface ProductEdge { from: number; to: number; symbol: string; discovered: boolean }
export interface BfsStep {
  current: number;
  firstEdge: number;
  edgeEnd: number;
  queueStart: number;
  queueEnd: number;
  witnessFound: boolean;
}
export interface ProductTrace { nodes: ProductNode[]; edges: ProductEdge[]; steps: BfsStep[] }

export const pairKey = (pair: StatePair) => JSON.stringify(pair);
const isMismatch = (pair: Pair, p: string, q: string) => pair.left.accepting.has(p) !== pair.right.accepting.has(q);

/** BFS trên Q_A × Q_B, với F△ = (p ∈ F_A) XOR (q ∈ F_B). */
export function productBfs(pair: Pair, collectTrace = true): Result<ProductTrace> {
  const started = clock();
  const { left, right, alphabet } = pair;
  const start: StatePair = [left.dfa.startState, right.dfa.startState];
  const nodes: ProductNode[] = [{ pair: start, mismatch: isMismatch(pair, ...start), parent: -1, symbol: '', depth: 0 }];
  const edges: ProductEdge[] = [];
  const steps: BfsStep[] = [];
  const index = new Map([[pairKey(start), 0]]);
  let transitions = 0;
  let expanded = 0;
  const finish = (witness: number | null): Result<ProductTrace> => ({
    isEquivalent: witness === null,
    counterexample: witness === null ? null : reconstruct(nodes, witness),
    trace: { nodes: collectTrace ? nodes : [], edges, steps },
    metrics: { statesVisited: nodes.length, transitionsEvaluated: transitions, operationsCount: transitions + expanded, durationMs: clock() - started },
  });
  if (nodes[0].mismatch) {
    if (collectTrace) steps.push({ current: 0, firstEdge: 0, edgeEnd: 0, queueStart: 0, queueEnd: 1, witnessFound: true });
    return finish(0);
  }

  for (let current = 0; current < nodes.length; current++) {
    expanded++;
    const node = nodes[current];
    const [p, q] = node.pair;
    const firstEdge = edges.length;
    let witness: number | null = null;
    for (const symbol of alphabet) {
      transitions++;
      const next: StatePair = [left.dfa.transitions[p][symbol], right.dfa.transitions[q][symbol]];
      const key = pairKey(next);
      const existing = index.get(key);
      const to = existing ?? nodes.length;
      if (existing === undefined) {
        index.set(key, to);
        const mismatch = isMismatch(pair, ...next);
        nodes.push({ pair: next, mismatch, parent: current, symbol, depth: node.depth + 1 });
        if (mismatch) witness = to;
      }
      if (collectTrace) edges.push({ from: current, to, symbol, discovered: existing === undefined });
      if (witness !== null) break;
    }
    if (collectTrace) steps.push({ current, firstEdge, edgeEnd: edges.length, queueStart: current + 1, queueEnd: nodes.length, witnessFound: witness !== null });
    if (witness !== null) return finish(witness);
  }
  return finish(null);
}

/** Dựng đồ thị tích đầy đủ hoặc chỉ phần đạt tới, độc lập với dừng sớm của BFS chứng minh. */
export function productGraph(pair: Pair, full: boolean): ProductTrace {
  const { left, right, alphabet } = pair;
  const nodes: ProductNode[] = [];
  const edges: ProductEdge[] = [];
  const index = new Map<string, number>();
  function add(state: StatePair, parent: number, symbol: string) {
    const key = pairKey(state);
    const existing = index.get(key);
    if (existing !== undefined) return existing;
    const id = nodes.length;
    index.set(key, id);
    nodes.push({ pair: state, mismatch: isMismatch(pair, ...state), depth: parent < 0 ? 0 : nodes[parent].depth + 1, parent, symbol });
    return id;
  }
  add([left.dfa.startState, right.dfa.startState], -1, '');
  if (full) for (const p of left.dfa.states) for (const q of right.dfa.states) add([p, q], -1, '');
  for (let from = 0; from < nodes.length; from++) {
    const [p, q] = nodes[from].pair;
    for (const symbol of alphabet) {
      const before = nodes.length;
      const to = add([left.dfa.transitions[p][symbol], right.dfa.transitions[q][symbol]], from, symbol);
      edges.push({ from, to, symbol, discovered: to === before });
    }
  }
  return { nodes, edges, steps: [] };
}
