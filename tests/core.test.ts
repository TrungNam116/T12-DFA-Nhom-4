// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { productGraph } from '../src/core/algorithms/productBfs';
import { benchmarkCases } from '../src/core/samples/benchmark';
import { compareDfas } from '../src/core/algorithms/compare';
import { formatWord } from '../src/core/model/dfa';
import { categories, cycle, machine, samples, unary } from '../src/core/samples/fixtures';
import { grammarToDfa } from '../src/core/convert/grammarToDfa';
import { parseJflap, serializeJflap } from '../src/core/io/jflap';
import { normalizePair } from '../src/core/model/normalize';
import { regexPairToDfas, regexToDfa } from '../src/core/convert/regexToDfa';
import { simulateDFA } from '../src/core/model/simulate';
import { formatTapeInput, readTapeWord } from '../src/core/io/tapeInput';
import { parseDfaJson, validateDFA } from '../src/core/model/validator';

for (const category of categories) describe(category, () => {
  for (const sample of samples.filter(s => s.category === category)) it(sample.name, () => {
    if (sample.expected === 'invalid') {
      expect(validateDFA(sample.left).ok).toBe(false);
      expect(() => compareDfas(sample.left, sample.right)).toThrow(/DFA A/);
      return;
    }
    const result = compareDfas(sample.left, sample.right);
    expect(result.results.map(item => item.isEquivalent)).toEqual(Array(3).fill(sample.expected === 'equal'));
    if (sample.witness !== undefined) expect(result.bfs.counterexample).toEqual(sample.witness);
    for (const { counterexample } of result.results) {
      if (counterexample !== null) expect(simulateDFA(sample.left, counterexample).accepted).not.toBe(simulateDFA(sample.right, counterexample).accepted);
    }
  });
});

describe('Ký hiệu trên băng', () => {
  it('đọc chữ có dấu và ký hiệu đặc biệt, báo rõ ký hiệu ngoài Σ', () => {
    expect(readTapeWord('á@✓', ['á', '@', '✓'])).toEqual(['á', '@', '✓']);
    expect(() => readTapeWord('á@', ['á'])).toThrow(/Ký hiệu “@” không thuộc Σ/);
    expect(readTapeWord('λ', ['á'])).toEqual([]);
  });

  it('cho phép dấu ngoặc vuông là ký hiệu, đồng thời đọc được mảng JSON', () => {
    const alphabet = ['[', ']', '1', '#'];
    expect(readTapeWord('[1]#', alphabet)).toEqual(['[', '1', ']', '#']);
    expect(readTapeWord('["[","]"]', alphabet)).toEqual(['[', ']']);
  });

  it('giữ đúng cách tách ký hiệu khi Σ chứa cả a, b và ab', () => {
    const alphabet = ['a', 'b', 'ab', '@'];
    expect(readTapeWord('ab @', alphabet)).toEqual(['ab', '@']);
    expect(readTapeWord('a@', alphabet)).toEqual(['a', '@']);
    expect(readTapeWord(formatTapeInput(['a', 'b'], alphabet), alphabet)).toEqual(['a', 'b']);
  });
});

const jff = (xml: string, type = 'fa') => '<?xml version="1.0"?><structure><type>' + type + '</type><automaton>' + xml + '</automaton></structure>';
const jffStates = '<state id="0" name="a"><x>21</x><y>34</y><initial/></state><state id="1" name="b"><final/></state>';
const arrow = (read: string, to = '1') => '<transition><from>0</from><to>' + to + '</to>' + read + '</transition>';

