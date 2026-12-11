# -*- coding: utf-8 -*-
"""Step 1+2 落库 v2
   无条件 → reso[阶] 静态字段：atk/crit/cdm/defIgnore/er/hp/def 数字；
                              elem:{属性:值}；skill:{类型:值}；deep/res/... 数字（同名相加）
   有条件 → reso[阶].eff = [ {z,k?,v,trig?,dur?,ly?} ]
"""
import io, json, collections, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = ROOT
rows = json.load(io.open(D + r"\_scripts\_weapon_reso.json", encoding="utf-8"))

NUM_ZONE = {"atk", "crit", "cdm", "defIgnore", "er", "hp", "def", "deep", "res"}
MAP_ZONE = {"elem", "skill"}          # elem:{属性:值} / skill:{类型:值}


def build(w):
    subs = []
    for e in w["reso"]:
        subs.append({"zone": e["zone"], "key": e["key"], "vals": e["vals"],
                     "trig": e["trig"], "dur": e["dur"], "layers": e["layers"],
                     "scope": e.get("scope", "self")})
    reso = collections.OrderedDict()
    for n in range(5):
        st, dyn = {}, []
        for s in subs:
            v = s["vals"][n] if n < len(s["vals"]) else None
            if v is None:
                continue
            is_dyn = bool(s["trig"]) or bool(s["layers"] and s["layers"] > 1)
            is_team = (s["scope"] == "team")
            z, k = s["zone"], s["key"]
            if is_dyn or is_team:
                d2 = {"z": z, "v": round(v, 4)}
                if k:
                    d2["k"] = k
                if s["trig"]:
                    d2["trig"] = s["trig"]
                if s["dur"]:
                    d2["dur"] = s["dur"]
                if s["layers"] and s["layers"] > 1:
                    d2["ly"] = s["layers"]
                if is_team:
                    d2["team"] = 1
                dyn.append(d2)
            elif z in NUM_ZONE:
                st[z] = round(st.get(z, 0) + v, 4)
            elif z in MAP_ZONE and k:
                mp = st.setdefault(z, {})
                mp[k] = round(mp.get(k, 0) + v, 4)
            # 无条件的 effectdeep/effect 等（罕见）也放 eff，运行时按常驻处理
            elif z:
                dyn.append({"z": z, "v": round(v, 4), **({"k": k} if k else {})})
        st = collections.OrderedDict(sorted(st.items()))
        if dyn:
            st["eff"] = dyn
        reso[str(n + 1)] = st
    return reso


out = []
for w in rows:
    sub = w.get("sub") or {"k": "", "v": 0}
    out.append({"n": w["name"], "t": w["type"], "s": w["star"], "w": w["white"],
                "k": sub["k"], "v": sub["v"], "reso": build(w)})

io.open(D + r"\_scripts\_weapon_full.json", "w", encoding="utf-8").write(
    json.dumps(out, ensure_ascii=False, indent=1))

print("已生成 %d 把完整 reso\n" % len(out))
for x in out:
    print("%d★ %-14s %-5s 白%-6s %s" % (x["s"], x["n"], x["t"], x["w"],
                                        x["k"] + ("%.0f%%" % (x["v"] * 100)) if x["k"] else "-"))
print("\n--- 样例（阶1 / 阶5）---")
for nm in ("焰光裁定", "苍鳞千嶂", "宙算仪轨", "千般渡", "海的呢喃"):
    x = next((a for a in out if a["n"] == nm), None)
    if not x:
        continue
    print("\n### %d★ %s" % (x["s"], x["n"]))
    for k in ("1", "5"):
        print("  阶%s: %s" % (k, json.dumps(x["reso"][k], ensure_ascii=False)))
