import type { Pair } from '../model/normalize';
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

// Cặp lệch: máy này nhận, máy kia không
const isMismatch = (pair: Pair, p: string, q: string) => pair.left.accepting.has(p) !== pair.right.accepting.has(q);

function step(pair: Pair, [p, q]: StatePair, symbol: string): StatePair {
  return [pair.left.dfa.transitions[p][symbol], pair.right.dfa.transitions[q][symbol]];
}

// Hai máy cùng đọc chuỗi, gặp cặp lệch thì khác nhau
export function productBfs(pair: Pair, collectTrace = true): Result<ProductTrace> {
  const started = clock();
  const { left, right, alphabet } = pair;

  const start: StatePair = [left.dfa.startState, right.dfa.startState];
  const nodes: ProductNode[] = [{ pair: start, mismatch: isMismatch(pair, ...start), parent: -1, symbol: '', depth: 0 }];
  const index = new Map([[pairKey(start), 0]]);
  const edges: ProductEdge[] = [];
  const steps: BfsStep[] = [];
  let transitions = 0;
  let expanded = 0;

  const finish = (witness: number | null): Result<ProductTrace> => ({
    isEquivalent: witness === null,
    counterexample: witness === null ? null : reconstruct(nodes, witness),
    trace: { nodes: collectTrace ? nodes : [], edges, steps },
    metrics: {
      statesVisited: nodes.length,
      transitionsEvaluated: transitions,
      operationsCount: transitions + expanded,
      durationMs: clock() - started,
    },
  });

  // Lệch ngay từ đầu thì phản ví dụ là chuỗi rỗng
  if (nodes[0].mismatch) {
    if (collectTrace) steps.push({ current: 0, firstEdge: 0, edgeEnd: 0, queueStart: 0, queueEnd: 1, witnessFound: true });
    return finish(0);
  }

  for (let current = 0; current < nodes.length; current++) {
    expanded++;
    const node = nodes[current];
    const firstEdge = edges.length;
    let witness: number | null = null;

    for (const symbol of alphabet) {
      transitions++;
      const next = step(pair, node.pair, symbol);
      const key = pairKey(next);
      const existing = index.get(key);
      const isNew = existing === undefined;
      const to = existing ?? nodes.length;

      // Chỉ thêm cặp chưa gặp vào hàng đợi
      if (isNew) {
        const mismatch = isMismatch(pair, ...next);
        index.set(key, to);
        nodes.push({ pair: next, mismatch, parent: current, symbol, depth: node.depth + 1 });
        if (mismatch) witness = to;
      }
      if (collectTrace) edges.push({ from: current, to, symbol, discovered: isNew });
      if (witness !== null) break;
    }

    if (collectTrace) {
      steps.push({ current, firstEdge, edgeEnd: edges.length, queueStart: current + 1, queueEnd: nodes.length, witnessFound: witness !== null });
    }
    if (witness !== null) return finish(witness);
  }
  return finish(null);
}

// Dựng đồ thị tích để vẽ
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
    const depth = parent < 0 ? 0 : nodes[parent].depth + 1;
    nodes.push({ pair: state, mismatch: isMismatch(pair, ...state), depth, parent, symbol });
    return id;
  }

  add([left.dfa.startState, right.dfa.startState], -1, '');
  if (full) {
    for (const p of left.dfa.states) for (const q of right.dfa.states) add([p, q], -1, '');
  }
  for (let from = 0; from < nodes.length; from++) {
    for (const symbol of alphabet) {
      const before = nodes.length;
      const to = add(step(pair, nodes[from].pair, symbol), from, symbol);
      edges.push({ from, to, symbol, discovered: to === before });
    }
  }
  return { nodes, edges, steps: [] };
}
