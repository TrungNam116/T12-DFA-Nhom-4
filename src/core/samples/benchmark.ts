import { algorithmNames, compareDfas } from '../algorithms/compare';
import { cycle, singleton } from './fixtures';
import type { Metrics } from '../algorithms/shared';

export const sizes = [5, 10, 20, 40, 80];
export interface BenchRow extends Metrics { n: number; scenario: string; algorithm: string; equivalent: boolean }
export interface BenchCase { n: number; scenario: string; left: ReturnType<typeof cycle>; right: ReturnType<typeof cycle> }

/** Mỗi lần nhấn a tăng đồng thời hai chỉ số modulo n và n−1, nên đạt đủ n(n−1) cặp. */
export function benchmarkCases(n: number): BenchCase[] {
  return [
    { n, scenario: 'Tương đương', left: cycle(n, [0]), right: cycle(n, [0], 'p') },
    { n, scenario: 'Khác biệt muộn', left: singleton(n - 1), right: cycle(n) },
    { n, scenario: 'Tích nguyên tố cùng nhau', left: cycle(n), right: cycle(n - 1) },
  ];
}

export function runBenchmark({ n, scenario, left, right }: BenchCase, runs = 7): BenchRow[] {
  compareDfas(left, right, false);
  const iterations = Array.from({ length: runs }, () => compareDfas(left, right, false).results);
  return iterations[0].map((result, index) => {
    const sorted = iterations.map(row => row[index].metrics.durationMs).sort((a, b) => a - b);
    return { ...result.metrics, durationMs: sorted[Math.floor(sorted.length / 2)], n, scenario, algorithm: algorithmNames[index], equivalent: result.isEquivalent };
  });
}
