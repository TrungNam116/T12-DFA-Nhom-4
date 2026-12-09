import { benchmarkCases, runBenchmark, sizes } from '../src/core/samples/benchmark';

const rows = sizes.flatMap(n => benchmarkCases(n).flatMap(scenario => runBenchmark(scenario)));
const output = ['| n | Kịch bản | Thuật toán | Kết luận | Cặp/ô | Cạnh | Thao tác | Trung vị ms |', '|---:|---|---|---|---:|---:|---:|---:|'];
for (const row of rows) output.push('| ' + [row.n, row.scenario, row.algorithm, row.equivalent ? '=' : '≠', row.statesVisited, row.transitionsEvaluated, row.operationsCount, row.durationMs.toFixed(3)].join(' | ') + ' |');
console.log(output.join('\n'));
