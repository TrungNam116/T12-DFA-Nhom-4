import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { GraphCanvas, dfaDiagram } from '../components/canvas/GraphCanvas';
import { target } from '../../core/model/dfa';
import type { DFA, Point } from '../../core/model/dfa';
import type { Machine } from '../../core/model/normalize';
import { simulateTotalDFA } from '../../core/model/simulate';
import { isEpsilon, parseDfaJson, validateDFA } from '../../core/model/validator';
import { Icon } from '../components/PlaybackControls';

type View = 'graph' | 'table' | 'code';
const viewOptions = [['graph','Đồ thị'], ['table','Bảng chuyển'], ['code','JSON / JFLAP']] as const;
const initialInput: DFA = { states: [], alphabet: ['a'], startState: '', acceptingStates: [], transitions: {} };
type Simulation = ReturnType<typeof simulateTotalDFA>;
type Connection = { from: string; to: string; symbols: string[] };

function transition(dfa: DFA, from: string, symbol: string, to: string) {
  const row = Object.fromEntries([...Object.entries(dfa.transitions[from] ?? {}).filter(([s]) => s !== symbol), ...(to ? [[symbol,to]] : [])]);
  return { ...dfa, transitions: { ...dfa.transitions, [from]: row } };
}

function formatStates(states: string[]) {
  const list = states.join(', ');
  return list.startsWith('[') || (list.startsWith('{') && list.endsWith('}'))
    || states.some(state => state !== state.trim() || /[,\r\n]/u.test(state))
    ? JSON.stringify(states) : list;
}

