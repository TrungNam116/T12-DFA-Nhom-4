import { isEpsilon } from '../model/validator';

function readJsonSymbols(text: string): string[] | undefined {
  try {
    const value: unknown = JSON.parse(text);
    if (Array.isArray(value) && value.every(symbol => typeof symbol === 'string')) return value;
  } catch {
    // An opening bracket may be a symbol in the DFA alphabet.
  }
}

/** Convert the input into the sequence of symbols consumed by δ̂. */
export function readTapeWord(source: string, alphabet: readonly string[]): string[] {
  const text = source.trim();
  if (isEpsilon(text)) return [];
  const allowed = new Set(alphabet);
  const explicit = text.startsWith('[') ? readJsonSymbols(text) : undefined;
  if (text.startsWith('[') && !explicit && !alphabet.some(symbol => symbol.startsWith('['))) {
    throw new Error('Dùng dấu ngoặc kép cho từng ký hiệu trong mảng JSON, ví dụ ["ab", "@"].');
  }

  const hasOnlyCharacters = alphabet.every(symbol => [...symbol].length === 1);
  const symbols = explicit ?? text.split(/\s+/u).flatMap(part => {
    if (allowed.has(part)) return [part];
    const characters = [...part];
    return hasOnlyCharacters || characters.every(character => allowed.has(character)) ? characters : [part];
  });
  if (symbols.length > 4000) throw new Error('Băng kiểm chứng hỗ trợ tối đa 4.000 ký hiệu.');
  const foreign = symbols.find(symbol => !allowed.has(symbol));
  if (foreign !== undefined) {
    throw new Error('Ký hiệu “' + foreign + '” không thuộc Σ. Bạn có thể thêm tại Sửa đồ thị → Ký hiệu Σ. Với ký hiệu nhiều ký tự, hãy dùng dấu cách hoặc mảng JSON.');
  }
  return symbols;
}

export function formatTapeInput(word: readonly string[] | null, alphabet: readonly string[]): string {
  if (word === null) return '';
  if (!word.length) return 'ε';
  const compact = alphabet.every(symbol => [...symbol].length === 1)
    && word.every(symbol => [...symbol].length === 1 && !/\s/u.test(symbol))
    && word[0] !== '[';
  return compact ? word.join('') : JSON.stringify(word);
}
