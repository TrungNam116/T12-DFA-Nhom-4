import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { compareDfas } from '../../core/algorithms/compare';
import type { Comparison } from '../../core/algorithms/compare';
import { formatWord } from '../../core/model/dfa';
import type { DFA } from '../../core/model/dfa';
import { categories, samples } from '../../core/samples/fixtures';
import type { Sample } from '../../core/samples/fixtures';
import { grammarToDfa } from '../../core/convert/grammarToDfa';
import type { GrammarInput } from '../../core/convert/grammarToDfa';
import { parseJflap, serializeJflap } from '../../core/io/jflap';
import { normalizePair } from '../../core/model/normalize';
import type { Pair } from '../../core/model/normalize';
import { regexPairToDfas } from '../../core/convert/regexToDfa';
import { simulateTotalDFA } from '../../core/model/simulate';
import { formatTapeInput, readTapeWord } from '../../core/io/tapeInput';
import { parseDfaJson, record, requireDFA } from '../../core/model/validator';
import { AlgorithmView } from './AlgorithmView';
import { EvaluationView } from './EvaluationView';
import { MachineEditor } from '../components/MachineEditor';
import { Icon, usePlayback } from '../components/PlaybackControls';
import { ProductView } from './ProductView';
import { Tape } from '../components/Tape';

const views = ['Thiết kế & so sánh','Đồ thị tích','Đối chứng thuật toán','Kiểm thử & benchmark'];
type Side = 'A' | 'B';
const sides = ['A','B'] as const;
const defaultSample = samples[0];
const grammarFields = [
  ['variables','Tập biến V'], ['terminals','Tập ký hiệu kết thúc T'], ['start','Ký hiệu bắt đầu S'],
] as const;
const grammarExamples: Record<Side, GrammarInput> = {
  A: { variables: 'S, A', terminals: 'a, b', start: 'S', productions: 'S → aA\nA → bA | b' },
  B: { variables: 'S', terminals: 'a, b', start: 'S', productions: 'S → Sb | ab' },
};

