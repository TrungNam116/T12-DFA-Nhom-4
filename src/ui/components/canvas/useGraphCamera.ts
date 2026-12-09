import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { Point } from '../../../core/model/dfa';
import { WIDTH } from './layout';

export interface GraphCamera {
  center: Point;
  scale: number;
}

export function useGraphCamera(svg: RefObject<SVGSVGElement | null>, points: ReadonlyMap<string, Point>, height: number, editable: boolean) {
  const [size, setSize] = useState({ width: WIDTH, height });
  const [camera, setCamera] = useState<GraphCamera>();
  useLayoutEffect(() => {
    const element = svg.current;
    if (!editable || !element || typeof ResizeObserver === 'undefined') return;
    const observe = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observe.observe(element);
    return () => observe.disconnect();
  }, [editable, svg]);

  let left = 0, top = 0, right = WIDTH, bottom = height;
  for (const point of points.values()) {
    left = Math.min(left, point.x - 72);
    right = Math.max(right, point.x + 50);
    top = Math.min(top, point.y - 77);
    bottom = Math.max(bottom, point.y + 46);
  }
  const fit: GraphCamera = {
    center: { x: (left + right) / 2, y: (top + bottom) / 2 },
    scale: Math.min(size.width / (right - left), size.height / (bottom - top), 2.4),
  };
  const naturalScale = Math.min(1, size.width / WIDTH);
  const defaultCamera: GraphCamera = points.size >= 7 && fit.scale < naturalScale ? {
    center: { x: left + size.width / naturalScale / 2, y: top + size.height / naturalScale / 2 },
    scale: naturalScale,
  } : fit;
  const current = camera ?? defaultCamera;
  const viewWidth = size.width / current.scale;
  const viewHeight = size.height / current.scale;
  const viewBox = editable
    ? [current.center.x - viewWidth / 2, current.center.y - viewHeight / 2, viewWidth, viewHeight].join(' ')
    : `0 0 ${WIDTH} ${height}`;

  function zoom(by: number) {
    setCamera({ ...current, scale: Math.max(.075, Math.min(4, current.scale * by)) });
  }

  return { current, setCamera, zoom, showAll: () => setCamera(fit), viewBox };
}
