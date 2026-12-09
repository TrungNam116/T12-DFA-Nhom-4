import { determinize } from './determinize';
import type { Edge } from './determinize';
import { isEpsilon } from '../model/validator';

export interface GrammarInput {
  variables: string;
  terminals: string;
  start: string;
  productions: string;
}

type Direction = 'left' | 'right';
interface Production {
  from: string;
  variable: string | undefined;
  word: string[];
}

const alternatives = new Set(['|', '∣', '⏐']);

function decode(token: string): string {
  if (!token.startsWith('"')) return token;
  try {
    return JSON.parse(token) as string;
  } catch {
    throw new Error('Ký hiệu trong ngoặc kép sai cú pháp.');
  }
}

function symbolSet(source: string, name: string): Set<string> {
  const text = source.trim();
  const content = text.startsWith('{') && text.endsWith('}') ? text.slice(1, -1) : text;
  const symbols = new Set<string>();
  for (const token of content.match(/"(?:\\.|[^"\\])*"|[^",\s]+|"/gu) ?? []) {
    const symbol = decode(token);
    if (isEpsilon(symbol)) throw new Error(name + ' không được chứa ε hay ký hiệu rỗng.');
    if (symbols.has(symbol)) throw new Error(name + ' chứa ký hiệu trùng “' + symbol + '”.');
    symbols.add(symbol);
  }
  if (!symbols.size) throw new Error(name + ' cần ít nhất một ký hiệu.');
  return symbols;
}

/** G → ε-NFA cho văn phạm cùng chiều tuyến tính → DFA. */
export function grammarToDfa(input: GrammarInput) {
  if (Object.values(input).join('').length > 6000) throw new Error('Văn phạm vượt giới hạn 6.000 ký tự.');
  const variables = symbolSet(input.variables, 'Tập biến V');
  const terminals = symbolSet(input.terminals, 'Tập ký hiệu kết thúc T');
  if (terminals.size > 32) throw new Error('Tập ký hiệu kết thúc T vượt giới hạn 32 ký hiệu.');
  for (const symbol of variables) {
    if (terminals.has(symbol)) throw new Error('V và T cùng chứa “' + symbol + '”. Hai tập phải rời nhau.');
  }
  const start = decode(input.start.trim());
  if (!variables.has(start)) throw new Error('Ký hiệu bắt đầu S phải thuộc tập biến V.');

  const declared = new Set([...variables, ...terminals]);
  const productions: Production[] = [];
  let direction: Direction | undefined;

  function addRules(tokens: string[], lineNumber: number) {
    const fail = (message: string): never => { throw new Error('Dòng ' + lineNumber + ' · ' + message); };
    const [left, arrow, ...right] = tokens;
    if (arrow !== '→' && arrow !== '->') fail('Dùng dạng A → w hoặc A -> w.');
    const from = decode(left);
    if (!variables.has(from)) fail('Vế trái phải là một biến đã khai báo trong V.');
    const branches: string[][] = [[]];
    for (const token of right) {
      if (alternatives.has(token)) branches.push([]);
      else branches[branches.length - 1].push(token);
    }

    for (const branch of branches) {
      if (!branch.length) fail('Thiếu vế phải. Dùng ε để sinh chuỗi rỗng.');
      if (branch.length === 1 && isEpsilon(branch[0])) {
        productions.push({ from, variable: undefined, word: [] });
        continue;
      }
      const word = branch.flatMap(token => {
        const symbol = decode(token);
        if (declared.has(symbol)) return [symbol];
        const characters = [...symbol];
        if (!token.startsWith('"') && characters.length > 1 && characters.every(char => declared.has(char))) {
          return characters;
        }
        return fail('Ký hiệu “' + symbol + '” chưa khai báo trong V hoặc T. Tách các ký hiệu nhiều ký tự bằng dấu cách.');
      });
      const indices = word.flatMap((symbol, index) => variables.has(symbol) ? [index] : []);
      const [position] = indices;
      if (indices.length > 1 || (position !== undefined && position !== 0 && position !== word.length - 1)) {
        fail('Văn phạm chính quy chỉ cho phép tối đa một biến ở một đầu vế phải.');
      }
      const variable = position === undefined ? undefined : word.splice(position, 1)[0];
      if (variable !== undefined && word.length) {
        const side = position === 0 ? 'left' : 'right';
        if (direction && direction !== side) fail('Các luật sinh phải cùng tuyến tính trái hoặc cùng tuyến tính phải.');
        direction = side;
      }
      productions.push({ from, variable, word });
    }
  }

  for (const [index, line] of input.productions.split(/\r?\n/u).entries()) {
    const tokens = line.match(/"(?:\\.|[^"\\])*"|->|[→|∣⏐;"]|(?:(?!->)[^\s"→|∣⏐;])+/gu) ?? [];
    let rule: string[] = [];
    for (const token of [...tokens, ';']) {
      if (token === ';') {
        if (rule.length) addRules(rule, index + 1);
        rule = [];
      } else rule.push(token);
    }
  }

  const ids = new Map([...variables].map((symbol, index) => [symbol, index]));
  const graph: Edge[][] = Array.from({ length: variables.size + 1 }, () => []);
  const boundary = variables.size;
  const startId = ids.get(start)!;
  for (const { from, variable, word } of productions) {
    const origin = ids.get(from)!;
    const other = variable === undefined ? boundary : ids.get(variable)!;
    // Với X → Yw, đường đi từ Y sang X giữ nguyên thứ tự đọc của w.
    let state = direction === 'left' ? other : origin;
    const end = direction === 'left' ? origin : other;
    if (!word.length) graph[state].push({ symbol: null, to: end });
    for (const [index, symbol] of word.entries()) {
      const next = index === word.length - 1 ? end : graph.push([]) - 1;
      graph[state].push({ symbol, to: next });
      state = next;
    }
  }

  return direction === 'left'
    ? determinize(graph, boundary, startId, terminals)
    : determinize(graph, startId, boundary, terminals);
}
