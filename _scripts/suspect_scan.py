# -*- coding: utf-8 -*-
"""可疑行扫描器（工具脚本，固定路径）。
   输出：C:\\Users\\MYW\\AppData\\Local\\Temp\\susp.txt
   用途：改解析器后只需看这份清单是否变化，不必全量回归。
"""
import io, sys, re, collections
sys.path.insert(0, r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_scripts")
import parse_skills as P
import emit_table as E


def hint_of(s):
    """sname 能推出的 type 候选"""
    if not s:
        return []
    cand = []
    for k, v in E.NAME_PREFIX:
        if s.startswith(k):
            cand.append(v)
    if "·" in s:
        last = s.split("·")[-1]
        for k, v in E.NAME_PREFIX:
            if last == k:
                cand.append(v)
    return cand


def scan(write=True):
    db = P.load_db()
    names = sorted({(v.get("name") or "").strip() for v in db.values() if (v.get("name") or "").strip()})
    src_cnt = collections.Counter()
    susp = []
    for nm in names:
        try:
            for it in (E.build(nm) or []):
                src_cnt[it.get("tsrc", "")] += 1
                if it.get("tsrc") == "OV":
                    continue          # 已人工确认的特例
                s, t = it.get("sname", ""), it.get("type", "")
                h = hint_of(s)
                if h and t not in h:
                    susp.append((nm, it.get("code"), it.get("name"), s, t, it.get("tsrc", "")))
        except Exception as ex:
            susp.append((nm, "-", "EXC: %s" % ex, "", "", ""))
    if not write:
        return src_cnt, susp
    o = ["== 来源分布 =="]
    for k, n in sorted(src_cnt.items(), key=lambda x: -x[1]):
        o.append("  %-5s %5d" % (k or "(空)", n))
    o.append("")
    o.append("== sname 有类型线索但 type 不符（共 %d）==" % len(susp))
    by_char = collections.Counter(x[0] for x in susp)
    for k, n in by_char.most_common():
        o.append("  %-16s %3d" % (k, n))
    o.append("")
    for row in susp:
        o.append("  [%s] %s %s | sname=%r type=%s 来源=%s" % row)
    io.open(r"C:\Users\MYW\AppData\Local\Temp\susp.txt", "w", encoding="utf-8", newline="\n").write("\n".join(o))
    return src_cnt, susp


if __name__ == "__main__":
    c, s = scan()
    print("来源分布:", dict(c))
    print("可疑行:", len(s))
