import { dictionary, target } from './dfa';
import type { DFA } from './dfa';
import { requireDFA } from './validator';

export interface Machine {
  dfa: DFA;
  deadState: string | null;
  unreachable: string[];
  accepting: ReadonlySet<string>;
}
export interface Pair { alphabet: string[]; left: Machine; right: Machine; alphabetChanged: boolean }

/** Hoàn chỉnh δ trên Q × Σ bằng đúng một trạng thái bác bỏ nếu có chuyển thiếu. */
export function totalize(dfa: DFA, alphabet: string[]): Machine {
  const states = [...dfa.states];
  let deadState: string | null = null;
  if (states.some(state => alphabet.some(symbol => target(dfa, state, symbol) === undefined))) {
    const existing = new Set(states);
    deadState = 'q_dead';
    for (let suffix = 1; existing.has(deadState); suffix++) deadState = 'q_dead_' + suffix;
    states.push(deadState);
  }
  const transitions = dictionary<Record<string, string>>();
  for (const state of states) {
    const row = dictionary<string>();
    for (const symbol of alphabet) row[symbol] = target(dfa, state, symbol) ?? deadState!;
    transitions[state] = row;
  }
  const reachable = new Set([dfa.startState]);
  const order = [dfa.startState];
  for (let head = 0; head < order.length; head++) {
    for (const next of Object.values(transitions[order[head]])) {
      if (reachable.has(next)) continue;
      reachable.add(next);
      order.push(next);
    }
  }
  return {
    dfa: { ...dfa, states, alphabet, transitions },
    deadState,
    unreachable: states.filter(state => !reachable.has(state)),
    accepting: new Set(dfa.acceptingStates),
  };
}

/** Cả hai máy được diễn giải trên Σ = ΣA ∪ ΣB, theo thứ tự từ điển cố định. */
export function normalizePair(leftInput: unknown, rightInput: unknown): Pair {
  const read = (value: unknown, side: string) => {
    try { return requireDFA(value); }
    catch (error) { throw new Error('DFA ' + side + ' · ' + (error as Error).message); }
  };
  const left = read(leftInput, 'A');
  const right = read(rightInput, 'B');
  const alphabet = [...new Set([...left.alphabet, ...right.alphabet])].sort();
  return {
    alphabet, left: totalize(left, alphabet), right: totalize(right, alphabet),
    alphabetChanged: alphabet.length !== left.alphabet.length || alphabet.length !== right.alphabet.length,
  };
}
