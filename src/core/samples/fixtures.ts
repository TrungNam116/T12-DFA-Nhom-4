import type { DFA } from '../model/dfa';
import { regexPairToDfas, regexToDfa } from '../convert/regexToDfa';
import suffix01 from '../../../test-cases/suffix-01.json';
import suffix10 from '../../../test-cases/suffix-10.json';

/** Dựng các máy mẫu từ δ, để test và demo dùng chung cùng một dữ liệu. */
export function machine(states: string[], alphabet: string[], acceptingStates: string[], move: (q: string, a: string) => string | undefined, startState = states[0]): DFA {
  return { states, alphabet, acceptingStates, startState, transitions: Object.fromEntries(states.map(q =>
    [q, Object.fromEntries(alphabet.flatMap(a => {
      const to = move(q, a);
      return to === undefined ? [] : [[a, to]];
    }))])) };
}

export const unary = (accept = false, symbol = 'a') => machine(['q0'], [symbol], accept ? ['q0'] : [], q => q);
export const cycle = (n: number, accepting: number[] = [], prefix = 'q') =>
  machine(Array.from({ length: n }, (_, i) => prefix + i), ['a'], accepting.map(i => prefix + i), q => prefix + ((+q.slice(prefix.length) + 1) % n));
export const parity = (symbol: '0' | '1') => machine(['chẵn', 'lẻ'], ['0', '1'], ['chẵn'], (q, a) => a !== symbol ? q : q === 'chẵn' ? 'lẻ' : 'chẵn');
export const binaryRemainder = () => machine(['r0', 'r1', 'r2'], ['0', '1'], ['r0'], (q, a) => 'r' + ((Number(q[1]) * 2 + Number(a)) % 3));
export const singleton = (length: number) => machine(Array.from({ length: length + 1 }, (_, i) => 'q' + i), ['a'], ['q' + length], q => +q.slice(1) === length ? undefined : 'q' + (+q.slice(1) + 1));

function rename(dfa: DFA): DFA {
  return machine(dfa.states.map(q => 'p_' + q), [...dfa.alphabet].reverse(), dfa.acceptingStates.map(q => 'p_' + q),
    (q, a) => dfa.transitions[q.slice(2)]?.[a] === undefined ? undefined : 'p_' + dfa.transitions[q.slice(2)][a], 'p_' + dfa.startState);
}
export function addDetached(dfa: DFA, isolatedFinal: boolean): DFA {
  return { ...dfa, states: [...dfa.states, 'rời'], acceptingStates: [...dfa.acceptingStates, ...(isolatedFinal ? ['rời'] : [])] };
}

const suffix = (word: string) => regexToDfa('(0+1)*' + word);
const zero = parity('0');
const one = parity('1');
const empty = unary();
const all = unary(true);
const even = cycle(2, [0]);
const partial = singleton(1);
const full = machine(['q0', 'q1', 'q2'], ['a'], ['q1'], q => q === 'q0' ? 'q1' : 'q2');
const splitParity = machine(['e0', 'e1', 'o0', 'o1'], ['0', '1'], ['e0','e1'], (q, a) =>
  ((a === '0') !== (q[0] === 'o') ? 'o' : 'e') + (1 - Number(q[1])));
const firstBit = (bit: string) => regexToDfa(bit + '(0+1)*');
const [letterAndSignA, letterAndSignB] = regexPairToDfas('a@+b#', 'b#');

export const categories = ['Tương đương', 'Không tương đương', 'Trường hợp biên', 'Ca lỗi'] as const;
export type Category = typeof categories[number];
export interface Sample {
  id: string;
  name: string;
  category: Category;
  left: unknown;
  right: unknown;
  expected: 'equal' | 'different' | 'invalid';
  witness?: string[];
}
const sample = (category: Category, id: string, name: string, left: unknown, right: unknown, expected: Sample['expected'], witness?: string[]): Sample =>
  ({ id, name, category, left, right, expected, witness });
const eq = (id: string, name: string, a: DFA, b: DFA) => sample(categories[0], id, name, a, b, 'equal');
const ne = (id: string, name: string, a: DFA, b: DFA, word: string[]) => sample(categories[1], id, name, a, b, 'different', word);
const edge = (id: string, name: string, a: DFA, b: DFA, word?: string[]) => sample(categories[2], id, name, a, b, word ? 'different' : 'equal', word);
const invalid = (id: string, name: string, a: unknown) => sample(categories[3], id, name, a, empty, 'invalid');

