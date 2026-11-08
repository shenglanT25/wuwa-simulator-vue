# -*- coding: utf-8 -*-
"""把某个角色的规范条目写回 角色-技能.js（DATA_SKILLS_DB 里的对应 key）。

用法： python apply_char.py 景燃
"""
import io, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import emit_table as E

FILES = [
    r"C:\001-game-ww\数据-新\角色-技能.js",
    r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\data\角色-技能.js",
]


def span_of_key(s, name):
    """定位 "name": [ ... ] 的下标区间（返回 list 的起止下标）"""
    i = s.index('"%s"' % name)
    j = s.index("[", i)
    depth, instr, esc = 0, False, False
    for k in range(j, len(s)):
        c = s[k]
        if esc:
            esc = False; continue
        if c == "\\":
            esc = True; continue
        if c == '"':
            instr = not instr; continue
        if instr:
            continue
        if c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if depth == 0:
                return j, k
    raise ValueError("unbalanced")


def main(name):
    entries = E.build(name)
    if entries is None:
        print("解析失败:", name); return
    nb = [x["code"] for x in entries if x.get("noBuff")]
    print("生成 %d 条；标注不吃增伤: %s" % (len(entries), nb or "无"))
    payload = json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    for path in FILES:
        if not os.path.exists(path):
            print("  跳过(不存在):", path); continue
        s = io.open(path, encoding="utf-8").read()
        try:
            j, k = span_of_key(s, name)
        except ValueError:
            print("  跳过(没找到 key):", path); continue
        ns = s[:j] + payload + s[k+1:]
        io.open(path, "w", encoding="utf-8", newline="\n").write(ns)
        print("  已写回:", path)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if a:
        main(a[0])
    else:
        print(__doc__)
