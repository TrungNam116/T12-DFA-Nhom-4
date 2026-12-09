import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { DFA, Point } from '../../../core/model/dfa';
import { edgeGeometry, edgeKey, layout, WIDTH } from './layout';
import type { DiagramEdge, DiagramNode } from './layout';
import { useGraphCamera } from './useGraphCamera';
import type { GraphCamera } from './useGraphCamera';

interface Props {
  label: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  accent?: 'a' | 'b' | 'product';
  active?: string;
  activeEdge?: DiagramEdge;
  proof?: ReadonlySet<string>;
  selected?: string;
  destination?: string;
  movable?: ReadonlySet<string>;
  onSelect?: (state: string) => void;
  onConnect?: (state: string, trigger: 'pointer' | 'keyboard') => void;
  onMove?: (state: string, point: Point) => void;
  compact?: boolean;
  animateTravel?: boolean;
}

export function dfaDiagram(dfa: DFA, deadState?: string | null, unreachable: readonly string[] = []) {
  return {
    nodes: dfa.states.map(id => ({
      id, label: id, initial: id === dfa.startState, accepting: dfa.acceptingStates.includes(id), dead: id === deadState,
      unreachable: unreachable.includes(id), position: dfa.positions && Object.hasOwn(dfa.positions, id) ? dfa.positions[id] : undefined,
    })),
    edges: Object.entries(dfa.transitions).flatMap(([from, row]) => Object.entries(row).map(([symbol, to]) => ({ from, to, symbol }))),
  };
}

