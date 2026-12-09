import { useState } from 'react';
import { benchmarkCases, runBenchmark, sizes } from '../../core/samples/benchmark';
import type { BenchRow } from '../../core/samples/benchmark';
import { algorithmNames, compareDfas } from '../../core/algorithms/compare';
import { formatWord } from '../../core/model/dfa';
import { categories, samples } from '../../core/samples/fixtures';
import type { Sample } from '../../core/samples/fixtures';

function check(sample: Sample) {
  try {
    const result = compareDfas(sample.left,sample.right,false);
    const equivalent = result.bfs.isEquivalent;
    const expected = sample.witness === undefined || JSON.stringify(result.bfs.counterexample) === JSON.stringify(sample.witness);
    return { ok: sample.expected === (equivalent ? 'equal' : 'different') && expected, description: equivalent ? 'L(A) = L(B)' : 'w = ' + formatWord(result.bfs.counterexample) };
  } catch (error) {
    return { ok: sample.expected === 'invalid', description: (error as Error).message };
  }
}

const inks = ['var(--ink-a)','var(--ink-b)','#737373'];

function BenchChart({ rows }: { rows: BenchRow[] }) {
  const worst = rows.filter(row => row.scenario === 'Tích nguyên tố cùng nhau');
  const n = Math.max(...worst.map(row => row.n));
  const selected = worst.filter(row => row.n === n);
  const max = Math.max(1,...selected.map(row => row.statesVisited));
  return <figure className="bench-figure"><figcaption>Cặp hoặc ô đã xét · Hai chu trình {n} và {n - 1}</figcaption>
    <svg viewBox="0 0 640 188" role="img" aria-label={selected.map(row => row.algorithm + ': ' + row.statesVisited + ' cặp hoặc ô').join('. ')}>
      {[0,.25,.5,.75,1].map(frac => <g key={frac}><path d={`M ${218+350*frac},20 v133`} stroke="var(--line)"/><text x={218+350*frac} y={171} textAnchor="middle">{Math.round(frac*max)}</text></g>)}
      {selected.map((row,index) => <g key={row.algorithm}>
        <text x={204} y={48+index*45} textAnchor="end">{algorithmNames[index]}</text>
        <rect x={218} y={31+index*45} width={350 * row.statesVisited / max} height={22} fill={inks[index]}/>
        <text x={226+350 * row.statesVisited / max} y={48+index*45}>{row.statesVisited}</text>
      </g>)}
    </svg>
  </figure>;
}

export function EvaluationView({ onLoad }: { onLoad: (sample: Sample) => void }) {
  const [filter,setFilter] = useState<string>('all');
  const [checked,setChecked] = useState<Record<string,ReturnType<typeof check>>>({});
  const [scale,setScale] = useState('all');
  const [rows,setRows] = useState<BenchRow[]>([]);
  const [pending,setPending] = useState(false);
  const displayed = samples.filter(sample => filter === 'all' || sample.category === filter);
  const passed = Object.values(checked).filter(row => row.ok).length;
  function benchmark() {
    setPending(true);
    window.setTimeout(() => {
      try { setRows((scale === 'all' ? sizes : [Number(scale)]).flatMap(n => benchmarkCases(n).flatMap(s => runBenchmark(s)))); }
      finally { setPending(false); }
    },30);
  }
  return <section>
    <header className="view-head"><div><h2>Kiểm thử & thực nghiệm</h2><p>Chạy lại ca chuẩn và đo chi phí trên máy đang dùng.</p></div></header>
    <section className="paper-box">
      <div className="box-heading evaluation-heading"><h3>Bộ ca chuẩn <code>{samples.length}</code></h3><div className="inline-form wrap">
        <label className="screenreader" htmlFor="case-filter">Lọc ca kiểm thử</label>
        <select id="case-filter" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tất cả nhóm</option>{categories.map(group => <option key={group}>{group}</option>)}</select>
        <button type="button" className="solid-button" onClick={() => setChecked(Object.fromEntries(samples.map(sample => [sample.id,check(sample)])))}>Chạy toàn bộ</button>
      </div></div>
      {Object.keys(checked).length > 0 && <p className="evaluation-status" role="status">{passed} / {samples.length} ca đạt</p>}
      <div className="pane-scroll sample-scroll">
        <table className="data-table"><thead><tr><th scope="col">Ca kiểm thử</th><th scope="col">Nhóm</th><th scope="col">Kết quả</th><th scope="col">Demo</th></tr></thead>
          <tbody>{displayed.map(sample => <tr key={sample.id}><th scope="row">{sample.name}</th><td>{sample.category}</td><td>{checked[sample.id] ? <span className={checked[sample.id].ok ? 'status-ok' : 'status-no'} title={checked[sample.id].description}>{checked[sample.id].ok ? 'Đạt' : 'Sai'}</span> : 'Chưa chạy'}</td><td><button type="button" aria-label={'Nạp vào Workbench · ' + sample.name} onClick={() => onLoad(sample)}>Nạp vào Workbench</button></td></tr>)}</tbody>
        </table>
      </div>
    </section>
    <section className="paper-box benchmark-box">
      <div className="box-heading evaluation-heading"><h3>Benchmark</h3><div className="inline-form wrap">
        <label className="screenreader" htmlFor="benchmark-scale">Quy mô benchmark</label>
        <select id="benchmark-scale" value={scale} onChange={e => setScale(e.target.value)}><option value="all">Mọi quy mô</option>{sizes.map(n => <option key={n} value={n}>{n} trạng thái</option>)}</select>
        <button type="button" className="solid-button" onClick={benchmark} disabled={pending}>{pending ? 'Đang đo…' : 'Chạy benchmark'}</button>
      </div></div>
      <p className="metric-note subtle">Trung vị 7 lần chạy sau một lần làm nóng. Đo trong từng thuật toán, tắt thu trace. Kết quả phụ thuộc máy và trình duyệt.</p>
      {rows.length > 0 && <><BenchChart rows={rows}/><div className="pane-scroll sample-scroll">
        <table className="data-table metrics-table"><caption>Kết quả benchmark</caption><thead><tr>{['n','Kịch bản','Thuật toán','Cặp / ô','Cạnh','Thao tác','Trung vị (ms)'].map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={[row.n,row.scenario,row.algorithm].join()}><td>{row.n}</td><td>{row.scenario}</td><th scope="row">{row.algorithm}</th><td>{row.statesVisited}</td><td>{row.transitionsEvaluated}</td><td>{row.operationsCount}</td><td>{row.durationMs.toFixed(3)}</td></tr>)}</tbody>
        </table>
      </div></>}
    </section>
    <div className="evaluation-notes"><section><h3>Phần tự cài đặt</h3><p>Mô hình DFA, hợp lệ hóa, chuẩn hóa, ba thuật toán, mô phỏng, chuyển RE và văn phạm chính quy, đọc JFLAP và vẽ SVG.</p></section>
      <section><h3>Thư viện sử dụng</h3><p>React cho giao diện, Vite và TypeScript cho build, Vitest cho kiểm thử. Các phông chữ được đóng gói để dùng trên máy.</p></section>
      <section><h3>Hạn chế & hướng cải tiến</h3><p>Tích và bảng có thể lớn theo bình phương. Có thể thêm worker cho ca lớn và bố trí đồ thị theo lớp BFS để hạn chế cạnh giao nhau.</p></section></div>
  </section>;
}
