import { useMemo, useState } from 'react';
import { GraphCanvas, dfaDiagram } from '../components/canvas/GraphCanvas';
import type { DiagramEdge } from '../components/canvas/layout';
import { pairKey, productGraph } from '../../core/algorithms/productBfs';
import type { ProductTrace } from '../../core/algorithms/productBfs';
import type { Comparison } from '../../core/algorithms/compare';
import { formatWord } from '../../core/model/dfa';
import { PlaybackControls, usePlayback } from '../components/PlaybackControls';

const pairLabel = (pair: readonly string[]) => '(' + pair.join(', ') + ')';
const plotLimit = 32;

export function ProductView({ result, onRun, visible = true }: { result: Comparison | null; onRun: () => void; visible?: boolean }) {
  return result ? <ProductSequence result={result} visible={visible}/> : <div className="view-empty"><h2>Tích trạng thái A × B</h2><p>Chạy hai DFA để xem BFS xây dựng đồ thị hiệu đối xứng từ cặp trạng thái đầu.</p><button type="button" className="solid-button" onClick={onRun}>Kiểm tra tương đương</button></div>;
}

function ProductSequence({ result, visible }: { result: Comparison; visible: boolean }) {
  const { bfs, pair } = result;
  const { nodes, edges, steps } = bfs.trace;
  const [mode, setMode] = useState<'step' | 'reachable' | 'full'>('step');
  const [explain, setExplain] = useState(false);
  const playback = usePlayback(mode === 'step' ? steps.length : 0, visible);
  const currentStep = steps[playback.at - 1];
  const activeNode = currentStep ? currentStep.witnessFound && currentStep.edgeEnd > currentStep.firstEdge ? edges[currentStep.edgeEnd - 1].to : currentStep.current : 0;
  const activePair = nodes[activeNode].pair;
  const activeEdge = currentStep && currentStep.edgeEnd > currentStep.firstEdge ? edges[currentStep.edgeEnd - 1] : undefined;
  const upper = pair.left.dfa.states.length * pair.right.dfa.states.length;
  const graph = useMemo<ProductTrace>(() => mode === 'step' ? bfs.trace : productGraph(pair, mode === 'full'), [bfs.trace,pair,mode]);
  const generated = mode === 'step' ? currentStep?.queueEnd ?? 1 : graph.nodes.length;
  const shownEdges = mode === 'step' ? graph.edges.slice(0,currentStep?.edgeEnd ?? 0) : graph.edges;
  const proof = useMemo(() => {
    const link = new Set<string>();
    if (!bfs.isEquivalent) for (let i = nodes.length - 1; nodes[i].parent >= 0; i = nodes[i].parent) {
      const node = nodes[i];
      link.add(JSON.stringify([pairKey(nodes[node.parent].pair),pairKey(node.pair),node.symbol]));
    }
    return link;
  }, [nodes,bfs.isEquivalent]);
  const displayProof = mode !== 'step' || currentStep?.witnessFound;
  const displayNodes = graph.nodes.slice(0,generated);
  const graphEdges: DiagramEdge[] = generated > plotLimit ? [] : shownEdges.map(edge => ({ from: pairKey(graph.nodes[edge.from].pair), to: pairKey(graph.nodes[edge.to].pair), symbol: edge.symbol }));
  const queue = nodes.slice(currentStep?.queueStart ?? 0,currentStep?.queueEnd ?? 1);

  return <section className="product-view">
    <header className="view-head">
      <div><h2>Product Automaton</h2><p>Mỗi đỉnh (p, q) ghi lại hai trạng thái sau khi đọc cùng một tiền tố.</p></div>
      <label>Phạm vi <select value={mode} onChange={event => { playback.seek(0); setMode(event.target.value as typeof mode); }}>
        <option value="step">Theo bước BFS</option><option value="reachable">Toàn bộ phần đạt tới</option><option value="full" disabled={upper > plotLimit}>Tích đầy đủ ({upper} cặp)</option>
      </select></label>
    </header>
    <div className="product-columns">
      <div className="paper-box">
        <div className="box-heading"><h3>Đồ thị hiệu đối xứng</h3><code>{generated} / {upper} cặp</code></div>
        {generated <= plotLimit ? <GraphCanvas label="Đồ thị Product Automaton" nodes={displayNodes.map((node,index) => ({
          id: pairKey(node.pair), label: pairLabel(node.pair), initial: index === 0, accepting: node.mismatch,
        }))} edges={graphEdges} active={mode === 'step' ? pairKey(activePair) : undefined}
          activeEdge={mode === 'step' && activeEdge ? { from: pairKey(nodes[activeEdge.from].pair), to: pairKey(nodes[activeEdge.to].pair), symbol: activeEdge.symbol } : undefined}
          proof={displayProof ? proof : undefined}/> :
          <div className="plain-empty">Đồ thị có {generated} cặp · nhật ký bên cạnh vẫn hiển thị từng bước. Dùng mẫu nhỏ để xem các cạnh.</div>}
        {mode === 'step' && <PlaybackControls playback={playback} label="Điều khiển BFS"/>}
        {displayProof && bfs.counterexample !== null && <p className="proof-line">Đường phản ví dụ <code>{formatWord(bfs.counterexample)}</code></p>}
      </div>
      <aside className="paper-box bfs-log">
        <div className="box-heading"><h3>Nhật ký BFS</h3><code>{playback.at} / {steps.length}</code></div>
        <div className="bfs-body">
          {mode === 'step' ? <>
            <p><strong>{currentStep?.witnessFound && activeNode === 0 ? 'Cặp đầu thuộc F△' : currentStep ? 'Cặp lấy ra' : 'Khởi tạo'}</strong><code>{pairLabel(nodes[currentStep?.current ?? 0].pair)}</code></p>
            <p><strong>Hàng đợi FIFO</strong><code>{queue.length ? queue.slice(0,18).map(node => pairLabel(node.pair)).join(' · ') + (queue.length > 18 ? ' …' : '') : '∅'}</code></p>
            {currentStep && <ul>{edges.slice(currentStep.firstEdge,currentStep.edgeEnd).map((edge,index) => <li key={index}>
              <code>{edge.symbol} → {pairLabel(nodes[edge.to].pair)}</code><span>{nodes[edge.to].mismatch ? 'Phát hiện F△' : edge.discovered ? 'Thêm vào Queue' : 'Đã thăm'}</span>
            </li>)}</ul>}
            {currentStep?.witnessFound && <div className="good-proof">Đã tìm thấy cặp lệch tính chấp nhận.</div>}
            {playback.at === steps.length && bfs.isEquivalent && <div className="good-proof">Queue rỗng. Không có cặp thuộc F△ đạt tới.</div>}
          </> : <p>Chọn Theo bước BFS để xem hàng đợi và các cạnh được duyệt.</p>}
        </div>
      </aside>
    </div>
    {mode === 'step' && <div className="mini-machines">
      <div><h3>DFA A <code>{activePair[0]}</code></h3><GraphCanvas label="Trạng thái đang xét ở DFA A" {...dfaDiagram(pair.left.dfa,pair.left.deadState,pair.left.unreachable)} active={activePair[0]} accent="a" compact/></div>
      <div><h3>DFA B <code>{activePair[1]}</code></h3><GraphCanvas label="Trạng thái đang xét ở DFA B" {...dfaDiagram(pair.right.dfa,pair.right.deadState,pair.right.unreachable)} active={activePair[1]} accent="b" compact/></div>
    </div>}
    <label className="check-label"><input type="checkbox" checked={explain} onChange={event => setExplain(event.target.checked)}/> Ánh xạ lý thuyết ↔ cài đặt</label>
    {explain && <section className="theory-note">
      <h3>Điều kiện chấp nhận của tích</h3>
      <p><code>δP((p,q), a) = (δA(p,a), δB(q,a))</code></p>
      <p><code>F△ = (F_A × (Q_B ∖ F_B)) ∪ ((Q_A ∖ F_A) × F_B)</code></p>
      <p><code>F_A = {'{'}{pair.left.dfa.acceptingStates.join(', ')}{'}'} · F_B = {'{'}{pair.right.dfa.acceptingStates.join(', ')}{'}'}</code></p>
      <p>Trong <code>productBfs.ts</code>, F△ được kiểm tra bằng phép XOR trên hai tập F. Nếu BFS không thể tới F△, hiệu đối xứng rỗng. Do FIFO xét theo độ dài và Σ đã sắp xếp, lời chứng đầu tiên ngắn nhất và đứng trước các lời chứng cùng độ dài.</p>
    </section>}
  </section>;
}