export function GraphCanvas({ label, nodes, edges, accent = 'product', active, activeEdge, proof, selected, destination, movable, onSelect, onConnect, onMove, compact = false, animateTravel = false }: Props) {
  const uniqueId = useId();
  const svg = useRef<SVGSVGElement>(null);
  const travel = useRef<SVGCircleElement>(null);
  const [drag, setDrag] = useState<{ id: string; point: Point }>();
  const pointer = useRef<{ id: string; pointerId: number; origin: Point; point: Point; moved: boolean } | null>(null);
  const pan = useRef<{ id: number; client: Point; start: GraphCamera } | null>(null);
  const [panning, setPanning] = useState(false);
  const suppressClick = useRef(false);
  const editable = Boolean(onMove);
  const { points, height, radius } = useMemo(() => layout(nodes, compact, editable), [nodes, compact, editable]);
  const { current: camera, setCamera, viewBox, zoom, showAll } = useGraphCamera(svg, points, height, editable);
  const grouped = new Map<string, { from: string; to: string; symbols: string[] }>();
  for (const edge of edges) {
    if (!points.has(edge.from) || !points.has(edge.to)) continue;
    const key = edgeKey(edge.from, edge.to);
    let group = grouped.get(key);
    if (!group) { group = { ...edge, symbols: [] }; grouped.set(key, group); }
    group.symbols.push(edge.symbol);
  }
  const at = (id: string) => drag?.id === id ? drag.point : points.get(id)!;
  const shapes = [...grouped.entries()].map(([key, { from, to, symbols }]) => {
    const p = at(from), q = at(to);
    const hot = activeEdge?.from === from && activeEdge.to === to && symbols.includes(activeEdge.symbol);
    const onPath = symbols.some(symbol => proof?.has(JSON.stringify([from,to,symbol])));
    const spansNode = nodes.some(node => node.id !== from && node.id !== to && Math.abs(at(node.id).y - p.y) < 20 && Math.abs(q.y - p.y) < 25 && (at(node.id).x - p.x) * (at(node.id).x - q.x) < 0);
    return { key, hot, onPath, symbols, ...edgeGeometry(p, q, radius, from === to, grouped.has(edgeKey(to,from)), spansNode) };
  });
  const travelShape = shapes.find(shape => shape.hot);
  const travelPath = travelShape?.path;
  useLayoutEffect(() => {
    if (!animateTravel || !travelPath || !travel.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = travel.current.animate(
      [{ offsetDistance: '0%', opacity: 0 }, { opacity: 1, offset: .18 }, { offsetDistance: '100%', opacity: 0 }],
      { duration: 280, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
    );
    return () => animation.cancel();
  }, [animateTravel, travelPath, activeEdge]);

  function coords(event: PointerEvent) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  function begin(event: PointerEvent<SVGGElement>, id: string) {
    if (!movable?.has(id) || !onMove || pointer.current || pan.current || event.button !== 0) return;
    const origin = coords(event);
    if (!origin) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    suppressClick.current = false;
    pointer.current = { id, pointerId: event.pointerId, origin, point: at(id), moved: false };
  }
  function move(event: PointerEvent<SVGGElement>) {
    const session = pointer.current;
    const current = coords(event);
    if (!session || session.pointerId !== event.pointerId || !current) return;
    if (!session.moved && Math.hypot(current.x - session.origin.x, current.y - session.origin.y) * camera.scale < 4) return;
    if (!session.moved) setCamera(camera);
    session.moved = true;
    const origin = points.get(session.id)!;
    session.point = { x: origin.x + current.x - session.origin.x, y: origin.y + current.y - session.origin.y };
    setDrag({ id: session.id, point: session.point });
  }
  function end(event: PointerEvent<SVGGElement>, cancel = false) {
    const session = pointer.current;
    if (!session || session.pointerId !== event.pointerId) return;
    pointer.current = null;
    setDrag(undefined);
    suppressClick.current = session.moved || cancel;
    if (!cancel && session.moved) onMove?.(session.id, session.point);
  }
  function beginPan(event: PointerEvent<SVGSVGElement>) {
    if (!editable || event.button !== 0 || pointer.current || pan.current || (event.target as Element).closest('.state-node')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pan.current = { id: event.pointerId, client: { x: event.clientX, y: event.clientY }, start: camera };
    setPanning(true);
  }
  function movePan(event: PointerEvent<SVGSVGElement>) {
    const session = pan.current;
    if (!session || session.id !== event.pointerId) return;
    const { center, scale } = session.start;
    setCamera({ scale, center: { x: center.x - (event.clientX - session.client.x) / scale, y: center.y - (event.clientY - session.client.y) / scale } });
  }
  function endPan(event: PointerEvent<SVGSVGElement>) {
    if (pan.current?.id !== event.pointerId) return;
    pan.current = null;
    setPanning(false);
  }
  const arrow = (type: string) => `url(#${uniqueId}-${type})`;
  const first = nodes.find(node => node.initial);
  return <div className={`graph-surface ink-${accent}${compact ? ' graph-compact' : ''}${editable ? ' graph-editable' : ''}${panning ? ' graph-panning' : ''}`}>
    <svg ref={svg} viewBox={viewBox} role={onSelect ? 'group' : 'img'} aria-label={label} className="graph-drawing"
      onPointerDown={beginPan} onPointerMove={movePan} onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={endPan}>
      <defs>{['arrow','hot','proof'].map(type => <marker key={type} id={uniqueId + '-' + type} markerWidth="7" markerHeight="7" refX="6.4" refY="3.5" orient="auto">
        <path d="M0 0 7 3.5 0 7z" className={'marker-' + type}/>
      </marker>)}</defs>
      {!nodes.length && <text className="graph-empty" x={WIDTH / 2} y={height / 2} textAnchor="middle">Chưa có trạng thái</text>}
      {first && <g className="graph-start">
        <path d={`M ${at(first.id).x - radius - 42},${at(first.id).y} h 39`} markerEnd={arrow('hot')}/>
        <text x={at(first.id).x - radius - 40} y={at(first.id).y - 9}>Start</text>
      </g>}
      {shapes.map(shape => <g key={shape.key} className={`edge${shape.hot ? ' edge-hot' : ''}${shape.onPath ? ' edge-proof' : ''}`}>
        <path d={shape.path} markerEnd={arrow(shape.onPath ? 'proof' : shape.hot ? 'hot' : 'arrow')}/>
        <text x={shape.label.x} y={shape.label.y} textAnchor="middle">{shape.symbols.join(', ')}</text>
      </g>)}
      {nodes.map(node => {
        const point = at(node.id);
        const editable = movable?.has(node.id);
        const fullLabel = node.label + (node.accepting ? ', chấp nhận' : '') + (node.dead ? ', Dead State' : '') + (node.unreachable ? ', không đạt tới' : '');
        return <g key={node.id} transform={`translate(${point.x} ${point.y})`}
          className={`state-node${node.id === active ? ' state-active' : ''}${node.id === selected ? ' state-selected' : ''}${node.id === destination ? ' state-destination' : ''}${node.dead ? ' state-dead' : ''}${node.unreachable ? ' state-unreachable' : ''}${node.accepting ? ' state-final' : ''}`}
          tabIndex={editable ? 0 : undefined} role={editable ? 'button' : undefined} aria-label={editable ? fullLabel : undefined}
          aria-pressed={editable ? node.id === selected : undefined}
          aria-keyshortcuts={editable && onConnect ? 'Shift+Enter' : undefined}
          onPointerDown={event => begin(event,node.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={event => end(event,true)}
          onClick={editable ? event => {
            if (!suppressClick.current && event.detail <= 1) onSelect?.(node.id);
          } : undefined}
          onDoubleClick={editable ? () => {
            if (!suppressClick.current) onConnect?.(node.id, 'pointer');
          } : undefined}
          onKeyDown={editable ? event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault(); event.stopPropagation();
            if (event.shiftKey && event.key === 'Enter' && onConnect) onConnect(node.id, 'keyboard');
            else onSelect?.(node.id);
          } : undefined}>
          <title>{fullLabel}</title>
          <circle className="node-outer" r={radius}/>
          {node.accepting && <circle className="node-inner" r={radius - 5}/>}
          <text className="node-label" y="4" textAnchor="middle">{node.label.length > (radius < 25 ? 8 : 11) ? node.label.slice(0,radius < 25 ? 7 : 10) + '…' : node.label}</text>
          {node.dead && <text className="node-meta" textAnchor="middle" y={radius + 14}>Dead State</text>}
        </g>;
      })}
      {travelPath && <circle ref={travel} className="travel-head" r="4" style={{ offsetPath: `path("${travelPath}")` }}/>}
    </svg>
    {editable && <div className="graph-zoom" role="group" aria-label={'Thu phóng ' + label}>
      <button type="button" aria-label="Thu nhỏ đồ thị" title="Thu nhỏ đồ thị" disabled={camera.scale <= .075} onClick={() => zoom(1 / 1.25)}>−</button>
      <output aria-label="Mức thu phóng">{Math.round(camera.scale * 100)}%</output>
      <button type="button" aria-label="Phóng lớn đồ thị" title="Phóng lớn đồ thị" disabled={camera.scale >= 4} onClick={() => zoom(1.25)}>+</button>
      <button type="button" onClick={showAll}>Vừa khung</button>
    </div>}
  </div>;
}
