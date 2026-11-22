// ============================================================================
// _vendor\domtest\structure.mjs —— 「改动前的一份 html ↔ 现在这份」DOM 结构对照（v438 修）
//
// 用途：UI 改版后确认**关键锚点没被搬走**（祖先链 / body 直属子元素顺序 / grid 子项）。
// 弹窗点不开那次（2026-11-08）就是靠它发现结构差异的：样式没坏、脚本没坏，是节点被
// 挪进了另一个容器。
//
// v438 修：原来 ① 硬写 `C:/001STAR/鸣朝伤害模拟器2`（旧盘 + 旧目录名）② 基线文件写死
// `_backup/v350-tq.html` ③ 数据清单硬写 8 个。现在：路径全部按脚本位置自推导，基线可用
// 参数指定，数据清单按**各自 html 里写了什么**现场解析（历史页面加载它当时那几张表）。
//
// 跑法：node _vendor\domtest\structure.mjs [基线 html（相对项目根）]
//       默认基线 = _backup\v350-tq.html
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { bootDom, makeReporter, ROOT } from './lib/domtest.mjs';

const BASELINE_ARG = process.argv[2];
const BASELINE = BASELINE_ARG
  ? (path.isAbsolute(BASELINE_ARG) ? BASELINE_ARG : path.join(ROOT, BASELINE_ARG))
  : path.join(ROOT, '_backup', 'v350-tq.html');
const CURRENT = path.join(ROOT, '鸣潮伤害模拟器.html');

const ANCHORS = ['axisBody', 'kpiArea', 'manualModal', 'rowDiagModal', 'recModal'];

const chain = (el) => {
  const out = [];
  let n = el;
  while (n && n.tagName !== 'BODY') {
    out.push(n.tagName.toLowerCase()
      + (n.id ? '#' + n.id : '')
      + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : ''));
    n = n.parentElement;
  }
  return out.join(' < ');
};

async function inspect(file, label) {
  if (!fs.existsSync(file)) throw new Error(`${label} 文件不存在：${file}`);
  const ctx = await bootDom({ htmlPath: file });
  const { d, built } = ctx;
  const res = { __inlined: built.inlined.length, __refs: built.dataScripts.length };
  for (const id of ANCHORS.concat(['secTarget', 'secEcho'])) {
    const el = d.getElementById(id);
    res[id] = el ? { chain: chain(el), parentTag: el.parentElement ? el.parentElement.tagName : null } : null;
  }
  res.gridChildren = [...d.querySelectorAll('.grid > *')].map((x) => x.tagName + (x.id ? '#' + x.id : '') + ':' + x.children.length + '子');
  res.bodyChildren = [...d.body.children].map((x) => x.tagName + (x.id ? '#' + x.id : '') + (x.className ? '.' + String(x.className).split(/\s+/)[0] : ''));
  res.rowCount = (d.getElementById('axisBody')?.innerHTML.match(/<tr/g) || []).length;
  await ctx.close();
  return res;
}

const rep = makeReporter('structure');
console.log('=== domtest/structure：结构对照 ===');
console.log('基线:', BASELINE);
console.log('现在:', CURRENT, '\n');

if (!fs.existsSync(BASELINE)) {
  rep.fail('基线文件不存在', BASELINE + '（用 `node _vendor\\domtest\\structure.mjs <路径>` 指定别的基线）');
  process.exit(rep.done());
}

let a, b;
try {
  a = await inspect(BASELINE, '基线');
  b = await inspect(CURRENT, '现在');
} catch (e) {
  rep.fail('装载失败', String(e && e.message || e));
  process.exit(rep.done());
}

console.log(`基线内联数据文件 ${a.__inlined}/${a.__refs} 个 ｜ 现在 ${b.__inlined}/${b.__refs} 个`
  + '（历史页面按它自己那份清单加载，数量不同是正常的）');
console.log(`轴表行数：基线 ${a.rowCount} ｜ 现在 ${b.rowCount}`);

const diffKeys = [];
for (const k of Object.keys(b)) {
  if (k.startsWith('__')) continue;
  const same = JSON.stringify(a[k]) === JSON.stringify(b[k]);
  if (!same) diffKeys.push(k);
  console.log(`\n[${k}] ${same ? '一致' : '★不同'}`);
  if (!same) {
    console.log('  基线:', JSON.stringify(a[k] === undefined ? '(基线没有这一项)' : a[k]).slice(0, 320));
    console.log('  现在:', JSON.stringify(b[k] === undefined ? '(现在没有这一项)' : b[k]).slice(0, 320));
  }
}

// 断言：当前页面的关键锚点必须都活着（基线是历史，不参与这条判定）
for (const id of ANCHORS) {
  if (b[id]) rep.ok(`#${id} 在位`, `父链 ${b[id].chain.split(' < ').slice(0, 3).join(' < ')}…`);
  else rep.fail(`#${id} 不存在`);
}
if (b.rowCount > 0) rep.ok('现在的轴表有行', `${b.rowCount} 行`);
else rep.fail('现在的轴表是空的');

console.log(`\n与基线不同的结构项：${diffKeys.length ? diffKeys.join(' ｜ ') : '（无）'}`);
console.log('（差异本身不判失败 —— 改版会改结构；这条输出是给人看的检查点，锚点丢失才判失败）');

process.exit(rep.done());
