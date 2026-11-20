import { dictionary } from './dfa';
import type { DFA } from './dfa';
import { requireDFA } from './validator';

type Ast =
  | { kind: 'literal'; symbol: string }
  | { kind: 'epsilon' | 'empty' }
  | { kind: 'star'; child: Ast }
  | { kind: 'concat' | 'union'; children: Ast[] };

type Token = { symbol: string; literal: boolean };
const operators = new Set(['(', ')', '|', '+', '*', 'ε', '∅']);

function parseRegex(source: string): Ast {
  const tokens: Token[] = [];
  const chars = [...source];
  if (chars.length > 500) throw new Error('Biểu thức vượt giới hạn 500 ký tự.');
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (char === '\\') {
      const symbol = chars[++i];
      if (!symbol || /\s/u.test(symbol) || ['ε', 'ϵ', 'λ'].includes(symbol)) throw new Error('Ký hiệu thoát không hợp lệ.');
      tokens.push({ symbol, literal: true });
    } else if (!/\s/u.test(char)) tokens.push({ symbol: char, literal: !operators.has(char) });
  }
  let index = 0;
  const at = (...symbols: string[]) => tokens[index] && !tokens[index].literal && symbols.includes(tokens[index].symbol);
  function union(): Ast {
    const children = [concat()];
    while (at('|', '+')) { index++; children.push(concat()); }
    return children.length === 1 ? children[0] : { kind: 'union', children };
  }
  function concat(): Ast {
    const children: Ast[] = [];
    while (tokens[index] && !at(')', '|', '+')) {
      const token = tokens[index++];
      let expression: Ast;
      if (token.literal) expression = { kind: 'literal', symbol: token.symbol };
      else if (token.symbol === 'ε') expression = { kind: 'epsilon' };
      else if (token.symbol === '∅') expression = { kind: 'empty' };
      else if (token.symbol === '(') {
        expression = union();
        if (!at(')')) throw new Error('Thiếu dấu đóng ngoặc ).');
        index++;
      } else throw new Error('Dấu * cần đứng sau một biểu thức.');
      while (at('*')) { index++; expression = { kind: 'star', child: expression }; }
      children.push(expression);
    }
    if (!children.length) throw new Error('Thiếu biểu thức. Dùng ε cho chuỗi rỗng hoặc ∅ cho ngôn ngữ rỗng.');
    return children.length === 1 ? children[0] : { kind: 'concat', children };
  }
  const ast = union();
  if (index !== tokens.length) throw new Error('Dấu ngoặc không cân bằng.');
  return ast;
}

interface Edge { symbol: string | null; to: number }
interface Fragment { start: number; end: number }

function buildDfa(ast: Ast, extraAlphabet: readonly string[]): DFA {
  const alphabet = new Set(extraAlphabet);
  const graph: Edge[][] = [];
  const newState = () => graph.push([]) - 1;
  const link = (from: number, to: number, symbol: string | null = null) => graph[from].push({ to, symbol });
  function compile(node: Ast): Fragment {
    const start = newState();
    const end = newState();
    switch (node.kind) {
      case 'literal':
        alphabet.add(node.symbol);
        link(start, end, node.symbol);
        break;
      case 'epsilon': link(start, end); break;
      case 'empty': break;
      case 'star': {
        const child = compile(node.child);
        link(start, end);
        link(start, child.start);
        link(child.end, child.start);
        link(child.end, end);
        break;
      }
      case 'concat': {
        let tail = start;
        for (const member of node.children) {
          const child = compile(member);
          link(tail, child.start);
          tail = child.end;
        }
        link(tail, end);
        break;
      }
      case 'union':
        for (const member of node.children) {
          const child = compile(member);
          link(start, child.start);
          link(child.end, end);
        }
        break;
    }
    return { start, end };
  }
  const { start, end } = compile(ast);
  if (!alphabet.size) alphabet.add('a');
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

/** RE → AST → ε-NFA Thompson → DFA theo ε-closure và tập con đạt tới. */
export function regexToDfa(source: string, extraAlphabet: readonly string[] = []): DFA {
  return buildDfa(parseRegex(source), extraAlphabet);
}

/** Các hằng ε và ∅ không tự thêm ký hiệu vào Σ của cặp RE. */
export function regexPairToDfas(sourceA: string, sourceB: string): [DFA, DFA] {
  const a = parseRegex(sourceA);
  const b = parseRegex(sourceB);
  const alphabet = new Set<string>();
  function collect(node: Ast) {
    if (node.kind === 'literal') alphabet.add(node.symbol);
    else if (node.kind === 'star') collect(node.child);
    else if (node.kind === 'concat' || node.kind === 'union') node.children.forEach(collect);
  }
  collect(a); collect(b);
  const symbols = [...alphabet];
  return [buildDfa(a,symbols),buildDfa(b,symbols)];
}
