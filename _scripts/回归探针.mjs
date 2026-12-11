
import fs from "node:fs/promises";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 2026-11-08：工作区迁到 C:\002START。路径不再写死，按本文件位置推导到项目根
// （_scripts/ 的上一级），以后整目录搬家不用再改这里。
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function mkEl(id = "") {
  const el = {
    id, style: {}, dataset: {}, children: [], value: "", checked: false, disabled: false,
    textContent: "", innerHTML: "", outerHTML: "", className: "", scrollTop: 0, scrollLeft: 0,
    offsetWidth: 800, offsetHeight: 300, clientWidth: 800, clientHeight: 300,
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    appendChild(c) { el.children.push(c); return c; }, append(...cs) { el.children.push(...cs); },
    removeChild(){}, remove(){}, insertBefore(c){ el.children.push(c); return c; },
    addEventListener(){}, removeEventListener(){}, dispatchEvent(){ return true; },
    focus(){}, blur(){}, click(){}, select(){},
    setAttribute(){}, getAttribute(){ return null; }, removeAttribute(){}, hasAttribute(){ return false; },
    querySelector(){ return mkEl("qs"); }, querySelectorAll(){ return []; },
    getBoundingClientRect(){ return { width: 800, height: 300, top: 0, left: 0, bottom: 300, right: 800 }; },
    insertAdjacentHTML(){}, scrollIntoView(){}, closest(){ return null; }, contains(){ return false; },
    getContext(){ return { clearRect(){}, fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, fill(){}, arc(){}, fillText(){}, measureText(){ return { width: 10 }; }, save(){}, restore(){}, translate(){}, rotate(){}, scale(){}, setTransform(){} }; },
    getElementsByTagName(){ return []; }, getElementsByClassName(){ return []; },
    parentNode: null, firstChild: null, lastChild: null, nextSibling: null, previousSibling: null, childNodes: [],
  };
  return el;
}

export async function boot(file = "鸣潮伤害模拟器.html") {
  const html = await fs.readFile(path.join(WS, file), "utf8");
  const inline = [];
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) inline.push(m[1]);

  const elCache = new Map();
  const doc = {
    getElementById(id) { if (!elCache.has(id)) elCache.set(id, mkEl(id)); return elCache.get(id); },
    querySelector(s) { return mkEl(s); }, querySelectorAll() { return []; },
    getElementsByClassName() { return []; }, getElementsByTagName() { return []; },
    createElement(t) { return mkEl(t); }, createTextNode(t) { return { textContent: t }; },
    createDocumentFragment() { return mkEl("frag"); },
    addEventListener(){}, removeEventListener(){},
    body: mkEl("body"), head: mkEl("head"), documentElement: mkEl("html"),
    title: "", readyState: "complete", cookie: "",
  };
  const g = {
    console,
    document: doc,
    echarts: {
      init: () => ({ setOption(){}, resize(){}, dispose(){}, on(){}, off(){}, getOption(){ return {}; }, showLoading(){}, hideLoading(){}, getWidth: () => 800, getHeight: () => 300 }),
      graphic: {
        LinearGradient: class { constructor(){} },
        RadialGradient: class { constructor(){} },
      },
      color: { lerp: () => "#fff" },
      registerTheme(){},
    },
    localStorage: { _d: new Map(), getItem(k){ return this._d.has(k) ? this._d.get(k) : null; }, setItem(k,v){ this._d.set(k, String(v)); }, removeItem(k){ this._d.delete(k); }, clear(){ this._d.clear(); } },
    navigator: { userAgent: "node", language: "zh-CN" },
    location: { href: pathToFileURL(path.join(WS, "x.html")).href, search: "", hash: "" },
    setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){},
    requestAnimationFrame: () => 0, cancelAnimationFrame(){},
    matchMedia: () => ({ matches: false, addEventListener(){} }),
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    alert(){}, confirm: () => true, prompt: () => null,
    addEventListener(){}, removeEventListener(){}, dispatchEvent(){ return true; },
    Blob: class {}, URL: { createObjectURL: () => "blob:", revokeObjectURL(){} },
    fetch: () => Promise.reject(new Error("no fetch")),
    performance: { now: () => Date.now() },
    screen: { width: 1600, height: 900 },
    innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1,
    JSON, Math, Date, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Promise,
    isNaN, parseFloat, parseInt, encodeURIComponent, decodeURIComponent, structuredClone,
  };
  g.window = g; g.globalThis = g; g.self = g;
  const ctx = vm.createContext(g);

  // 2026-11-15（v362 B0）：新增两个声明文件（引擎已 <script> 载入，探针必须同步，否则 DATA_STATES 缺失）
  // 2026-11-18（v400）：新增乘区词表 data\枚举-乘区.js（引擎运行时按它断言乘区合法性）
  // ★ v421 迁移批 4-7：新增 `方案-配装.js`（配装源表）与 `效应-倍率.js`（倍率函数表，非写回文件）
  // ★ v496（J-8 批1）：新增 `怪物-数据.js`（怪物数值表；引擎 4 处真读 + 防御出处）——
  //   **探针必须与 html 的 `<script src>` 同步**，否则 `DATA_MONSTERS` 缺失，
  //   `targetDefaults()` 会静默回落到旧硬编码常量（数字恰好相同，但 C540/C541 会立刻red出来）。
  const dataFiles = ["角色-面板.js","角色-技能.js","增益-BUFFS.js","声骸-套装.js","声骸-首位.js","武器-数据.js","枚举-声骸.js","枚举-效应.js","枚举-乘区.js","效应-倍率.js","机制-状态.js","机制-修正.js","方案-预设.js","方案-配装.js","声骸-推荐.js","怪物-数据.js"];
  for (const f of dataFiles) {
    const code = await fs.readFile(path.join(WS, "data", f), "utf8");
    vm.runInContext(code, ctx, { filename: f });
  }
  const errs = [];
  try {
    for (const code of inline) vm.runInContext(code, ctx, { filename: "inline.js" });
  } catch (e) {
    errs.push(String(e && e.stack || e).split("\n").slice(0, 4).join("\n"));
  }
  const run = (expr) => vm.runInContext(expr, ctx);
  return { ctx, run, errs, doc };
}