describe('Nhập, xuất và mô phỏng', () => {
  it('JFLAP lưu tọa độ, ký hiệu XML và bảng chữ cái không dùng', () => {
    const a = { ...unary(true, '&'), alphabet: ['&','b'], positions: { q0: { x: 110.5, y: 38 } } };
    expect(parseJflap(serializeJflap(a))).toEqual(a);
  });
  it('JFLAP nhận đúng hai trạng thái và cạnh', () => {
    const dfa = parseJflap(jff(jffStates + arrow('<read>x</read>')));
    expect(dfa.startState).toBe('a');
    expect(dfa.positions?.a).toEqual({ x: 21, y: 34 });
    expect(simulateDFA(dfa, ['x']).accepted).toBe(true);
  });
  it.each([
    ['sai loại', jff('', 'pda'), /loại fa/],
    ['XML bị cắt', '<structure><type>fa</type>', /XML/],
    ['ε rỗng', jff(jffStates + arrow('<read />')), /ε-NFA/],
    ['ε viết tường minh', jff(jffStates + arrow('<read>ε</read>')), /ε-NFA/],
    ['NFA nhiều cạnh', jff(jffStates + arrow('<read>x</read>') + arrow('<read>x</read>', '0')), /nhiều chuyển/],
    ['ID đích lạ', jff(jffStates + arrow('<read>x</read>', '2')), /ID/],
    ['thiếu trạng thái đầu', jff('<state id="0" name="q"/>'), /trạng thái đầu/],
    ['DTD', '<!DOCTYPE structure [<!ENTITY a "x">]>' + jff(jffStates), /XML/],
  ] as const)('JFLAP từ chối %s', (_label, source, error) => expect(() => parseJflap(source)).toThrow(error));
  it('JSON không ghi đè khóa δ trùng', () => expect(() => parseDfaJson('{"transitions":{"q":{"a":"p","a":"q"}}}')).toThrow(/trùng/));
  it('JSON lỗi cú pháp', () => expect(() => parseDfaJson('{')).toThrow(/cú pháp/));
  it('JSON phiên bản cũ mở được', () => expect(parseDfaJson(JSON.stringify({ schema: 't12-dfa/v1', dfa: unary() }))).toEqual(unary()));
  it('δ xử lý khóa JavaScript đặc biệt như định danh thường', () => {
    const dfa = machine(['__proto__','constructor'], ['__proto__'], ['constructor'], () => 'constructor');
    expect(simulateDFA(dfa, ['__proto__']).accepted).toBe(true);
  });
  it('δ̂ trả từng bước và đi vào Dead State mãi mãi', () => {
    const result = simulateDFA(unary(true), ['b','a']);
    expect(result.status).toBe('REJECTED');
    expect(result.steps).toEqual([
      { step: 1, currentState: 'q0', symbol: 'b', nextState: 'q_dead' },
      { step: 2, currentState: 'q_dead', symbol: 'a', nextState: 'q_dead' },
    ]);
  });
  it('hiển thị phân biệt ε và không có phản ví dụ', () => {
    expect(formatWord([])).toBe('ε');
    expect(formatWord(null)).toBe('—');
  });
});

describe('Thompson và tập con', () => {
  it.each(['', '(a', 'a)', 'a|', '*a', 'a\\'] )('từ chối RE sai %j', source => expect(() => regexToDfa(source)).toThrow());
  it('ưu tiên sao, nối, hợp theo đúng thứ tự', () => {
    const dfa = regexToDfa('a+bc*');
    expect(['a','b','bcc','bc','ab','c',''].map(word => simulateDFA(dfa,[...word]).accepted)).toEqual([true,true,true,true,false,false,false]);
  });
  it('dấu hợp được hỗ trợ như ký hiệu khi có escape', () => expect(simulateDFA(regexToDfa('a\\+'), ['a','+']).accepted).toBe(true));
  it('dùng ký hiệu Unicode theo code point', () => expect(simulateDFA(regexToDfa('𐐀*'), ['𐐀','𐐀']).accepted).toBe(true));
  it('ε và ∅ không thêm ký hiệu vào hợp bảng chữ cái', () => {
    const [a, b] = regexPairToDfas('ε', 'b');
    expect(a.alphabet).toEqual(['b']);
    expect(b.alphabet).toEqual(['b']);
  });
});

