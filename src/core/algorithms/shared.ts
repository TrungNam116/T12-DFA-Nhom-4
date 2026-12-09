export interface Metrics {
  statesVisited: number;
  transitionsEvaluated: number;
  operationsCount: number;
  durationMs: number;
}
// counterexample: null là tương đương, [] là chuỗi rỗng
export interface Result<T> {
  isEquivalent: boolean;
  counterexample: string[] | null;
  trace: T;
  metrics: Metrics;
}
export type StatePair = readonly [string, string];
export interface Parent { parent: number; symbol: string }

// Lần theo parent về gốc để lấy lại chuỗi đã đọc
export function reconstruct(entries: readonly Parent[], index: number): string[] {
  const word: string[] = [];
  for (let i = index; entries[i].parent >= 0; i = entries[i].parent) {
    word.push(entries[i].symbol);
  }
  return word.reverse();
}

export const clock = () => globalThis.performance?.now() ?? Date.now();
