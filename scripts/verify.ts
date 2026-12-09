import { compareDfas } from '../src/core/algorithms/compare';
import type { DFA } from '../src/core/model/dfa';

// Sinh số ngẫu nhiên có seed để lần nào chạy cũng ra cùng bộ DFA
function random(seed: number) {
  return (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
}

function randomDfa(rand: (n: number) => number, size: number, alphabet: string[], missingEdges: boolean, acceptRate: number): DFA {
  const states = Array.from({ length: size }, (_, i) => 'q' + i);
  const transitions: DFA['transitions'] = {};
  for (const state of states) {
    transitions[state] = {};
    for (const symbol of alphabet) {
      if (missingEdges && rand(5) === 0) continue; // bỏ trống khoảng 1/5 số cạnh
      transitions[state][symbol] = states[rand(size)];
    }
  }
  return { states, alphabet, transitions, startState: 'q0', acceptingStates: states.filter(() => rand(acceptRate) === 0) };
}

// Tự mô phỏng, không dùng code của chương trình, để đối chứng độc lập
function accepts(dfa: DFA, word: string[]) {
  let state: string | undefined = dfa.startState;
  for (const symbol of word) {
    state = dfa.transitions[state][symbol];
    if (state === undefined) return false;
  }
  return dfa.acceptingStates.includes(state);
}

// Có ca sai thì dừng chương trình và in cặp DFA gây lỗi
function fail(message: string, a: DFA, b: DFA): never {
  throw new Error('SAI: ' + message + '\n' + JSON.stringify({ a, b }));
}

const word = (w: string[] | null) => w === null ? 'null' : w.length === 0 ? 'ε' : w.join('');

// Phần 1: thử hết mọi chuỗi để biết đáp án đúng.
// Mỗi máy tối đa 4 trạng thái + q_dead = 5, nên nếu khác nhau thì có chuỗi phân biệt dài <= 5 + 5 - 2 = 8.
function bruteForce(pairs: number) {
  const rand = random(7);
  const words: string[][] = [];
  for (let layer: string[][] = [[]], length = 0; length <= 8; length++) {
    words.push(...layer);
    layer = layer.flatMap(w => [[...w, 'a'], [...w, 'b']]);
  }

  let equal = 0;
  for (let i = 0; i < pairs; i++) {
    const a = randomDfa(rand, 1 + rand(4), ['a', 'b'], true, 2);
    const b = randomDfa(rand, 1 + rand(4), ['a', 'b'], true, 2);
    const expected = words.find(w => accepts(a, w) !== accepts(b, w)) ?? null;
    const { bfs, union, table } = compareDfas(a, b, false);

    if (word(bfs.counterexample) !== word(expected)) fail(`cặp ${i}: BFS ra ${word(bfs.counterexample)}, đúng là ${word(expected)}`, a, b);
    if (union.isEquivalent !== (expected === null)) fail(`cặp ${i}: Hopcroft–Karp kết luận sai`, a, b);
    if (table.isEquivalent !== (expected === null)) fail(`cặp ${i}: Table-Filling kết luận sai`, a, b);
    if (expected === null) equal++;
  }
  console.log(`Vét cạn: ${pairs}/${pairs} cặp đúng (${equal} tương đương, ${pairs - equal} khác nhau)`);
}

// Phần 2: so phản ví dụ của Hopcroft–Karp và Table-Filling với BFS
function compareWitnesses(pairs: number) {
  const rand = random(11);
  let different = 0, hkSame = 0, tfSameLength = 0, tfSame = 0;
  let example = '';

  for (let i = 0; i < pairs; i++) {
    const alphabet = ['a', 'b', 'c'].slice(0, 1 + rand(3));
    const size = 2 + rand(9);
    const a = randomDfa(rand, size, alphabet, false, 4);
    const b = randomDfa(rand, size, alphabet, false, 4);
    const { bfs, union, table } = compareDfas(a, b, false);
    if (bfs.counterexample === null) continue;

    different++;
    const shortest = word(bfs.counterexample);
    if (word(union.counterexample) === shortest) hkSame++;
    if (table.counterexample!.length === bfs.counterexample.length) tfSameLength++;
    if (word(table.counterexample) === shortest) tfSame++;
    else if (!example) example = `BFS ra ${shortest}, Table-Filling ra ${word(table.counterexample)}`;
  }

  console.log(`So phản ví dụ trên ${pairs} cặp ngẫu nhiên (2–10 trạng thái, 1–3 ký hiệu): ${different} cặp khác nhau`);
  console.log(`  Hopcroft–Karp trùng chuỗi BFS: ${hkSame}/${different}`);
  console.log(`  Table-Filling cùng độ dài BFS: ${tfSameLength}/${different}, trùng chuỗi: ${tfSame}/${different}`);
  if (example) console.log(`  Ví dụ khác chuỗi: ${example}`);
}

const started = Date.now();
bruteForce(3000);
compareWitnesses(60000);
console.log(`Thời gian: ${((Date.now() - started) / 1000).toFixed(1)} giây`);
