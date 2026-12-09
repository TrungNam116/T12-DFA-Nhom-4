import { dictionary } from '../model/dfa';
import type { DFA, Point, Transition } from '../model/dfa';
import { isEpsilon, requireDFA } from '../model/validator';

interface Element { name: string; attrs: Record<string, string>; children: Element[]; text: string }

function decode(text: string): string {
  if (text.replace(/&(?:amp|lt|gt|quot|apos|#x[\da-f]+|#\d+);/gi, '').includes('&')) throw new Error('Thực thể XML không hợp lệ.');
  return text.replace(/&([^;]+);/g, (_, entity: string) => {
    const special: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    if (Object.hasOwn(special, entity)) return special[entity];
    if (!/^#(?:x[\da-f]+|\d+)$/i.test(entity)) throw new Error('Thực thể XML không hợp lệ.');
    const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    if (code > 0x10ffff || (code < 32 && ![9, 10, 13].includes(code)) || (code >= 0xd800 && code <= 0xdfff)) throw new Error('Mã ký tự XML không hợp lệ.');
    return String.fromCodePoint(code);
  });
}

function xmlTree(source: string): Element {
  if (source.length > 1_000_000) throw new Error('Tệp JFLAP vượt giới hạn 1 MB ký tự.');
  const root: Element = { name: '', attrs: dictionary(), children: [], text: '' };
  const stack = [root];
  const tokens = /<!--[\s\S]*?-->|<\?xml\s[^<>]*\?>|<\/?[\w:-]+(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/gy;
  let offset = 0;
  while (offset < source.length) {
    const token = tokens.exec(source)?.[0];
    if (token === undefined) throw new Error('XML JFLAP sai cú pháp hoặc chứa khai báo không được hỗ trợ.');
    offset = tokens.lastIndex;
    const parent = stack.at(-1)!;
    if (token.startsWith('<!--') || token.startsWith('<?xml')) continue;
    if (token.startsWith('</')) {
      if (stack.length === 1 || token.slice(2, -1).trim() !== parent.name) throw new Error('Thẻ đóng XML không khớp.');
      stack.pop();
    } else if (token.startsWith('<')) {
      const [, name, raw] = /^<([\w:-]+)([\s\S]*?)\/?\s*>$/.exec(token)!;
      const node: Element = { name, attrs: dictionary(), children: [], text: '' };
      const attr = /\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gy;
      let rest = 0;
      while (raw.slice(rest).trim()) {
        const match = attr.exec(raw);
        if (!match || Object.hasOwn(node.attrs, match[1])) throw new Error('Thuộc tính XML không hợp lệ.');
        node.attrs[match[1]] = decode(match[2] ?? match[3]);
        rest = attr.lastIndex;
      }
      parent.children.push(node);
      if (!/\/\s*>$/.test(token)) stack.push(node);
    } else parent.text += decode(token);
  }
  if (stack.length !== 1 || root.children.length !== 1 || root.text.trim()) throw new Error('XML cần đúng một phần tử gốc.');
  return root.children[0];
}

function one(parent: Element, name: string, required = false): Element | undefined {
  const nodes = parent.children.filter(child => child.name === name);
  if (nodes.length > 1 || (required && nodes.length !== 1)) throw new Error('XML cần đúng một thẻ <' + name + '> ở vị trí này.');
  return nodes[0];
}

function content(element: Element | undefined): string | undefined {
  if (element?.children.length) throw new Error('Thẻ <' + element.name + '> phải chứa văn bản.');
  return element?.text;
}

/** JFLAP FA ánh xạ ID sang Q, <initial/> sang q₀, <final/> sang F và <transition> sang δ. */
export function parseJflap(source: string, unusedAlphabet = ['a']): DFA {
  const root = xmlTree(source);
  if (root.name !== 'structure' || content(one(root, 'type'))?.trim() !== 'fa') throw new Error('Tệp JFLAP phải có loại fa trong <structure>.');
  const machine = one(root, 'automaton', true)!;
  if (machine.children.some(child => !['state', 'transition', 'note'].includes(child.name))) throw new Error('Phần automaton có loại phần tử không được hỗ trợ.');
  const nameById = new Map<string, string>();
  const positions = dictionary<Point>();
  const starts: string[] = [];
  const finals: string[] = [];
  for (const state of machine.children.filter(child => child.name === 'state')) {
    const id = state.attrs.id;
    if (!id || nameById.has(id)) throw new Error('ID trạng thái JFLAP rỗng hoặc bị trùng.');
    const name = state.attrs.name ?? ('q' + id);
    nameById.set(id, name);
    if (one(state, 'initial')) starts.push(name);
    if (one(state, 'final')) finals.push(name);
    const x = content(one(state, 'x'))?.trim();
    const y = content(one(state, 'y'))?.trim();
    if (x || y) {
      if (!x || !y || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) throw new Error('Tọa độ JFLAP không hợp lệ.');
      positions[name] = { x: Number(x), y: Number(y) };
    }
  }
  if (starts.length !== 1) throw new Error('DFA JFLAP phải có đúng một trạng thái đầu.');
  const rows: Transition[] = [];
  const alphabet = new Set<string>();
  const comment = source.match(/<!-- T12-alphabet:([\da-f]+) -->/i)?.[1];
  if (comment && comment.length % 2 === 0) {
    const json = comment.match(/.{2}/g)!.map(byte => String.fromCharCode(parseInt(byte, 16))).join('');
    const declared: unknown = JSON.parse(decodeURIComponent(json));
    if (!Array.isArray(declared) || !declared.every(symbol => typeof symbol === 'string')) throw new Error('Bảng chữ cái JFLAP T12 không hợp lệ.');
    for (const symbol of declared) alphabet.add(symbol);
  }
  for (const transition of machine.children.filter(child => child.name === 'transition')) {
    const from = nameById.get(content(one(transition, 'from', true))!.trim());
    const to = nameById.get(content(one(transition, 'to', true))!.trim());
    const symbol = content(one(transition, 'read', true))!;
    if (from === undefined || to === undefined) throw new Error('Cạnh JFLAP trỏ tới ID trạng thái chưa khai báo.');
    if (isEpsilon(symbol)) throw new Error('Phát hiện chuyển ε trong JFLAP. Đây là ε-NFA, không phải DFA.');
    alphabet.add(symbol);
    rows.push({ from, to, symbol });
  }
  return requireDFA({ states: [...nameById.values()], alphabet: alphabet.size ? [...alphabet] : unusedAlphabet, startState: starts[0], acceptingStates: finals, transitions: rows, positions });
}

const encode = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);

export function serializeJflap(input: unknown): string {
  const dfa = requireDFA(input);
  const alphabet = [...encodeURIComponent(JSON.stringify(dfa.alphabet))].map(char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  const ids = new Map(dfa.states.map((state, i) => [state, i]));
  const states = dfa.states.map((name, i) => {
    const point = dfa.positions?.[name] ?? { x: 80 + (i % 5) * 125, y: 80 + Math.floor(i / 5) * 115 };
    return '    <state id="' + i + '" name="' + encode(name) + '"><x>' + point.x + '</x><y>' + point.y + '</y>' + (name === dfa.startState ? '<initial/>' : '') + (dfa.acceptingStates.includes(name) ? '<final/>' : '') + '</state>';
  });
  const transitions = dfa.states.flatMap(from => Object.entries(dfa.transitions[from]).map(([symbol, to]) =>
    '    <transition><from>' + ids.get(from) + '</from><to>' + ids.get(to) + '</to><read>' + encode(symbol) + '</read></transition>'));
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<structure>', '  <type>fa</type>', '  <!-- T12-alphabet:' + alphabet + ' -->', '  <automaton>', ...states, ...transitions, '  </automaton>', '</structure>'].join('\n');
}
