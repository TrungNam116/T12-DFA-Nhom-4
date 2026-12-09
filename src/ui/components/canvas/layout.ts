import type { Point } from '../../../core/model/dfa';

export interface DiagramNode {
  id: string;
  label: string;
  initial?: boolean;
  accepting?: boolean;
  dead?: boolean;
  unreachable?: boolean;
  position?: Point;
}
export interface DiagramEdge { from: string; to: string; symbol: string }
export const edgeKey = (from: string, to: string) => JSON.stringify([from, to]);
export const WIDTH = 560;

export function layout(nodes: DiagramNode[], compact: boolean, freePositions = false) {
  const columns = nodes.length <= 5 ? Math.max(1, nodes.length) : Math.min(6, Math.ceil(Math.sqrt(nodes.length * 1.7)));
  const rows = Math.ceil(nodes.length / columns);
  const height = Math.max(compact ? 205 : 245, rows * 111 + 46);
  const radius = nodes.length >= 6 ? 23 : 29;
  const clamp = ({ x, y }: Point) => ({
    x: Math.max(radius + 44, Math.min(WIDTH - radius - 14, x)),
    y: Math.max(radius + 48, Math.min(height - radius - 22, y)),
  });
  const points = new Map(nodes.map((node, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = columns === 1 ? WIDTH / 2 : 87 + (WIDTH - 161) * col / (columns - 1);
    const y = rows === 1 ? height * .55 : 82 + row * 105;
    const point = node.position ?? { x, y };
    return [node.id, freePositions ? point : clamp(point)];
  }));
  return { points, height, radius };
}

export function edgeGeometry(from: Point, to: Point, r: number, loop: boolean, reverse: boolean, span: boolean) {
  if (loop) {
    const { x, y } = from;
    return {
      path: `M ${x - r * .49},${y - r * .87} C ${x - r * 1.75},${y - r * 2.85} ${x + r * 1.75},${y - r * 2.85} ${x + r * .49},${y - r * .87}`,
      label: { x, y: y - r * 2.49 },
      start: from, end: to,
    };
  }
  const dx = to.x - from.x, dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  const angle = distance === 1 && dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx);
  const bend = span ? Math.min(distance * .31, 117) : reverse ? Math.min(distance * .34, 45) : 0;
  const control = { x: (from.x + to.x) / 2 + Math.sin(angle) * bend, y: (from.y + to.y) / 2 - Math.cos(angle) * bend };
  function rim(origin: Point, toward: Point, offset: number) {
    const d = Math.atan2(toward.y - origin.y, toward.x - origin.x);
    return { x: origin.x + Math.cos(d) * (r + offset), y: origin.y + Math.sin(d) * (r + offset) };
  }
  const start = rim(from, control, 1), end = rim(to, control, 2);
  const t = span ? .35 : .5;
  const u = 1 - t;
  const label = {
    x: u * u * start.x + 2 * u * t * control.x + t * t * end.x + Math.sin(angle) * 10,
    y: u * u * start.y + 2 * u * t * control.y + t * t * end.y - Math.cos(angle) * 10 + 4,
  };
  return { path: `M ${start.x},${start.y} Q ${control.x},${control.y} ${end.x},${end.y}`, label, start: from, end: to };
}
