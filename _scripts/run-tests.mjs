import { runAll, print } from './test-engine.mjs';

const report = await runAll();
const ok = print(report);
process.exitCode = ok ? 0 : 1;
