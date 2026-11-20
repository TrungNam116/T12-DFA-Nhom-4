import type { Pair } from '../normalize';
import { clock } from './shared';
import type { Result } from './shared';

export interface TableState { side: 'A' | 'B'; name: string }
export interface Mark { round: number; symbol: string | null; next: number | null }
export interface TableTrace { states: TableState[]; lower: (Mark | null)[][]; maxRound: number }

const cell = (p: number, q: number) => {
  const high = Math.max(p, q);
  return high * (high - 1) / 2 + Math.min(p, q);
};

/** Bảng tam giác trên Q_A ⊔ Q_B. Lan dấu qua cạnh ngược theo từng vòng quy nạp. */
export function tableFilling(pair: Pair, collectTrace = true): Result<TableTrace> {
  const started = clock();
  const { left, right, alphabet } = pair;
  const states: TableState[] = [
    ...left.dfa.states.map(name => ({ side: 'A' as const, name })),
    ...right.dfa.states.map(name => ({ side: 'B' as const, name })),
  ];
  const size = states.length;
  const totalCells = size * (size - 1) / 2;
  const marks: (Mark | null)[] = Array(totalCells).fill(null);
  const dependencies: { from: number; symbol: string }[][] = Array.from({ length: totalCells }, () => []);
  const ids = new Map(states.map((state, i) => [JSON.stringify([state.side, state.name]), i]));
  const finals = states.map(({ side, name }) => (side === 'A' ? left : right).accepting.has(name));
  const delta = states.map(({ side, name }) => alphabet.map(symbol => ids.get(JSON.stringify([side, (side === 'A' ? left : right).dfa.transitions[name][symbol]]))!));
  const queue: number[] = [];
  let transitions = 0;
  let propagated = 0;
  for (let p = 1; p < size; p++) for (let q = 0; q < p; q++) {
    const from = cell(p, q);
    if (finals[p] !== finals[q]) {
      marks[from] = { round: 0, symbol: null, next: null };
      queue.push(from);
      continue;
    }
    alphabet.forEach((symbol, index) => {
      transitions++;
      const u = delta[p][index];
      const v = delta[q][index];
      if (u !== v) dependencies[cell(u, v)].push({ from, symbol });
    });
  }

  let maxRound = 0;
  for (let head = 0; head < queue.length; head++) {
    const next = queue[head];
    const round = marks[next]!.round + 1;
    for (const { from, symbol } of dependencies[next]) {
      propagated++;
      if (marks[from] !== null) continue;
      marks[from] = { round, symbol, next };
      queue.push(from);
      maxRound = round;
    }
  }
  const start = cell(ids.get(JSON.stringify(['A', left.dfa.startState]))!, ids.get(JSON.stringify(['B', right.dfa.startState]))!);
  const counterexample: string[] | null = marks[start] ? [] : null;
  if (counterexample) {
    let mark = marks[start];
    while (mark?.next != null && mark.symbol !== null) {
      counterexample.push(mark.symbol);
      mark = marks[mark.next];
    }
  }
  return {
    isEquivalent: counterexample === null, counterexample,
    trace: { states: collectTrace ? states : [], lower: collectTrace ? states.map((_, p) => marks.slice(p * (p - 1) / 2, p * (p - 1) / 2 + p)) : [], maxRound },
    metrics: { statesVisited: totalCells, transitionsEvaluated: transitions, operationsCount: totalCells + transitions + propagated, durationMs: clock() - started },
  };
}
