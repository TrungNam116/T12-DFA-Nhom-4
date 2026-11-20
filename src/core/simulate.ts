import { target } from './dfa';
import type { DFA } from './dfa';
import { totalize } from './normalize';
import { requireDFA } from './validator';

/** δ̂(q₀, w) được tính bằng một bước δ cho mỗi ký hiệu của w, kể cả w = ε. */
export function simulateDFA(input: unknown, word: readonly string[]) {
  const dfa = requireDFA(input);
  const alphabet = [...new Set([...dfa.alphabet, ...word])];
  return simulateTotalDFA(totalize(dfa, alphabet).dfa, word);
}

export function simulateTotalDFA(dfa: DFA, word: readonly string[]) {
  let current = dfa.startState;
  const steps = word.map((symbol, offset) => {
    const nextState = target(dfa, current, symbol);
    if (nextState === undefined) throw new Error('Ký hiệu “' + symbol + '” nằm ngoài bảng chữ cái đã chuẩn hóa.');
    const step = { step: offset + 1, currentState: current, symbol, nextState };
    current = nextState;
    return step;
  });
  const accepted = dfa.acceptingStates.includes(current);
  return { steps, finalState: current, accepted, status: accepted ? 'ACCEPTED' as const : 'REJECTED' as const };
}
