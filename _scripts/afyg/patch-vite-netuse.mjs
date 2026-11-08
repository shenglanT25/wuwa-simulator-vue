// 补丁：vite 在 Windows 上用 exec('net use') 探测网络盘符，DSH 沙箱会以 spawn EPERM 拒绝。
// 把这一次调用短路掉即可（只影响「网络盘符 → UNC 路径」的映射，本地开发用不到）。
// 幂等：重复跑不会重复打补丁。重装 node_modules 后需要重跑一次。
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'C:/001STAR/鸣朝伤害模拟器2/_vendor/afyg-app/wuwa-afyg-tool-main';
const files = [
  'node_modules/vite/dist/node/chunks/node.js',
  'node_modules/vite/dist/node/cli.js',
];

let patched = 0;
for (const rel of files) {
  const p = join(ROOT, rel);
  let s;
  try {
    s = readFileSync(p, 'utf8');
  } catch {
    continue;
  }
  if (s.includes('if (false) exec("net use"')) {
    console.log('已打过补丁:', rel);
    continue;
  }
  if (!s.includes('exec("net use"')) {
    console.log('无 net use 调用:', rel);
    continue;
  }
  const next = s.split('exec("net use"').join('if (false) exec("net use"');
  writeFileSync(p, next, 'utf8');
  patched++;
  console.log('已打补丁:', rel);
}
console.log('本次补丁数:', patched);
