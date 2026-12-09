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

function hasMissingTransition(dfa: DFA, alphabet: string[]): boolean {
  return dfa.states.some(state => alphabet.some(symbol => target(dfa, state, symbol) === undefined));
}

// Tránh trùng tên nếu máy đã có q_dead
function freshDeadName(states: string[]): string {
  const existing = new Set(states);
  let name = 'q_dead';
  for (let suffix = 1; existing.has(name); suffix++) name = 'q_dead_' + suffix;
  return name;
}

function reachableFrom(start: string, transitions: DFA['transitions']): Set<string> {
  const reachable = new Set([start]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    for (const next of Object.values(transitions[queue[head]])) {
      if (reachable.has(next)) continue;
      reachable.add(next);
      queue.push(next);
    }
  }
  return reachable;
}

// Cạnh nào thiếu thì cho đi vào trạng thái chết
export function totalize(dfa: DFA, alphabet: string[]): Machine {
  const states = [...dfa.states];
  let deadState: string | null = null;
  if (hasMissingTransition(dfa, alphabet)) {
    deadState = freshDeadName(states);
    states.push(deadState);
  }

  const transitions = dictionary<Record<string, string>>();
  for (const state of states) {
    const row = dictionary<string>();
    for (const symbol of alphabet) row[symbol] = target(dfa, state, symbol) ?? deadState!;
    transitions[state] = row;
  }

  const reachable = reachableFrom(dfa.startState, transitions);
  return {
    dfa: { ...dfa, states, alphabet, transitions },
    deadState,
    unreachable: states.filter(state => !reachable.has(state)),
    accepting: new Set(dfa.acceptingStates),
  };
}

// Cho hai máy dùng chung bảng chữ cái (hợp của hai bảng)
export function normalizePair(leftInput: unknown, rightInput: unknown): Pair {
  const read = (value: unknown, side: string) => {
    try { return requireDFA(value); }
    catch (error) { throw new Error('DFA ' + side + ' · ' + (error as Error).message); }
  };
  const left = read(leftInput, 'A');
  const right = read(rightInput, 'B');
  const alphabet = [...new Set([...left.alphabet, ...right.alphabet])].sort();
  return {
    alphabet,
    left: totalize(left, alphabet),
    right: totalize(right, alphabet),
    alphabetChanged: alphabet.length !== left.alphabet.length || alphabet.length !== right.alphabet.length,
  };
}
