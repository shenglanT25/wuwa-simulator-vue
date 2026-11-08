// 加一个「JS 异常可见化」浮层：未捕获异常/内联 onclick 抛错都会显示在右下角
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/鸣潮伤害模拟器.html';
let s = fs.readFileSync(p, 'utf8');

const anchor = 'if (!loadState()) loadDefaultAxis();\n    if (typeof renderTargetPanel === "function") renderTargetPanel();\n    BOOTED = true;';
if (!s.includes(anchor)) {
  console.log('MISS anchor');
  process.exit(1);
}

const inject = `${anchor}

    // ============================================================
    //  前端异常可见化（v353）
    // ------------------------------------------------------------
    //  内联 onclick 里抛的错会被浏览器吞掉，只表现为「点了没反应」。
    //  这里把未捕获异常直接显示在右下角，方便用户把错误原文贴回来。
    //  最多显示 3 条，点一下可关闭。
    // ============================================================
    (function () {
      var shown = 0;
      window.addEventListener("error", function (e) {
        if (shown >= 3) return;
        shown++;
        try {
          var box = document.getElementById("__errBox");
          if (!box) {
            box = document.createElement("div");
            box.id = "__errBox";
            box.onclick = function () { box.remove(); };
            box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:99999;max-width:560px;"
              + "background:#2a1414;color:#ffb4b4;border:1px solid #7a2b2b;border-radius:8px;"
              + "padding:10px 12px;font:12px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap;"
              + "box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer";
            document.body.appendChild(box);
          }
          var where = ((e.filename || "").split("/").pop() || "") + ":" + (e.lineno || "?");
          box.textContent += "[JS 异常] " + (e.message || (e.error && e.error.message) || "unknown")
            + "\\n  " + where + "\\n（点一下关闭）\\n\\n";
        } catch (_) { }
      }, true);
    })();`;

s = s.replace(anchor, inject);
fs.writeFileSync(p, s, 'utf8');
console.log('injected, new size', s.length);
