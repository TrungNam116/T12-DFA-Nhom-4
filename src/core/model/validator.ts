import { dictionary } from './dfa';
import type { DFA, Issue, Point, Validation } from './dfa';

export function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export const isEpsilon = (symbol: string) => ['', 'ε', 'ϵ', 'λ'].includes(symbol.trim());
const identifier = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** Kiểm tra q₀ ∈ Q, F ⊆ Q và δ đơn trị trên Q × Σ. Chuyển thiếu được chuẩn hóa sau. */
export function validateDFA(input: unknown): Validation {
  const issues: Issue[] = [];
  const error = (path: string, message: string) => issues.push({ path, message });
  if (!record(input)) return { ok: false, issues: [{ path: '$', message: 'DFA phải là một đối tượng.' }] };

  function list(field: string, label: string, nonempty = false) {
    const values = inputRecord[field];
    if (!Array.isArray(values)) {
      error(field, label + ' phải là một danh sách.');
      return new Set<string>();
    }
    const result = new Set<string>();
    if (nonempty && values.length === 0) error(field, label + ' không được rỗng.');
    for (const value of values) {
      if (!identifier(value)) error(field, label + ' chứa tên hoặc ký hiệu rỗng.');
      else if (result.has(value)) error(field, label + ' chứa giá trị trùng “' + value + '”.');
      else result.add(value);
    }
    return result;
  }
  const inputRecord = input;
  const states = list('states', 'Tập trạng thái Q', true);
  const alphabet = list('alphabet', 'Bảng chữ cái Σ', true);
  const accepting = list('acceptingStates', 'Tập chấp nhận F');
  const start = input.startState;
  if (!identifier(start) || !states.has(start)) error('startState', 'Trạng thái đầu q₀ phải thuộc Q.');
  for (const state of accepting) if (!states.has(state)) error('acceptingStates', 'Trạng thái chấp nhận “' + state + '” không thuộc Q.');
  for (const symbol of alphabet) if (isEpsilon(symbol)) error('alphabet', 'ε là chuỗi rỗng và không thể là ký hiệu của DFA.');

  const transitions = dictionary<Record<string, string>>();
  for (const state of states) transitions[state] = dictionary<string>();
  const seen = new Set<string>();
  function add(from: unknown, symbol: unknown, to: unknown, path: string) {
    if (typeof symbol === 'string' && isEpsilon(symbol)) {
      error(path, 'Phát hiện chuyển ε. Đây là ε-NFA, không phải DFA.');
      return;
    }
    if (Array.isArray(to) && to.length > 1) {
      error(path, 'Nhiều đích trên cùng (q, a). Đây là NFA, không phải DFA.');
      return;
    }
    if (!identifier(from) || !states.has(from)) error(path, 'Trạng thái nguồn phải thuộc Q.');
    if (!identifier(symbol) || !alphabet.has(symbol)) error(path, 'Ký hiệu chuyển phải thuộc Σ.');
    if (!identifier(to) || !states.has(to)) error(path, 'Trạng thái đích phải thuộc Q.');
    if (typeof from === 'string' && typeof symbol === 'string') {
      const key = JSON.stringify([from, symbol]);
      if (seen.has(key)) error(path, 'Có nhiều chuyển trên cùng (q, a). Bảng δ phải đơn trị, nên đây không phải DFA hợp lệ.');
      seen.add(key);
      if (states.has(from) && alphabet.has(symbol) && typeof to === 'string' && states.has(to)) transitions[from][symbol] = to;
    }
  }
  if (Array.isArray(input.transitions)) {
    input.transitions.forEach((row, index) => {
      const path = 'transitions[' + index + ']';
      if (record(row)) add(row.from, row.symbol, row.to, path);
      else error(path, 'Mỗi chuyển cần có nguồn, ký hiệu và đích.');
    });
  } else if (record(input.transitions)) {
    for (const [from, row] of Object.entries(input.transitions)) {
      if (!states.has(from) || !record(row)) {
        error('transitions.' + from, 'Dòng chuyển phải thuộc một trạng thái trong Q và có dạng bảng.');
        continue;
      }
      for (const [symbol, to] of Object.entries(row)) add(from, symbol, to, 'transitions.' + from + '.' + symbol);
    }
  } else error('transitions', 'Thiếu bảng chuyển δ hợp lệ.');

  const positions = dictionary<Point>();
  if (input.positions !== undefined) {
    if (!record(input.positions)) error('positions', 'Tọa độ phải là một bảng theo trạng thái.');
    else for (const [state, point] of Object.entries(input.positions)) {
      if (!states.has(state) || !record(point) || typeof point.x !== 'number' || typeof point.y !== 'number' || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
        error('positions.' + state, 'Tọa độ cần thuộc trạng thái trong Q và có x, y hữu hạn.');
      } else positions[state] = { x: point.x, y: point.y };
    }
  }
  if (issues.length || typeof start !== 'string') return { ok: false, issues };
  const value: DFA = { states: [...states], alphabet: [...alphabet], acceptingStates: [...accepting], startState: start, transitions };
  if (Object.keys(positions).length) value.positions = positions;
  return { ok: true, value };
}

export function requireDFA(input: unknown): DFA {
  const result = validateDFA(input);
  if (!result.ok) throw new Error(result.issues.map(issue => issue.message).join(' '));
  return result.value;
}

/** Kiểm tra khóa JSON trước khi dùng bảng δ đã giải mã, vì JSON.parse giữ giá trị cuối. */
export function parseDfaJson(source: string): DFA {
  if (source.length > 1_000_000) throw new Error('JSON vượt giới hạn 1 MB ký tự.');
  let input: unknown;
  try { input = JSON.parse(source); } catch { throw new Error('JSON sai cú pháp.'); }
  const stack: Set<string>[] = [];
  const tokens = source.matchAll(/"(?:[^"\\]|\\[\s\S])*"\s*:?|[{}]/g);
  for (const token of tokens) {
    const value = token[0].trimEnd();
    if (value === '{') stack.push(new Set());
    else if (value === '}') stack.pop();
    else if (value.endsWith(':')) {
      const key = JSON.parse(value.slice(0, -1)) as string;
      const fields = stack.at(-1);
      if (fields?.has(key)) throw new Error('Khóa JSON “' + key + '” bị trùng. Với bảng δ, một (q, a) chỉ được có một đích.');
      fields?.add(key);
    }
  }
  if (record(input) && 'schema' in input) {
    if (input.schema !== 't12-dfa/v1') throw new Error('Phiên bản JSON DFA không được hỗ trợ.');
    input = input.dfa;
  }
  return requireDFA(input);
}
