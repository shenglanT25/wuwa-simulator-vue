// 卡卡罗两条数据修正（依据 nanoka 官方技能文本）
// 1) 变01「幻影蚀刻」：596.43% 是【共鸣解放伤害】，type 由 变奏 → 共鸣解放
// 2) 延1「掠影奇袭」：文本「195.98% + 391.96% 攻击」= 一次释放两段都生效，mult 应为 587.94，hits 两段
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/data/角色-技能.js';
let s = fs.readFileSync(p, 'utf8');
const orig = s;

const a1 = '"code":"变01","name":"技能伤害","group":"幻影蚀刻","sname":"幻影蚀刻","type":"变奏"';
const b1 = '"code":"变01","name":"技能伤害","group":"幻影蚀刻","sname":"幻影蚀刻","type":"共鸣解放"';

const a2 = '"name":"掠影奇袭","group":"掠影奇袭","sname":"掠影奇袭","type":"协奏","elem":"导电","mult":391.96';
const b2 = '"name":"掠影奇袭","group":"掠影奇袭","sname":"掠影奇袭","type":"协奏","elem":"导电","mult":587.94';

const a3 = '"mult":587.94,"desc":"掠影奇袭';   // 用于定位 hits 的上下文
let n = 0;
if (s.includes(a1)) { s = s.replace(a1, b1); n++; console.log('OK 变01 type → 共鸣解放'); }
else console.log('MISS 变01');

if (s.includes(a2)) { s = s.replace(a2, b2); n++; console.log('OK 延1 mult 391.96 → 587.94'); }
else console.log('MISS 延1 mult');

// 延1 的 hits：[391.96] → [195.98,391.96]（只在掠影奇袭那条上改）
const hit = '"mult":587.94,"desc":"掠影奇袭\\n卡卡罗召唤猎杀影';
const idx = s.indexOf(hit);
if (idx >= 0) {
  const tail = s.slice(idx, idx + 900);
  const fixed = tail.replace('"hits":[391.96]', '"hits":[195.98,391.96]');
  if (fixed !== tail) { s = s.slice(0, idx) + fixed + s.slice(idx + 900); n++; console.log('OK 延1 hits → [195.98,391.96]'); }
  else console.log('MISS 延1 hits');
} else console.log('MISS 延1 hits 上下文');

if (s === orig) { console.log('未改动'); process.exit(1); }
fs.writeFileSync(p, s, 'utf8');
console.log('已写入，改动处数:', n);
