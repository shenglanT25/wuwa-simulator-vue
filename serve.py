#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
鸣潮伤害模拟器 · 本地写回服务（P9）
  python serve.py            # 默认 http://127.0.0.1:8777/
  python serve.py 9000       # 指定端口

作用：
  1) 用 http 打开模拟器（默认首页 = 鸣潮伤害模拟器.html）
  2) 页面里的「保存源数据」会 POST /api/save，直接写回 data\*.js
     写之前自动备份到 _backup\data历史\<文件名>.<时间戳>.bak
"""
import json, os, re, shutil, sys, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
BAK_DIR = os.path.join(ROOT, "_backup", "data历史")
SAFE_NAME = re.compile(r"^[^/\\]+\.js$")

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self):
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
    print("=" * 52)
    print(" 鸣潮伤害模拟器 · 写回服务")
    print(" 打开: http://127.0.0.1:%d/" % port)
    print(" 数据目录:", DATA_DIR)
    print(" 备份目录:", BAK_DIR)
    print(" Ctrl+C 停止")
    print("=" * 52)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
