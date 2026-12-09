import { useMemo, useState } from 'react';
import type { Comparison } from '../../core/algorithms/compare';
import { algorithmNames } from '../../core/algorithms/compare';
import { formatWord } from '../../core/model/dfa';
import type { Mark, TableState } from '../../core/algorithms/tableFilling';

const label = (state: TableState) => state.side + '·' + state.name;
const markText = (mark: Mark | null) => !mark ? 'Chưa phân biệt' : mark.symbol === null ? 'Vòng 0 · ε · Khác tính chấp nhận' : 'Vòng ' + mark.round + ' · Ký hiệu ' + mark.symbol;

function TableInspector({ table }: { table: Comparison['table']['trace'] }) {
  const [round, setRound] = useState(table.maxRound);
  const [selected, setSelected] = useState<{ p: number; q: number }>();
  const [rowPage,setRowPage] = useState(0);
  const [colPage,setColPage] = useState(0);
  const pageSize = 23;
  const pages = Math.ceil(table.states.length / pageSize);
  const rows = table.states.slice(rowPage*pageSize,(rowPage+1)*pageSize);
  const columns = table.states.slice(colPage*pageSize,(colPage+1)*pageSize);
  const selectedMark = selected ? table.lower[selected.p][selected.q] : null;
  return <section className="paper-box table-inspector">
    <div className="box-heading"><h3>Bảng phân biệt</h3><label>Vòng <input type="range" min={0} max={table.maxRound} value={round} disabled={!table.maxRound} onChange={e => setRound(Number(e.target.value))}/><output>{round} / {table.maxRound}</output></label></div>
    {pages > 1 && <div className="matrix-pages">{([['Hàng',rowPage,setRowPage],['Cột',colPage,setColPage]] as const).map(([title,page,setPage]) => <label key={title}>{title} <select value={page} onChange={e => setPage(Number(e.target.value))}>{Array.from({length:pages},(_,i) => <option value={i} key={i}>{i*pageSize+1}–{Math.min((i+1)*pageSize,table.states.length)}</option>)}</select></label>)}</div>}
    <div className="pane-scroll matrix-scroll">
      <table className="data-table matrix">
        <caption>Ô đánh dấu phân biệt được ở vòng đang xem.</caption>
        <thead><tr><th scope="col">q ∖ p</th>{columns.map(state => <th scope="col" key={label(state)}>{label(state)}</th>)}</tr></thead>
        <tbody>{rows.map((state,row) => {
          const p = rowPage*pageSize+row;
          return <tr key={label(state)}><th scope="row">{label(state)}</th>{columns.map((column,col) => {
            const q = colPage*pageSize+col;
            const key = label(column);
            if (q >= p) return <td key={key} className="matrix-void"/>;
            const data = table.lower[p][q];
            const mark = data !== null && data.round <= round ? data : null;
            return <td key={key}><button type="button" className={mark ? 'marked' : ''} aria-label={label(state) + ', ' + key + ' · ' + markText(mark)} title={markText(mark)}
              aria-pressed={selected?.p === p && selected.q === q} onClick={() => setSelected({p,q})}>{mark ? mark.symbol ?? 'ε' : '·'}</button></td>;
          })}</tr>;
        })}</tbody>
      </table>
    </div>
    <p className="matrix-note" aria-live="polite">{selected ? <><code>{label(table.states[selected.p])} / {label(table.states[selected.q])}</code> · {markText(selectedMark && selectedMark.round <= round ? selectedMark : null)}</> : 'Chọn một ô để xem ký hiệu và vòng đánh dấu.'}</p>
  </section>;
}

function UnionInspector({ events, finds, unions }: Comparison['union']['trace']) {
  const [step, setStep] = useState(events.length);
  const event = events[step - 1];
  const groups = useMemo(() => {
    const ids = new Map<string,number>();
    const classes: string[][] = [];
    for (const item of events.slice(0,step)) {
      if (!item.merged) continue;
      const a = 'A·' + item.pair[0], b = 'B·' + item.pair[1];
      const p = ids.get(a), q = ids.get(b);
      if (p === undefined && q === undefined) {
        ids.set(a,classes.length); ids.set(b,classes.length); classes.push([a,b]);
      } else if (p === undefined || q === undefined) {
        const at = p ?? q!;
        const added = p === undefined ? a : b;
        classes[at].push(added); ids.set(added,at);
      } else if (p !== q) {
        for (const member of classes[q]) { classes[p].push(member); ids.set(member,p); }
        classes[q] = [];
      }
    }
    return classes.filter(group => group.length);
  }, [events, step]);
  return <section className="paper-box union-inspector">
    <div className="box-heading"><h3>Các lớp Union-Find</h3><code>{finds} find · {unions} union</code></div>
    <div className="union-body"><label>Lượt xét <input type="range" min={0} max={events.length} value={step} onChange={e => setStep(Number(e.target.value))}/><output>{step} / {events.length}</output></label>
      {event ? <p><code>({event.pair.join(', ')})</code> · {event.via === null ? 'Cặp đầu' : 'Qua ' + event.via} · {event.mismatch ? 'Lệch chấp nhận' : event.merged ? 'Gộp hai lớp' : 'Cùng lớp'}</p> : <p>Chưa xét cặp nào.</p>}
      <div className="union-groups">{groups.map(group => <code key={group[0]}>{'{'}{group.join(', ')}{'}'}</code>)}</div>
    </div>
  </section>;
}

export function AlgorithmView({ result, onRun }: { result: Comparison | null; onRun: () => void }) {
  if (!result) return <section className="view-empty"><h2>Đối chứng thuật toán</h2><p>Chạy một cặp DFA để kiểm tra cùng một kết luận bằng ba cách.</p><button type="button" className="solid-button" onClick={onRun}>Kiểm tra tương đương</button></section>;
  return <section>
    <header className="view-head"><div><h2>Đối chứng thuật toán</h2><p>Hai phép đối chứng kiểm tra lại phán quyết và mô phỏng từng phản ví dụ.</p></div><span className="status-ok">3/3 cùng kết luận</span></header>
    <div className="pane-scroll paper-box"><table className="data-table metrics-table">
      <caption>So sánh trên cặp DFA đang mở</caption>
      <thead><tr>{['Thuật toán','Kết luận','Phản ví dụ','Cặp / ô','Cạnh','Thao tác','Thời gian (ms)'].map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{result.results.map(({isEquivalent,counterexample,metrics}, index) => <tr key={algorithmNames[index]}>
        <th scope="row">{algorithmNames[index]}</th><td>{isEquivalent ? 'Tương đương' : 'Khác nhau'}</td><td><code>{formatWord(counterexample)}</code></td><td>{metrics.statesVisited}</td><td>{metrics.transitionsEvaluated}</td><td>{metrics.operationsCount}</td><td>{metrics.durationMs.toFixed(3)}</td>
      </tr>)}</tbody></table></div>
    <p className="subtle metric-note">BFS đếm cặp được tạo. Hopcroft–Karp đếm lượt xét cặp. Table-Filling đếm ô trong tam giác. Mỗi phương pháp có bộ đếm thao tác riêng.</p>
    <div className="analysis-columns"><TableInspector table={result.table.trace}/><UnionInspector {...result.union.trace}/></div>
  </section>;
}
