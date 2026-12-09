import type { Pair } from '../model/normalize';
import { clock, reconstruct } from './shared';
import type { Parent, Result, StatePair } from './shared';

// Quản lý các nhóm trạng thái được coi là tương đương
class UnionFind {
  private parent: number[];
  private rank: number[];
  finds = 0;
  unions = 0;

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, index) => index);
    this.rank = Array(size).fill(0) as number[];
  }

  find(index: number): number {
    this.finds++;
    let root = index;
    while (this.parent[root] !== root) root = this.parent[root];
    // Cho các nút vừa đi qua trỏ thẳng vào gốc
    while (index !== root) {
      const next = this.parent[index];
      this.parent[index] = root;
      index = next;
    }
    return root;
  }

  // Gộp hai nhóm, trả false nếu đã cùng nhóm
  union(left: number, right: number): boolean {
    let a = this.find(left);
    let b = this.find(right);
    if (a === b) return false;
    if (this.rank[a] < this.rank[b]) [a, b] = [b, a];
    this.parent[b] = a;
    if (this.rank[a] === this.rank[b]) this.rank[a]++;
    this.unions++;
    return true;
  }
}

export interface UnionEvent { pair: StatePair; via: string | null; merged: boolean; mismatch: boolean }
export interface UnionTrace { events: UnionEvent[]; finds: number; unions: number }

// Coi hai trạng thái đầu tương đương rồi gộp dần, gặp cặp lệch thì khác nhau
export function hopcroftKarp(pair: Pair, collectTrace = true): Result<UnionTrace> {
  const started = clock();
  const { left, right, alphabet } = pair;
  const idsA = new Map(left.dfa.states.map((state, i) => [state, i]));
  const idsB = new Map(right.dfa.states.map((state, i) => [state, i + idsA.size]));
  const classes = new UnionFind(idsA.size + idsB.size);

  const pending: (Parent & { pair: StatePair })[] = [];
  const events: UnionEvent[] = [];
  let visited = 0;
  let transitions = 0;
  let witness: string[] | null = null;

  function consider(p: string, q: string, parent: number, symbol: string) {
    visited++;
    const mismatch = left.accepting.has(p) !== right.accepting.has(q);
    const merged = !mismatch && classes.union(idsA.get(p)!, idsB.get(q)!);
    if (collectTrace) events.push({ pair: [p, q], via: parent < 0 ? null : symbol, merged, mismatch });

    if (mismatch || merged) pending.push({ pair: [p, q], parent, symbol });
    if (mismatch) witness = reconstruct(pending, pending.length - 1);
  }

  consider(left.dfa.startState, right.dfa.startState, -1, '');
  for (let head = 0; head < pending.length && witness === null; head++) {
    const [p, q] = pending[head].pair;
    for (const symbol of alphabet) {
      transitions++;
      consider(left.dfa.transitions[p][symbol], right.dfa.transitions[q][symbol], head, symbol);
      if (witness !== null) break;
    }
  }

  return {
    isEquivalent: witness === null,
    counterexample: witness,
    trace: { events, finds: classes.finds, unions: classes.unions },
    metrics: {
      statesVisited: visited,
      transitionsEvaluated: transitions,
      operationsCount: classes.finds + classes.unions + visited,
      durationMs: clock() - started,
    },
  };
}
