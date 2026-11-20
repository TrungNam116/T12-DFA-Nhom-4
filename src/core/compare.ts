import { productBfs } from './algorithms/productBfs';
import { hopcroftKarp } from './algorithms/hopcroftKarp';
import { tableFilling } from './algorithms/tableFilling';
import { normalizePair } from './normalize';
import { simulateTotalDFA } from './simulate';

export const algorithmNames = ['Product Automaton + BFS', 'Hopcroft–Karp', 'Table-Filling'];

/** Đối chứng quyết định L(A) = L(B) và chạy lại từng phản ví dụ bằng δ̂. */
export function compareDfas(left: unknown, right: unknown, collectTrace = true) {
  const pair = normalizePair(left, right);
  const bfs = productBfs(pair, collectTrace);
  const union = hopcroftKarp(pair, collectTrace);
  const table = tableFilling(pair, collectTrace);
  const results = [bfs, union, table] as const;
  for (const result of results) {
    if (result.isEquivalent !== bfs.isEquivalent || result.isEquivalent !== (result.counterexample === null)) {
      throw new Error('Các thuật toán chưa thống nhất kết luận.');
    }
    const word = result.counterexample;
    if (word !== null && simulateTotalDFA(pair.left.dfa, word).accepted === simulateTotalDFA(pair.right.dfa, word).accepted) {
      throw new Error('Chuỗi được trả về không phân biệt hai DFA.');
    }
  }
  return { pair, bfs, union, table, results };
}
export type Comparison = ReturnType<typeof compareDfas>;