describe('Văn phạm chính quy', () => {
  const base = { variables: '{S, A}', terminals: '{a, b}', start: 'S' };

  it('so sánh ví dụ Chương 4 với dạng tuyến tính trái tương đương', () => {
    const right = grammarToDfa({ ...base, productions: 'S→aA; A→bA | b' });
    const left = grammarToDfa({ ...base, productions: 'S -> Sb | ab' });
    expect(compareDfas(right, left).bfs.isEquivalent).toBe(true);
    expect(['', 'a', 'ab', 'abb', 'abbb', 'ba'].map(word => simulateDFA(left, [...word]).accepted))
      .toEqual([false, false, true, true, true, false]);
  });

  it.each([
    {
      variables: 'S, A, B, C, D', terminals: 'a, b, c', start: 'S',
      productions: 'S→aB | aC; B→aA; C→bD; D→bC | bA; A→cA | c',
      yes: ['aac', 'abbc', 'aacc'], no: ['', 'aab', 'abc'],
    },
    {
      variables: 'S, A, B, C, D, E', terminals: '0, 1', start: 'S',
      productions: 'S→ε | 1A; B→0C | 0D | 1D; A→1B | 0D; D→0E | 1E; C→1B | 0A | 1; E→1A | 0B | 1',
      yes: ['', '1101', '1001'], no: ['1', '0', '11'],
    },
  ])('giải Bài 5 Chương 3 trên bảng chữ cái $terminals', ({ yes, no, ...input }) => {
    const dfa = grammarToDfa(input);
    for (const word of yes) expect(simulateDFA(dfa, [...word]).accepted, word).toBe(true);
    for (const word of no) expect(simulateDFA(dfa, [...word]).accepted, word).toBe(false);
  });

  it('đọc ký hiệu nhiều ký tự, các dấu cú pháp và luật dây chuyền từ biến bắt đầu tùy chọn', () => {
    const dfa = grammarToDfa({
      variables: 'BắtĐầu, Tiếp', terminals: '^, id, "|", "->", $, "unused"', start: 'BắtĐầu',
      productions: 'BắtĐầu → Tiếp | ε\nTiếp → ^ id "|" "->" $',
    });
    expect(dfa.alphabet).toContain('unused');
    expect(simulateDFA(dfa, readTapeWord('^ id | -> $', dfa.alphabet)).accepted).toBe(true);
    expect(simulateDFA(dfa, []).accepted).toBe(true);
    expect(simulateDFA(dfa, ['id']).accepted).toBe(false);
  });

  it.each([
    [{ productions: 'S → aAb' }, /một biến ở một đầu/],
    [{ productions: 'S → AA' }, /một biến ở một đầu/],
    [{ productions: 'S → aA\nA → Sb' }, /Dòng 2.*cùng tuyến tính/],
    [{ productions: 'S → c' }, /Dòng 1.*chưa khai báo/],
    [{ productions: 'S → a |' }, /Thiếu vế phải/],
    [{ start: 'B' }, /Ký hiệu bắt đầu S phải thuộc/],
    [{ terminals: 'a, S' }, /Hai tập phải rời nhau/],
  ])('báo lỗi nhập %j', (overrides, message) => {
    expect(() => grammarToDfa({ ...base, productions: 'S → aA\nA → b', ...overrides })).toThrow(message);
  });
});

describe('Truy vết và cấu trúc', () => {
  it('sinh đúng một q_dead mới và giữ trạng thái không đạt tới', () => {
    const a = { ...unary(), states: ['q0','q_dead'], acceptingStates: ['q_dead'] };
    const pair = normalizePair(a, unary(false,'b'));
    expect(pair.alphabetChanged).toBe(true);
    expect(pair.left.deadState).toBe('q_dead_1');
    expect(pair.left.unreachable).toEqual(['q_dead']);
    expect(pair.left.dfa.transitions.q_dead_1).toEqual({ a: 'q_dead_1', b: 'q_dead_1' });
  });
  it('đồ thị tích đầy đủ và đạt tới khác nhau trên hai vòng đồng độ dài', () => {
    const pair = normalizePair(cycle(4), cycle(4));
    expect(productGraph(pair, true).nodes).toHaveLength(16);
    expect(productGraph(pair, false).nodes).toHaveLength(4);
  });
  it('benchmark tích đạt đủ 80×79; Union-Find chỉ gộp ≤ 158 lần', () => {
    const { left, right } = benchmarkCases(80)[2];
    const run = compareDfas(left,right,false);
    expect(run.bfs.metrics.statesVisited).toBe(6320);
    expect(run.union.trace.unions).toBeLessThanOrEqual(158);
  });
  it('tái dựng bảng phân biệt theo vòng', () => {
    const result = compareDfas(cycle(3,[0]), cycle(4,[0]));
    expect(result.table.counterexample).toEqual(['a','a','a']);
    expect(result.table.trace.lower[3][0]?.round).toBe(3);
  });
});

let seed = 20261119;
const rand = (n: number) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor(seed / 4294967296 * n);
};
function randomMachine(size: number, partial: boolean, alphabet = ['a','b','c']) {
  const states = Array.from({ length: size }, (_, i) => 'q' + i);
  const accepting = states.filter(() => rand(2) === 1);
  return machine(states, alphabet, accepting, () => partial && rand(4) === 0 ? undefined : states[rand(size)]);
}

describe('Đối chứng seed 20261119', () => {
  for (let i = 0; i < 200; i++) it('cặp ngẫu nhiên ' + (i + 1), () => {
    const left = randomMachine(2 + rand(14), i % 2 === 0);
    const right = i % 5 === 0 ? structuredClone(left) : randomMachine(2 + rand(14), i % 3 === 0, i % 7 === 0 ? ['b','d'] : undefined);
    const { results, bfs } = compareDfas(left, right);
    for (const candidate of results) {
      expect(candidate.isEquivalent).toBe(bfs.isEquivalent);
      if (candidate.counterexample !== null) {
        expect(simulateDFA(left,candidate.counterexample).accepted).not.toBe(simulateDFA(right,candidate.counterexample).accepted);
        expect(bfs.counterexample!.length).toBeLessThanOrEqual(candidate.counterexample.length);
      }
    }
  });
});
