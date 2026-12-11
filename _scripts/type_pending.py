# -*- coding: utf-8 -*-
"""修正 classify 的 BAD 判据：
   1) dt 为 None（_pick_type 没识别出类型）-> 不算冲突
   2) 「段号归属」再收：desc 那句若带「第N段」而本行段号不同/本行无段号 -> 属于别行，不算冲突
   3) 本行有段号、desc 那句也带同样段号 -> 才认为那句属于本行
"""
import io, re, sys, collections, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import parse_skills as P
import emit_table as E
try:
    from type_normal import NORMAL
except Exception:
    NORMAL = set()

SEG = re.compile(r"第([一二三四五六七八九十1-9]|10)段")
NUM = {"一": "1", "二": "2", "三": "3", "四": "4", "五": "5", "六": "6",
       "七": "7", "八": "8", "九": "9", "十": "10"}


def hints(x):
    if not x:
        return []
    c = []
    for k, v in E.NAME_PREFIX:
        if x.startswith(k):
            c.append(v)
    if "·" in x:
        last = x.split("·")[-1]
        for k, v in E.NAME_PREFIX:
            if last == k:
                c.append(v)
    return c


def rn_seg_of(rn):
    m = SEG.search(E.base_of(rn))
    return NUM.get(m.group(1), m.group(1)) if m else None


def analyze(it):
    t, s, rn = it.get("type", ""), it.get("sname", ""), it.get("name", "")
    d = it.get("desc", "") or ""
    core = E.base_of(rn)
    rn_n = rn_seg_of(rn)
    pos = d.find(core) if core else -1
    seg = d[pos:pos + 130] if pos >= 0 else d[:130]
    m = re.search(r"(?:视为|此次伤害为|该技能伤害为|且此伤害为|此伤害为|本次伤害为)([^，。\n、]{0,10}?)伤害", seg)
    if m:
        dt = E._pick_type(m.group(1))
        if dt is None:
            return ("OK", "")
        pre = seg[:m.start()]
        sgs = [NUM.get(x, x) for x in SEG.findall(pre)]
        if sgs and rn_n is None:
            return ("OK", "desc 说的是第%s段，本行无段号" % "/".join(sgs))
        if sgs and rn_n not in sgs:
            return ("OK", "desc 说的是第%s段，不是本行(第%s段)" % ("/".join(sgs), rn_n))
        if dt == t:
            return ("OK", "desc 明说 %s，与 type 一致" % dt)
        return ("BAD", "desc 明说 %s，但 type=%s" % (dt, t))
    hs = hints(s) + hints(rn)
    if hs and t not in hs:
        return ("SUSP", "desc 无明说，sname 线索 %s != type %s" % ("/".join(sorted(set(hs))), t))
    return ("OK", "")


def run():
    db = P.load_db()
    names = sorted({(v.get("name") or "").strip() for v in db.values() if (v.get("name") or "").strip()})
    rows = []
    for nm in names:
        try:
            ents = E.build(nm) or []
        except Exception:
            continue
        for it in ents:
            if it.get("tsrc") == "OV":
                continue          # 已人工确认的特例，不再报
            if (nm, it.get("group", ""), it.get("name", "")) in NORMAL:
                continue          # 已核：技能名与实际伤害类型不同名，属机制
            if it.get("type") == "协奏":
                continue          # 延奏统一标协奏（规则），不是错
            st, why = analyze(it)
            if st in ("BAD", "SUSP"):
                rows.append((st, nm, it["code"], it.get("name", ""), it.get("sname", ""),
                             it.get("type", ""), it.get("tsrc", ""), why))
    o = ["# type 待核清单（%d 条）" % len(rows), ""]
    o.append("| 判定 | 角色 | code | 行名 | sname | type | 来源 | 说明 |")
    o.append("|---|---|---|---|---|---|---|---|")
    for r in rows:
        o.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % r)
    o.append("")
    o.append("BAD = desc 明说与 type 冲突（候选真错）；SUSP = desc 无明说且 sname 线索与 type 矛盾")
    io.open(os.path.join(ROOT, "_docs", "type待核.md"),
            "w", encoding="utf-8", newline="\n").write("\n".join(o))
    return collections.Counter(x[0] for x in rows)


if __name__ == "__main__":
    print(run())