export function MachineEditor({ side, input, normalized, sampleKey, simulate, step, animation, onChange, onLayout, onFile, onExport, onDraftValidity }: {
  side: 'A' | 'B';
  input: unknown;
  normalized?: Machine;
  sampleKey: number;
  simulate?: Simulation;
  step: number;
  animation: boolean;
  onChange: (value: unknown) => void;
  onLayout: (positions: DFA['positions']) => void;
  onFile: (file: File) => Promise<void>;
  onExport: (format: 'jff' | 'json') => void;
  onDraftValidity: (valid: boolean) => void;
}) {
  const ink = side.toLowerCase() as 'a' | 'b';
  const validation = useMemo(() => validateDFA(input), [input]);
  const dfa = validation.ok ? validation.value : initialInput;
  const [view, setView] = useState<View>(validation.ok ? 'graph' : 'code');
  const [selected, setSelected] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [stateDraft, setStateDraft] = useState<{ text: string; error?: string }>();
  const stateHintId = useId();
  const [connection, setConnection] = useState<Connection>();
  const previousClick = useRef<{ destination: string; source?: string }>(undefined);
  const [expanded, setExpanded] = useState(false);
  const graphDialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [draft, setDraft] = useState<string>();
  const [draftError, setDraftError] = useState('');
  const focused = selected && dfa.states.includes(selected) ? selected : undefined;
  const graphDfa = normalized ? { ...normalized.dfa, positions: dfa.positions } : dfa;
  const graph = dfaDiagram(graphDfa, normalized?.deadState, normalized?.unreachable);
  const reading = simulate?.steps[step - 1];
  const current = simulate ? reading?.nextState ?? graphDfa.startState : undefined;
  const activeEdge = reading ? { from: reading.currentState, to: reading.nextState, symbol: reading.symbol } : undefined;
  const alphabet = dfa.alphabet;
  useEffect(() => {
    const dialog = graphDialog.current;
    if (expanded && dialog && !dialog.open) dialog.showModal();
  }, [expanded]);

  function update(next: DFA) {
    setDraft(undefined); setDraftError(''); setStateDraft(undefined); setConnection(undefined); onDraftValidity(true); onChange(next);
  }

  function addState() {
    let count = dfa.states.length;
    let next = name.trim() || 'q' + count;
    if (!name.trim()) while (dfa.states.includes(next)) next = 'q' + ++count;
    if (dfa.states.includes(next)) { setDraftError('Tên trạng thái đã tồn tại.'); return; }
    update({ ...dfa, states: [...dfa.states,next], startState: dfa.startState || next });
    setSelected(next); setName('');
  }

  function addSymbol(event: React.FormEvent) {
    event.preventDefault();
    const next = symbol.trim();
    if (!next || isEpsilon(next) || alphabet.includes(next)) {
      setDraftError('Ký hiệu phải khác ε, không rỗng và chưa có trong Σ.');
      return;
    }
    update({ ...dfa, alphabet: [...alphabet,next] });
    setSymbol('');
  }

  function toggleFinal(q: string) {
    update({ ...dfa, acceptingStates: dfa.acceptingStates.includes(q) ? dfa.acceptingStates.filter(item => item !== q) : [...dfa.acceptingStates,q] });
  }

  function replaceStates(states: string[]) {
    const keep = new Set(states);
    const transitions = Object.fromEntries(Object.entries(dfa.transitions)
      .filter(([from]) => keep.has(from))
      .map(([from,row]) => [from,Object.fromEntries(Object.entries(row).filter(([,to]) => keep.has(to)))]));
    const positions = dfa.positions ? Object.fromEntries(Object.entries(dfa.positions).filter(([id]) => keep.has(id))) : undefined;
    update({
      ...dfa, states, transitions, positions,
      acceptingStates: dfa.acceptingStates.filter(state => keep.has(state)),
      startState: keep.has(dfa.startState) ? dfa.startState : states[0],
    });
    if (focused && !keep.has(focused)) setSelected(undefined);
    previousClick.current = undefined;
  }

  function applyStates(event: React.FormEvent) {
    event.preventDefault();
    if (!stateDraft) return;
    const text = stateDraft.text.trim();
    try {
      let states: string[];
      if (text.startsWith('[')) {
        let parsed: unknown;
        try { parsed = JSON.parse(text); }
        catch { throw new Error('Danh sách JSON sai cú pháp. Ví dụ ["q0", "q1"].'); }
        if (!Array.isArray(parsed) || !parsed.every(item => typeof item === 'string' && item.trim())) {
          throw new Error('Mỗi phần tử của Q phải là tên trạng thái không rỗng.');
        }
        states = parsed;
      } else {
        const list = text.startsWith('{') && text.endsWith('}') ? text.slice(1,-1) : text;
        states = list.split(/[,\r\n]/u).map(state => state.trim()).filter(Boolean);
      }
      if (!states.length) throw new Error('Q cần ít nhất một trạng thái.');
      if (new Set(states).size !== states.length) throw new Error('Q có tên trạng thái trùng.');
      if (states.length > 128) throw new Error('Q vượt giới hạn 128 trạng thái.');
      replaceStates(states);
    } catch (error) {
      setStateDraft({ text: stateDraft.text, error: (error as Error).message });
    }
  }

  function deleteState(q: string) {
    if (dfa.states.length === 1) { setDraftError('DFA cần ít nhất một trạng thái.'); return; }
    replaceStates(dfa.states.filter(item => item !== q));
  }

  function select(q: string) {
    previousClick.current = { destination: q, source: focused };
    setConnection(undefined);
    setSelected(q);
  }

  function startConnection(to: string, trigger: 'pointer' | 'keyboard') {
    const previous = previousClick.current;
    const from = trigger === 'pointer' && previous?.destination === to ? previous.source ?? focused : focused;
    if (!from || !dfa.states.includes(from)) return;
    setSelected(from);
    setConnection({ from, to, symbols: [] });
  }

  function commitConnection(event: React.FormEvent) {
    event.preventDefault();
    if (!connection?.symbols.length) return;
    const { from, to, symbols } = connection;
    const row = { ...dfa.transitions[from], ...Object.fromEntries(symbols.map(a => [a, to])) };
    update({ ...dfa, transitions: { ...dfa.transitions, [from]: row } });
  }

  function move(id: string, point: Point) {
    onLayout({ ...dfa.positions, [id]: point });
  }

  function editDraft(text: string) {
    setDraft(text);
    try { parseDfaJson(text); setDraftError(''); }
    catch (error) { setDraftError((error as Error).message); }
    onDraftValidity(false);
  }

  function applyDraft() {
    try { update(parseDfaJson(draft ?? JSON.stringify(input))); }
    catch (error) { setDraftError((error as Error).message); }
  }

  const graphEditor = <div className="graph-editor-panel">
    <GraphCanvas key={layoutVersion} label={'Đồ thị DFA ' + side} {...graph} accent={ink} active={current} activeEdge={activeEdge} animateTravel={animation}
      movable={new Set(dfa.states)} selected={focused} destination={connection?.to} onSelect={select} onMove={move} onConnect={startConnection}/>
    <div className="graph-toolbar">
      <button type="button" onClick={addState} disabled={!validation.ok}><Icon kind="plus"/> Trạng thái</button>
      <button type="button" onClick={() => setEditing(value => !value)} aria-expanded={editing} disabled={!validation.ok}>Sửa đồ thị</button>
      <button type="button" onClick={() => { onLayout(undefined); setLayoutVersion(value => value + 1); }} disabled={!validation.ok}>Tự bố trí</button>
      <span className="graph-hint">{focused ? <>Nguồn <code>{focused}</code> · Bấm đúp đích để nối</> : 'Bấm một trạng thái để chọn nguồn'}</span>
    </div>
    {connection && <form className="connection-picker" onSubmit={commitConnection}>
      <fieldset>
        <legend>Ký hiệu cho cạnh <code>{connection.from} → {connection.to}</code></legend>
        <div className="connection-options">{alphabet.map(a => {
          const prior = target(dfa, connection.from, a);
          return <label className="connection-option" key={a}>
            <input type="checkbox" checked={connection.symbols.includes(a)} onChange={event => {
              const checked = event.target.checked;
              setConnection(current => current && ({
                ...current, symbols: checked ? [...current.symbols, a] : current.symbols.filter(symbol => symbol !== a),
              }));
            }}/><code>{a}</code>
            {prior !== undefined && <span>{prior === connection.to ? 'Đã nối' : <>Đang đến <code>{prior}</code></>}</span>}
          </label>;
        })}</div>
      </fieldset>
      <div className="inline-form wrap">
        <button type="submit" className="solid-button" disabled={!connection.symbols.length}>
          {connection.symbols.some(a => {
            const prior = target(dfa, connection.from, a);
            return prior !== undefined && prior !== connection.to;
          }) ? 'Đổi đích đã chọn' : 'Nối cạnh'}
        </button>
        <button type="button" onClick={() => setConnection(undefined)}>Hủy</button>
      </div>
    </form>}
    {editing && validation.ok && <div className="editor-tools">
      <form className="state-set-form" onSubmit={applyStates}>
        <label>Tập trạng thái Q <textarea rows={2} spellCheck={false} aria-describedby={stateHintId}
          value={stateDraft?.text ?? formatStates(dfa.states)} onChange={event => setStateDraft({ text: event.target.value })}/></label>
        <p className="graph-hint" id={stateHintId}>Cách nhau bằng dấu phẩy hoặc xuống dòng. Bỏ tên sẽ xóa trạng thái và các cạnh nối với nó. Nếu bỏ q₀, trạng thái đầu tiên trong danh sách sẽ làm q₀.</p>
        {stateDraft?.error && <p className="status-no" role="alert">{stateDraft.error}</p>}
        <div className="inline-form wrap">
          <button type="submit" disabled={!stateDraft}>Áp dụng Q</button>
          {stateDraft && <button type="button" onClick={() => setStateDraft(undefined)}>Hủy nhập Q</button>}
        </div>
      </form>
      <form className="inline-form" onSubmit={event => { event.preventDefault(); addState(); }}>
        <label>Tên trạng thái<input value={name} onChange={event => setName(event.target.value)} placeholder="q mới"/></label><button type="submit">Thêm</button>
      </form>
      <form className="inline-form" onSubmit={addSymbol}>
        <label>Ký hiệu Σ<input value={symbol} onChange={event => setSymbol(event.target.value)} placeholder="a"/></label><button type="submit">Thêm</button>
      </form>
      <div className="inline-form wrap">
        <button type="button" disabled={!focused} onClick={() => focused && update({ ...dfa, startState: focused })}>Đặt làm q₀</button>
        <button type="button" disabled={!focused} onClick={() => focused && toggleFinal(focused)}>Đổi chấp nhận</button>
        <button type="button" disabled={!focused} onClick={() => focused && deleteState(focused)}>Xóa trạng thái</button>
      </div>
    </div>}
  </div>;

  return <section className={`machine-sheet ink-${ink}`} aria-label={'DFA ' + side}>
    <header className="machine-head">
      <div className="machine-index" aria-hidden="true">{side}</div>
      <div><h2>DFA {side}</h2><p>{validation.ok ? `${dfa.states.length} trạng thái · Σ = {${alphabet.join(', ')}}` : 'Dữ liệu cần sửa'}</p></div>
      {simulate && <span className={`machine-status ${step >= simulate.steps.length ? simulate.accepted ? 'status-ok' : 'status-no' : ''}`}>
        {step >= simulate.steps.length ? simulate.accepted ? 'Chấp nhận' : 'Từ chối' : 'Đang đọc'}
      </span>}
    </header>
    <div className="machine-modes" role="group" aria-label={'Cách chỉnh sửa DFA ' + side}>
      {viewOptions.map(([option,label],i) => <button key={option} type="button" aria-pressed={view === option} onClick={() => setView(option)}><Icon kind={(['graph','table','code'] as const)[i]}/>{label}</button>)}
      {view === 'graph' && <button className="open-large-graph" type="button" disabled={!validation.ok} aria-haspopup="dialog" aria-label={'Mở rộng đồ thị DFA ' + side} onClick={() => setExpanded(true)}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M6 2H2v4m8-4h4v4M2 10v4h4m8-4v4h-4"/></svg>
        Mở rộng
      </button>}
    </div>
    {view === 'graph' && !expanded && graphEditor}
    <dialog ref={graphDialog} className="expanded-graph" aria-labelledby={dialogTitle}
      onCancel={event => { if (connection) { event.preventDefault(); setConnection(undefined); } }}
      onClose={() => { setExpanded(false); setConnection(undefined); }}>
      {expanded && <>
        <header className="expanded-heading">
          <div><h2 id={dialogTitle}>Đồ thị DFA {side}</h2><p>Kéo vùng trống để di chuyển khung nhìn.</p></div>
          <button type="button" autoFocus onClick={() => graphDialog.current?.close()}><Icon kind="close"/> Thu về bàn làm việc</button>
        </header>
        {graphEditor}
      </>}
    </dialog>
    {view === 'table' && <div className="pane-scroll">
      {validation.ok ? <table className="data-table transition-table">
        <caption>δ(q, a) · → bắt đầu · * chấp nhận</caption>
        <thead><tr><th scope="col">q</th>{alphabet.map(a => <th scope="col" key={a}>{a}</th>)}</tr></thead>
        <tbody>{dfa.states.map(q => <tr key={q}>
          <th scope="row">{q === dfa.startState ? '→ ' : ''}{dfa.acceptingStates.includes(q) ? '* ' : ''}{q}</th>
          {alphabet.map(a => <td key={a}><select aria-label={'DFA ' + side + ' δ(' + q + ', ' + a + ')'} value={target(dfa,q,a) ?? ''} onChange={event => update(transition(dfa,q,a,event.target.value))}><option value="">Thiếu cạnh</option>{dfa.states.map(qNext => <option key={qNext}>{qNext}</option>)}</select></td>)}
        </tr>)}</tbody>
      </table> : <p className="plain-empty">Sửa dữ liệu trong mục JSON / JFLAP để mở bảng chuyển.</p>}
    </div>}
    {view === 'code' && <div className="code-pane">
      <label>Dữ liệu DFA {side}<textarea key={sampleKey} spellCheck={false} rows={9} value={draft ?? JSON.stringify(input,null,2)} onChange={event => editDraft(event.target.value)}/></label>
      <div className="inline-form wrap">
        <button type="button" className="solid-button" onClick={applyDraft}>Áp dụng JSON</button>
        {draft !== undefined && <button type="button" onClick={() => { setDraft(undefined); setDraftError(''); onDraftValidity(true); }}>Hủy sửa</button>}
        <label className="file-button"><Icon kind="import"/> Nhập tệp<input aria-label={'Nhập tệp DFA ' + side} type="file" accept=".jff,.json" onChange={async event => { const control = event.currentTarget; if (control.files?.[0]) await onFile(control.files[0]); control.value = ''; }}/></label>
        <button type="button" disabled={!validation.ok} onClick={() => onExport('jff')}>Xuất .jff</button>
        <button type="button" disabled={!validation.ok} onClick={() => onExport('json')}>Xuất JSON</button>
      </div>
    </div>}
    {(draftError || !validation.ok) && <ul className="input-errors" role="alert">
      {draftError && <li>{draftError}</li>}
      {!validation.ok && validation.issues.slice(0,5).map((issue,i) => <li key={i}>{issue.message}</li>)}
    </ul>}
    {normalized && (normalized.deadState || normalized.unreachable.length > 0) && <div className="machine-notes">
      {normalized.deadState && <span>Dead State <code>{normalized.deadState}</code></span>}
      {normalized.unreachable.length > 0 && <span>Không đạt tới · <code>{normalized.unreachable.join(', ')}</code></span>}
    </div>}
  </section>;
}
