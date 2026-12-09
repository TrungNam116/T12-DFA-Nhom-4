import type { Pair } from '../model/normalize';
import { clock } from './shared';
import type { Result } from './shared';

export interface TableState { side: 'A' | 'B'; name: string }
export interface Mark { round: number; symbol: string | null; next: number | null }
export interface TableTrace { states: TableState[]; lower: (Mark | null)[][]; maxRound: number }

// Vị trí ô (p, q) trong mảng lưu nửa dưới của bảng
const cell = (p: number, q: number) => {
  const high = Math.max(p, q);
  const low = Math.min(p, q);
  return high * (high - 1) / 2 + low;
};

// Đánh dấu các cặp phân biệt được, ô hai trạng thái đầu bị đánh dấu thì khác nhau
export function tableFilling(pair: Pair, collectTrace = true): Result<TableTrace> {
  const started = clock();
  const { left, right, alphabet } = pair;
  const machineOf = (side: 'A' | 'B') => side === 'A' ? left : right;

  const states: TableState[] = [
    ...left.dfa.states.map(name => ({ side: 'A' as const, name })),
    ...right.dfa.states.map(name => ({ side: 'B' as const, name })),
  ];
  const key = (side: 'A' | 'B', name: string) => JSON.stringify([side, name]);
  const ids = new Map(states.map((state, i) => [key(state.side, state.name), i]));
  const size = states.length;
  const totalCells = size * (size - 1) / 2;

  const finals = states.map(({ side, name }) => machineOf(side).accepting.has(name));
  const delta = states.map(({ side, name }) => alphabet.map(symbol => {
    const nextName = machineOf(side).dfa.transitions[name][symbol];
    return ids.get(key(side, nextName))!;
  }));

  const marks: (Mark | null)[] = Array(totalCells).fill(null);
  // Ô nào sẽ bị đánh dấu theo khi một ô bị đánh dấu
  const dependencies: { from: number; symbol: string }[][] = Array.from({ length: totalCells }, () => []);
  const queue: number[] = [];
  let transitions = 0;
  let propagated = 0;

  // Vòng 0: cặp một nhận một từ chối
  for (let p = 1; p < size; p++) {
    for (let q = 0; q < p; q++) {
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
  }

  // Lan dấu sang các ô phụ thuộc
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

  // Đọc phản ví dụ bằng cách đi theo các ô đã đánh dấu
  const start = cell(ids.get(key('A', left.dfa.startState))!, ids.get(key('B', right.dfa.startState))!);
  const counterexample: string[] | null = marks[start] ? [] : null;
  if (counterexample) {
    let mark = marks[start];
    while (mark?.next != null && mark.symbol !== null) {
      counterexample.push(mark.symbol);
      mark = marks[mark.next];
    }
  }

  const rows = () => states.map((_, p) => marks.slice(cell(p, 0), cell(p, 0) + p));
  return {
    isEquivalent: counterexample === null,
    counterexample,
    trace: { states: collectTrace ? states : [], lower: collectTrace ? rows() : [], maxRound },
    metrics: {
      statesVisited: totalCells,
      transitionsEvaluated: transitions,
      operationsCount: totalCells + transitions + propagated,
      durationMs: clock() - started,
    },
  };
}
