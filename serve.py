#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
鸣潮伤害模拟器 · 本地写回服务（P9）
  python serve.py            # 默认 http://127.0.0.1:8777/
  python serve.py 9000       # 指定端口

作用：
  1) 用 http 打开模拟器（默认首页 = 鸣潮伤害模拟器.html）
  2) 页面里的「保存源数据」会 POST /api/save，直接写回 data\*.js
     写之前自动备份到 _backup\data历史\<文件名>.<时间戳>.bak
  3) 写回接口带 Origin 白名单（v434）：只认 file:// 双击打开（Origin: null）
     与本服务页面（http://127.0.0.1:<端口> / http://localhost:<端口>），其余来源 403
"""
import json, os, re, shutil, sys, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
BAK_DIR = os.path.join(ROOT, "_backup", "data历史")
SAFE_NAME = re.compile(r"^[^/\\]+\.js$")

# v434 审视批 1（R4）：写回接口 Origin 白名单。
# 只放行两种正常使用方式：双击 file:// 打开（浏览器发 Origin: null）与本服务自己 serve 的页面。
# 端口不写死：__main__ 里按实际启动端口覆盖 Handler.allowed_origins。
def _origins_for(port):
    return {"null", "http://127.0.0.1:%d" % port, "http://localhost:%d" % port}

class Handler(SimpleHTTPRequestHandler):
    allowed_origins = _origins_for(8777)   # 默认端口兜底；启动时按实际端口覆盖

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def origin_ok(self):
        origin = self.headers.get("Origin")
        # 无 Origin 头 = 非浏览器请求（curl/脚本）或部分同源请求：不构成跨域攻击面，放行；
        # 带 Origin 的一律查白名单（浏览器不允许网页脚本伪造 Origin）。
        return origin is None or origin in self.allowed_origins

    def end_headers(self):
        # v434：不再对任意来源发 ACAO:*；只对白名单内的 Origin 回显允许（"null" 对应 file:// 双击打开）
        origin = self.headers.get("Origin")
        if origin is not None and origin in self.allowed_origins:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self):
        if not self.origin_ok():
            self.send_json(403, {"ok": False, "err": "origin not allowed"})
            return
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            self.path = "/鸣潮伤害模拟器.html"
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/save":
            self.send_json(404, {"ok": False, "err": "unknown endpoint"})
            return
        if not self.origin_ok():
            self.send_json(403, {"ok": False, "err": "origin not allowed"})
            return
        try:
            n = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(n).decode("utf-8"))
            name = str(payload.get("name", ""))
            content = payload.get("content", "")
            if not SAFE_NAME.match(name):
                self.send_json(400, {"ok": False, "err": "bad file name: " + name})
                return
            path = os.path.join(DATA_DIR, name)
            if not os.path.isfile(path):
                self.send_json(400, {"ok": False, "err": "not found in data/: " + name})
                return
            os.makedirs(BAK_DIR, exist_ok=True)
            if "window." not in content[:400]:
                self.send_json(400, {"ok": False, "err": "content does not look like a data js (no window. in first 400 chars)"})
                return
            if os.path.getsize(path) > 0:
                stamp = time.strftime("%Y%m%d-%H%M%S")
                shutil.copy2(path, os.path.join(BAK_DIR, name + "." + stamp + ".bak"))
            with open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(content)
            self.send_json(200, {"ok": True, "name": name, "bytes": len(content.encode("utf-8"))})
        except Exception as e:
            self.send_json(500, {"ok": False, "err": str(e)})

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8777
    Handler.allowed_origins = _origins_for(port)   # v434：Origin 白名单跟随实际启动端口
    print("=" * 52)
    print(" 鸣潮伤害模拟器 · 写回服务")
    print(" 打开: http://127.0.0.1:%d/" % port)
    print(" 数据目录:", DATA_DIR)
    print(" 备份目录:", BAK_DIR)
    print(" Ctrl+C 停止")
    print("=" * 52)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