export const samples: Sample[] = [
  ne('suffix', 'Kết thúc bằng 01 / 10', suffix01, suffix10, ['0','1']),
  ne('letters-signs', 'Chữ và dấu · a, b, @, #', letterAndSignA, letterAndSignB, ['a','@']),
  eq('same', 'Hai DFA giống hệt nhau', zero, zero),
  eq('rename', 'Đổi tên trạng thái', zero, rename(zero)),
  eq('min', 'Chẵn số 0 · 4 trạng thái / 2 trạng thái', splitParity, zero),
  eq('trim', 'Trạng thái không đạt tới', addDetached(zero, true), zero),
  eq('dead', 'Thêm trạng thái chết tường minh', partial, full),
  eq('end01', 'Hai DFA cùng nhận hậu tố 01', suffix('01'), rename(suffix('01'))),
  eq('re39', 'RE (aa)* / (aa+aaaa)*', regexToDfa('(aa)*'), regexToDfa('(aa+aaaa)*')),
  eq('odd', 'Số 1 chẵn · đổi thứ tự Σ', one, rename(one)),
  eq('div3', 'Số nhị phân chia hết cho 3', binaryRemainder(), rename(binaryRemainder())),
  eq('star', 'Các biểu thức nhận toàn bộ chuỗi nhị phân', regexToDfa('(0|1)*'), regexToDfa('(0*1*)*')),
  eq('eps', 'Hai biểu thức cùng nhận {ε}', regexToDfa('ε'), regexToDfa('∅*')),
  eq('factor', 'Phân phối phép nối và phép hợp', regexToDfa('a(b+c)'), regexToDfa('ab|ac')),
  ne('eps-a', 'A nhận ε, B từ chối', all, empty, []),
  ne('eps-b', 'B nhận ε, A từ chối', empty, all, []),
  ne('a', 'Khác biệt sau một ký hiệu', partial, empty, ['a']),
  ne('reverse-a', 'Phản ví dụ chỉ thuộc B', empty, partial, ['a']),
  ne('parity', 'Chẵn số 0 / chẵn số 1', zero, one, ['0']),
  ne('cycle', 'Độ dài chia hết cho 3 / 4', cycle(3,[0]), cycle(4,[0]), ['a','a','a']),
  ne('long', 'Phản ví dụ dài 12 ký hiệu', singleton(12), empty, Array<string>(12).fill('a')),
  ne('long-b', 'Phản ví dụ dài 15 ký hiệu, chỉ thuộc B', empty, singleton(15), Array<string>(15).fill('a')),
  ne('binary-suffix', 'Kết thúc bằng 011 / 010', suffix('011'), suffix('010'), ['0','1','0']),
  ne('lex', 'Hai lời chứng đồng độ dài', firstBit('0'), firstBit('1'), ['0']),
  ne('partial', 'Chuyển còn thiếu làm thay đổi ngôn ngữ', { ...full, transitions: {} }, full, ['a']),
  edge('void', 'Cả hai nhận ∅', cycle(5), empty),
  edge('void-final', 'F khác rỗng nhưng không đạt được', addDetached(empty, true), empty),
  edge('only-eps', 'Ngôn ngữ ∅ và {ε}', empty, singleton(0), []),
  edge('all', 'Cả hai nhận Σ*', all, cycle(3,[0,1,2])),
  edge('unary', 'Bảng chữ cái một ký hiệu', even, rename(even)),
  edge('sigma', 'Khác Σ, vẫn tương đương', empty, unary(false,'b')),
  edge('sigma-diff', 'Khác Σ, phản ví dụ dùng ký hiệu riêng', all, unary(true,'b'), ['a']),
  edge('loops', 'Vòng lặp trên hai ký hiệu', machine(['q'], ['a','b'], ['q'], q => q), regexToDfa('(a+b)*')),
  edge('twenty', 'Cặp 20 × 20 trạng thái', cycle(20), cycle(20, [], 'p')),
  edge('coprime', 'Chu trình nguyên tố cùng nhau 19 × 20', cycle(19), cycle(20)),
  edge('dead-collision', 'Tên q_dead đã tồn tại', machine(['q_dead'], ['a'], ['q_dead'], () => undefined), singleton(0)),
  edge('symbols', 'Ký hiệu nhiều ký tự', machine(['q'], ['ab'], ['q'], q => q), machine(['q'], ['ab','cd'], ['q'], (_, a) => a === 'ab' ? 'q' : undefined)),
  invalid('no-q', 'Q rỗng', { ...empty, states: [] }),
  invalid('no-sigma', 'Σ rỗng', { ...empty, alphabet: [] }),
  invalid('no-start', 'q₀ không thuộc Q', { ...empty, startState: 'x' }),
  invalid('no-final', 'F không phải tập con của Q', { ...empty, acceptingStates: ['x'] }),
  invalid('no-target', 'Cạnh trỏ tới trạng thái lạ', { ...empty, transitions: { q0: { a: 'x' } } }),
  invalid('no-source', 'Cạnh xuất phát từ trạng thái lạ', { ...empty, transitions: { x: { a: 'q0' } } }),
  invalid('no-symbol', 'Ký hiệu cạnh ngoài Σ', { ...empty, transitions: { q0: { b: 'q0' } } }),
  invalid('nfa', 'Hai đích trên cùng (q, a)', { states: ['q0','q1'], alphabet: ['a'], startState: 'q0', acceptingStates: [], transitions: [{ from: 'q0', symbol: 'a', to: 'q0' }, { from: 'q0', symbol: 'a', to: 'q1' }] }),
  invalid('epsilon', 'Chuyển ε trong ε-NFA', { ...empty, transitions: { q0: { ε: 'q0' } } }),
  invalid('json-field', 'Thiếu trường JSON bắt buộc', { states: ['q0'] }),
  invalid('dup-state', 'Trùng tên trạng thái', { ...empty, states: ['q0','q0'] }),
  invalid('dup-symbol', 'Trùng ký hiệu Σ', { ...empty, alphabet: ['a','a'] }),
  invalid('blank-state', 'Tên trạng thái rỗng', { ...empty, states: ['q0',''] }),
  invalid('blank-symbol', 'Ký hiệu rỗng', { ...empty, alphabet: ['a',' '] }),
  invalid('array-target', 'Một cạnh có danh sách hai đích', { ...empty, transitions: { q0: { a: ['q0','q1'] } } }),
];
