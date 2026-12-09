import { dictionary } from '../model/dfa';
import { requireDFA } from '../model/validator';

export interface Edge { symbol: string | null; to: number }

/** Mỗi trạng thái DFA là một tập trạng thái ε-NFA đã lấy bao đóng ε. */
export function determinize(graph: readonly Edge[][], start: number, end: number, alphabet: Iterable<string>) {
  const symbols = [...alphabet].sort();

  function closure(states: Iterable<number>): number[] {
    const seen = new Set(states);
    const queue = [...seen];
    for (let head = 0; head < queue.length; head++) for (const edge of graph[queue[head]]) {
      if (edge.symbol === null && !seen.has(edge.to)) { seen.add(edge.to); queue.push(edge.to); }
    }
    return queue.sort((a, b) => a - b);
  }
  const subsets: number[][] = [];
  const ids = new Map<string, string>();
  const finals: string[] = [];
  const transitions = dictionary<Record<string, string>>();
  function register(subset: number[]) {
    const key = subset.join(',');
    const known = ids.get(key);
    if (known !== undefined) return known;
    if (subsets.length >= 128) throw new Error('Chuyển tập con vượt giới hạn 128 trạng thái DFA.');
    const name = 'q' + subsets.length;
    subsets.push(subset);
    ids.set(key, name);
    if (subset.includes(end)) finals.push(name);
    return name;
  }
  register(closure([start]));
  for (let index = 0; index < subsets.length; index++) {
    const row = dictionary<string>();
    for (const symbol of symbols) {
      const destinations = subsets[index].flatMap(state => graph[state].filter(edge => edge.symbol === symbol).map(edge => edge.to));
      row[symbol] = register(closure(destinations));
    }
    transitions['q' + index] = row;
  }
  return requireDFA({ states: [...ids.values()], alphabet: symbols, acceptingStates: finals, startState: 'q0', transitions });
}