function Monogram() {
  return <svg width="43" height="43" aria-hidden="true" viewBox="0 0 43 43" className="monogram">
    <path d="M.5.5h42v42H.5z" fill="none" stroke="currentColor"/>
    <path d="M4 21.5h8m18 0h9m-12-5 5 5-5 5" stroke="currentColor" fill="none"/>
    <circle cx="20" cy="21.5" r="8" fill="none" stroke="currentColor"/>
    <circle cx="20" cy="21.5" r="5" fill="none" stroke="currentColor"/>
    <circle cx="20" cy="21.5" r="1" fill="currentColor"/>
  </svg>;
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Workbench({ visible = true }: { visible?: boolean }) {
  const [tab,setTab] = useState(0);
  const [inputs,setInputs] = useState<Record<Side,unknown>>({ A: defaultSample.left, B: defaultSample.right });
  const [sample,setSample] = useState(defaultSample.id);
  const [sampleKey,setSampleKey] = useState(0);
  const [versions,setVersions] = useState({A:0,B:0});
  const [validDrafts,setValidDrafts] = useState({A:true,B:true});
  const [result,setResult] = useState<Comparison | null>(null);
  const [runKey,setRunKey] = useState(0);
  const [wordText,setWordText] = useState('');
  const [playWord,setPlayWord] = useState<string[] | null>(null);
  const [soloPair,setSoloPair] = useState<Pair | null>(null);
  const [tapeKey,setTapeKey] = useState(0);
  const [notice,setNotice] = useState<{text: string; error: boolean}>();
  const [io,setIo] = useState(false);
  const [ioSide,setIoSide] = useState<Side>('A');
  const [source,setSource] = useState<'regex' | 'grammar'>('regex');
  const [regex,setRegex] = useState({ A: '(aa)*', B: '(aa+aaaa)*' });
  const [grammars,setGrammars] = useState(grammarExamples);
  const [sourceError,setSourceError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);

  function clearRun() {
    setResult(null); setPlayWord(null); setSoloPair(null); setWordText(''); setNotice(undefined);
    setTapeKey(value => value + 1);
  }
  function setMachine(side: Side, data: unknown) {
    setInputs(current => ({ ...current,[side]:data }));
    setSample('custom'); clearRun();
  }
  function load(preset: Sample) {
    setInputs({A: structuredClone(preset.left),B: structuredClone(preset.right)});
    setSample(preset.id); setSampleKey(value => value + 1); setValidDrafts({A:true,B:true}); setTab(0); clearRun();
  }
  function setLayout(side: Side, positions: DFA['positions']) {
    setInputs(current => record(current[side]) ? { ...current,[side]: { ...current[side],positions } } : current);
  }
  function draftStatus(side: Side, valid: boolean) {
    setValidDrafts(current => current[side] === valid ? current : { ...current,[side]:valid });
    if (!valid) clearRun();
  }
  function run() {
    try {
      if (!validDrafts.A || !validDrafts.B) throw new Error('Áp dụng hoặc hủy phần JSON đang chỉnh trước khi kiểm tra.');
      for (const side of sides) {
        const dfa = requireDFA(inputs[side]);
        if (dfa.states.length > 128 || dfa.alphabet.length > 32) throw new Error('DFA ' + side + ' vượt giới hạn tương tác 128 trạng thái hoặc 32 ký hiệu.');
      }
      const comparison = compareDfas(inputs.A,inputs.B);
      setResult(comparison); setRunKey(value => value + 1); setSoloPair(null); setNotice(undefined); setPlayWord(null); setTapeKey(value => value + 1);
      const witness = comparison.bfs.counterexample;
      setWordText(formatTapeInput(witness,comparison.pair.alphabet));
    } catch (error) {
      setResult(null);
      setNotice({text:(error as Error).message,error:true});
    }
  }

  function loadTape(word: string[], pair: Pair) {
    setPlayWord(word); setSoloPair(pair); setTapeKey(value => value + 1); setNotice(undefined);
  }
  function runWord(event: FormEvent) {
    event.preventDefault();
    try {
      if (!validDrafts.A || !validDrafts.B) throw new Error('Áp dụng hoặc hủy phần JSON đang chỉnh trước khi chạy chuỗi.');
      const pair = result?.pair ?? normalizePair(inputs.A,inputs.B);
      loadTape(readTapeWord(wordText,pair.alphabet),pair);
    } catch (error) { setNotice({text:(error as Error).message,error:true}); }
  }
  async function importFile(side: Side, selected: File) {
    try {
      if (selected.size > 1_000_000) throw new Error('Tệp vượt giới hạn 1 MB.');
      const source = (await selected.text()).replace(/^\uFEFF/,'');
      const data = selected.name.toLowerCase().endsWith('.jff') || source.trimStart().startsWith('<') ? parseJflap(source) : parseDfaJson(source);
      setMachine(side,data); setVersions(v => ({ ...v,[side]:v[side]+1 })); setValidDrafts(current => ({ ...current,[side]:true }));
      setTab(0); setIo(false); setNotice({text:'Đã nhập DFA ' + side + ' từ ' + selected.name + '.',error:false});
    } catch (error) { setNotice({text:'DFA ' + side + ' · ' + (error as Error).message,error:true}); }
  }
  function exportFile(side: Side, format: 'jff' | 'json') {
    try {
      const dfa = requireDFA(inputs[side]);
      download('dfa-' + side.toLowerCase() + '.' + format,format === 'jff' ? serializeJflap(dfa) : JSON.stringify(dfa,null,2), format === 'jff' ? 'application/xml' : 'application/json');
    } catch (error) { setNotice({text:(error as Error).message,error:true}); }
  }

  function generate(event: FormEvent) {
    event.preventDefault();
    try {
      const [a,b] = source === 'regex' ? regexPairToDfas(regex.A,regex.B) : sides.map(side => {
        try { return grammarToDfa(grammars[side]); }
        catch (error) { throw new Error('Văn phạm ' + side + ' · ' + (error as Error).message); }
      });
      setInputs({A:a,B:b});
      setSample('custom'); setSampleKey(value => value+1); setValidDrafts({A:true,B:true}); setTab(0); clearRun();
      dialog.current?.close();
    } catch (error) { setSourceError((error as Error).message); }
  }
  function editGrammar(side: Side, field: keyof GrammarInput, value: string) {
    setGrammars(current => ({ ...current, [side]: { ...current[side], [field]: value } }));
    setSourceError('');
  }
  function tabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowRight:(index+1)%4, ArrowLeft:(index+3)%4, Home:0, End:3 }[event.key];
    if (next === undefined) return;
    event.preventDefault(); setTab(next); document.getElementById('view-tab-' + next)?.focus();
  }

  const pair = result?.pair ?? soloPair;
  const witness = result?.bfs.counterexample;
  const equivalent = result?.bfs.isEquivalent;
  const proofSide = witness != null && pair ? simulateTotalDFA(pair.left.dfa,witness).accepted ? 'A' : 'B' : null;
  const verdict = equivalent === undefined ? 'Chưa kiểm tra' : equivalent ? 'Tương đương' : 'Không tương đương';

  return <>
    <a className="skip-link" href="#workspace">Đến bàn làm việc</a>
    <header className="masthead">
      <div className="mast-inner">
        <div className="identity"><a href="#trang-bia" aria-label="Mở trang bìa" title="Trang bìa"><Monogram/></a><div><h2>Bàn làm việc DFA</h2><span>Ngôn ngữ hình thức <b>·</b> Đề tài T12</span></div></div>
        <div className="mast-actions">
          <label className="preset-label"><span>Mẫu DFA</span><select aria-label="Chọn mẫu DFA" value={sample} onChange={event => { const item = samples.find(s => s.id === event.target.value); if (item) load(item); }}>
            <option value="custom">DFA tùy chỉnh</option>{categories.map(category => <optgroup key={category} label={category}>{samples.filter(s => s.category === category).map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</optgroup>)}
          </select></label>
          <button type="button" aria-expanded={io} aria-controls="file-tools" onClick={() => setIo(value => !value)}><Icon kind="import"/> Nhập / xuất</button>
          <button type="button" onClick={() => { setSourceError(''); dialog.current?.showModal(); }}><Icon kind="code"/> Sinh từ RE / văn phạm</button>
          <button type="button" className="solid-button run-button" onClick={run}><Icon kind="check"/> Kiểm tra tương đương</button>
        </div>
      </div>
    </header>
    <main id="workspace" className="workspace">
      {io && <section className="file-tools" id="file-tools" aria-label="Nhập và xuất tệp">
        <label>Máy <select value={ioSide} onChange={event => setIoSide(event.target.value as Side)}><option>A</option><option>B</option></select></label>
        <input ref={file} type="file" accept=".jff,.json" hidden onChange={async event => { const control = event.currentTarget; if (control.files?.[0]) await importFile(ioSide,control.files[0]); control.value = ''; }}/>
        <button type="button" onClick={() => file.current?.click()}>Nhập .jff / JSON</button>
        <button type="button" onClick={() => exportFile(ioSide,'jff')}>Xuất .jff</button>
        <button type="button" onClick={() => exportFile(ioSide,'json')}>Xuất JSON</button>
      </section>}
      <div className="view-tabs" role="tablist" aria-label="Bàn làm việc">{views.map((view,index) =>
        <button key={view} type="button" id={'view-tab-' + index} aria-selected={tab === index} aria-controls="view-panel" role="tab" tabIndex={tab === index ? 0 : -1}
          onKeyDown={event => tabKey(event,index)} onClick={() => setTab(index)}>{view}</button>)}
        <span className="method-label" aria-hidden="true">L(A) △ L(B)</span>
      </div>
      {notice && <div className={`notice ${notice.error ? 'notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}><span>{notice.text}</span><button type="button" aria-label="Đóng thông báo" title="Đóng thông báo" onClick={() => setNotice(undefined)}><Icon kind="close"/></button></div>}
      <div className="view-panel" id="view-panel" role="tabpanel" aria-labelledby={'view-tab-' + tab} tabIndex={0}>
        <div hidden={tab !== 0}>
          <section className={`verdict ${equivalent === undefined ? 'verdict-idle' : equivalent ? 'verdict-ok' : 'verdict-no'}`} aria-label="Kết luận" aria-live="polite">
            <div className="verdict-formula">{equivalent === undefined ? 'L(A) ?= L(B)' : equivalent ? 'L(A) = L(B)' : 'L(A) ≠ L(B)'}</div>
            <div className="verdict-copy"><h2>{verdict}</h2><p>{equivalent === undefined ? 'Chọn mẫu hoặc sửa hai máy rồi kiểm tra.' : equivalent ? 'Không có cặp thuộc F△ đạt tới từ cặp đầu.' : <>Phản ví dụ ngắn nhất <code>{formatWord(witness ?? null)}</code> · <code>w ∈ L({proofSide}) ∖ L({proofSide === 'A' ? 'B' : 'A'})</code></>}</p></div>
            {witness != null && pair && <button type="button" className="proof-button" onClick={() => { setWordText(formatTapeInput(witness,pair.alphabet)); loadTape(witness,pair); }}><Icon kind="play"/> Nạp phản ví dụ lên băng</button>}
            {result && <button type="button" className="verdict-link" onClick={() => setTab(1)}>Xem BFS <Icon kind="right"/></button>}
          </section>
          {pair?.alphabetChanged && <p className="normalization-note"><strong>Chuẩn hóa Σ</strong> · So sánh trên ΣA ∪ ΣB = {'{'}<code>{pair.alphabet.join(', ')}</code>{'}'}. Cạnh thiếu đi vào Dead State.</p>}
          <EditorDesk enabled={visible && tab === 0} tapeKey={tapeKey} inputs={inputs} pair={pair} playWord={playWord} wordText={wordText} setWordText={setWordText} runWord={runWord} sampleKey={sampleKey} versions={versions}
            onChange={setMachine} onLayout={setLayout} onFile={importFile} onExport={exportFile} onDraftValidity={draftStatus}/>
        </div>
        {tab === 1 && <ProductView key={runKey} result={result} onRun={run} visible={visible}/>}
        {tab === 2 && <AlgorithmView key={runKey} result={result} onRun={run}/>}
        <div hidden={tab !== 3}><EvaluationView onLoad={load}/></div>
      </div>
      <footer className="workbench-foot"><span>Phòng thực hành · Ngôn ngữ hình thức</span></footer>
    </main>
    <dialog ref={dialog} className={source === 'grammar' ? 're-dialog grammar-dialog' : 're-dialog'} aria-labelledby="generation-title">
      <form onSubmit={generate}>
        <div className="box-heading"><h2 id="generation-title">Sinh hai DFA</h2><button type="button" aria-label="Đóng" title="Đóng" onClick={() => dialog.current?.close()}><Icon kind="close"/></button></div>
        <div className="dialog-body">
          <label>Nguồn <select autoFocus value={source} onChange={event => {
            setSource(event.target.value === 'grammar' ? 'grammar' : 'regex');
            setSourceError('');
          }}>
            <option value="regex">Biểu thức chính quy (RE)</option><option value="grammar">Văn phạm chính quy</option>
          </select></label>
          {source === 'regex' ? <>
            <p>Dùng <code>+</code> hoặc <code>|</code> cho phép hợp, <code>*</code> cho sao Kleene, <code>ε</code> cho chuỗi rỗng và <code>∅</code> cho tập rỗng.</p>
            {sides.map(side => <label key={side}>Biểu thức {side}<input spellCheck={false} value={regex[side]} onChange={event => setRegex(current => ({ ...current,[side]:event.target.value }))}/></label>)}
          </> : <>
            <p>Nhập <code>G = (V, T, P, S)</code>. Mỗi văn phạm dùng luật tuyến tính trái hoặc tuyến tính phải. Ngăn các luật bằng dòng mới hoặc <code>;</code>, các lựa chọn bằng <code>|</code>. Dùng <code>ε</code> cho chuỗi rỗng.</p>
            <p>Viết <code>S → aA</code> hoặc <code>S -&gt; a A</code>. Tách ký hiệu nhiều ký tự bằng dấu cách. Bọc dấu cú pháp trong ngoặc kép, ví dụ <code>S → "|" A</code> khi <code>"|"</code> thuộc T.</p>
            <div className="grammar-fields">
              {sides.map(side => <fieldset key={side}>
                <legend>Văn phạm {side}</legend>
                {grammarFields.map(([field,label]) => <label key={field}>{label}<input spellCheck={false}
                  value={grammars[side][field]} onChange={event => editGrammar(side,field,event.target.value)}/></label>)}
                <label>Luật sinh P<textarea rows={4} spellCheck={false}
                  value={grammars[side].productions} onChange={event => editGrammar(side,'productions',event.target.value)}/></label>
              </fieldset>)}
            </div>
            <p>Sau khi sinh DFA, ô <strong>Chuỗi w</strong> đọc các ký hiệu kết thúc trong T. Ví dụ điền sẵn nhận <code>ab</code>, <code>abb</code>, <code>abbb</code>, …</p>
          </>}
          {sourceError && <p role="alert" className="status-no">{sourceError}</p>}
          <button type="submit" className="solid-button">Sinh hai DFA</button>
        </div>
      </form>
    </dialog>
  </>;
}

function EditorDesk({ enabled, tapeKey, inputs, pair, playWord, wordText, setWordText, runWord, sampleKey, versions, onChange, onLayout, onFile, onExport, onDraftValidity }: {
  enabled: boolean; tapeKey: number;
  inputs: Record<Side,unknown>; pair: Pair | null; playWord: string[] | null; wordText: string; setWordText: (text:string)=>void; runWord:(event:FormEvent)=>void;
  sampleKey:number; versions:Record<Side,number>; onChange:(side:Side,value:unknown)=>void; onLayout:(side:Side,positions:DFA['positions'])=>void;
  onFile:(side:Side,file:File)=>Promise<void>; onExport:(side:Side,format:'jff'|'json')=>void; onDraftValidity:(side:Side,valid:boolean)=>void;
}) {
  const playback = usePlayback(playWord?.length ?? 0, enabled, tapeKey);
  const runs = pair && playWord ? { A: simulateTotalDFA(pair.left.dfa,playWord), B: simulateTotalDFA(pair.right.dfa,playWord) } : null;
  const alphabet = pair?.alphabet ?? [...new Set(sides.flatMap(side => {
    const input = inputs[side];
    if (!record(input) || !Array.isArray(input.alphabet)) return [];
    return input.alphabet.filter((symbol): symbol is string => typeof symbol === 'string');
  }))].sort();
  return <>
    <div className="machines">
      {sides.map(side => {
        const machine = side === 'A' ? pair?.left : pair?.right;
        return <MachineEditor key={side + '-' + sampleKey + '-' + versions[side]} side={side} input={inputs[side]} normalized={machine} sampleKey={sampleKey}
          simulate={machine && runs ? runs[side] : undefined} step={playback.at} animation={playback.animated}
          onChange={value => onChange(side,value)} onLayout={positions => onLayout(side,positions)} onFile={file => onFile(side,file)}
          onExport={format => onExport(side,format)} onDraftValidity={valid => onDraftValidity(side,valid)}/>;
      })}
    </div>
    <Tape word={playWord} text={wordText} alphabet={alphabet} onText={setWordText} onRun={runWord} playback={playback} runs={runs}/>
  </>;
}
