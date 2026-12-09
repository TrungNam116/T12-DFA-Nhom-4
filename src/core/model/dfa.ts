/** A = (Q, Σ, δ, q₀, F). Nhập δ khuyết được phép trước khi hoàn chỉnh. */
export interface DFA {
  states: string[];
  alphabet: string[];
  transitions: Record<string, Record<string, string>>;
  startState: string;
  acceptingStates: string[];
  positions?: Record<string, Point>;
}
export interface Point { x: number; y: number }
export interface Transition { from: string; symbol: string; to: string }
export interface Issue { path: string; message: string }
export type Validation = { ok: true; value: DFA } | { ok: false; issues: Issue[] };

export function dictionary<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

export function target(dfa: DFA, state: string, symbol: string): string | undefined {
  const row = Object.hasOwn(dfa.transitions, state) ? dfa.transitions[state] : undefined;
  return row && Object.hasOwn(row, symbol) ? row[symbol] : undefined;
}

export function formatWord(word: readonly string[] | null): string {
  if (word === null) return '—';
  if (word.length === 0) return 'ε';
  return word.every(symbol => [...symbol].length === 1) ? word.join('') : word.map(symbol => JSON.stringify(symbol)).join(' ');
}
