# -*- coding: utf-8 -*-
"""生成 data/声骸-套装.js（33 个合鸣，官方原文）+ 更新 data/声骸-首位.js 的 DATA_SET_4C。
   约定：
     id       —— 保留现有拼音 id（存档兼容），新合鸣用新拼音/短 id
     name     —— 官方合鸣名（去「（合鸣）」）
     p2/p5    —— 2/5 件套原文（p2 必须含属性名，供 HTML 的 p2.includes(elem) 用）
     p1/p3    —— 1/3 件套原文（新增）
     zones    —— 标注适用的属性/机制（沿用旧字段，HTML 未强依赖）
     DATA_SET_4C —— {合鸣id: [声骸中文名, ...]}，供 4C 下拉过滤
"""
import io, json, os, re, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    if not _EXT:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return _EXT


def strip(h):
    return (re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or ""))
            .replace("&middot;", "·").replace("&nbsp;", " ").strip())


def norm(s):
    return re.sub(r"[（(](合鸣|声骸)[)）]", "", (s or "")).strip()


OLD_ID = {
    "此间永驻之光": "yongzhu", "浮星祛暗": "fuxing", "流金溯真之式": "liujin",
    "轻云出月": "qingyun", "隐世回光": "yinshi", "沉日劫明": "chenri",
    "清邪荡煞之心": "qingxie", "剪心辑梦之影": "jianxin", "长路启航之星": "clqz",
    "命理崩毁之弦": "mlhy", "羽落空尘之歌": "ylhc", "流云逝尽之空": "lyjs",
    "衔梦照世之心": "xmzs", "镜影流电之瞬": "jyld", "斑驳粉饰之沫": "bbfs",
    "雪落无声之愿": "xlls",
}
def new_id(nm):
    """新合鸣的 id：取拼音首字母风格短 id（稳定、唯一）"""
    tbl = {
        "凝夜白霜": "nybs", "熔山裂谷": "rslg", "彻空冥雷": "ckml", "啸谷长风": "xgcf",
        "不绝余音": "bjy", "凌冽决断之心": "lljdzx", "高天共奏之曲": "gtgzzq",
        "幽夜隐匿之帷": "yyynzw", "无惧浪涛之勇": "wjltzy",
        "奔狼燎原之焰": "bllyzy", "愿戴荣光之旅": "ydrgzl", "逆光跃彩之约": "ygyczy",
        "星构寻辉之环": "xgxhz", "听唤语义之愿": "thyyzy", "息界同调之律": "xjtdzl",
        "荣斗铸锋之冠": "rdzfzg", "焚羽猎魔之影": "fylmzy", "冥途夜行之灯": "mtyxzd",
        "失序彼岸之梦": "sxbazm", "碎梦亡鬼之魇": "smwgzy",
    }
    # 兜底：用 crc32 保证跨次运行稳定（不用 hash()，它有随机盐）
    import zlib
    return tbl.get(nm, "h%05d" % (zlib.crc32(nm.encode("utf-8")) % 100000))


def main():
    W = os.path.join(_ext_root(), "鸣潮Wiki数据")
    # ---------- 读合鸣 ----------
    res = json.load(io.open(W + r"\合鸣效果_Resonance.json", encoding="utf-8"))
    echoes = {}
    for k, v in res.items():
        nm = norm(v.get("name"))
        txt = ""
        for m in (v.get("content") or {}).get("modules") or []:
            for c in m.get("components") or []:
                if "合鸣效果" in (c.get("title") or "") and c.get("content"):
                    txt = strip(c["content"])
        # 不消耗前缀地拆分：(2件套) 前的文本保留在同一段里，事后再去掉残留的合鸣名
        parts = re.split(r"[（(](\d)件套[)）]", txt)
        piece = {}
        for i in range(1, len(parts) - 1, 2):
            body = parts[i + 1].strip()
            # 去掉"下一段的合鸣名"残留（如 "冷凝伤害提升10% 凝夜白霜"）
            if i + 2 < len(parts):
                body = re.sub(r"\s*" + re.escape(nm) + r"\s*$", "", body).strip()
            piece[parts[i]] = body
        if len(parts) == 3 and not piece:
            piece["2"] = parts[2].strip()
        echoes[nm] = {"id": k, "name": nm, "piece": piece, "raw": txt}

    # ---------- 现有 id（存档兼容） ----------

    # ---------- zones 推断（属性名出现即列入） ----------
    ELEMS = ["衍射", "湮灭", "气动", "热熔", "冷凝", "导电", "声骸技能", "重击", "普攻",
             "共鸣解放", "共鸣技能", "暴击", "攻击"]
    def zones_of(e):
        z = [x for x in ELEMS if x in e["raw"]]
        return z or ["通用"]

    # ---------- 声骸 → 合鸣 ----------
    mapping = {}
    for fn, cost in [(r"\声骸4c_Echoes_COST4.json", 4), (r"\声骸3c_Echoes_COST3.json", 3)]:
        d = json.load(io.open(W + fn, encoding="utf-8"))
        byid = {k: v for k, v in d.items()}
        for k, v in d.items():
            nm = norm(v.get("name"))
            info = ""
            for m in (v.get("content") or {}).get("modules") or []:
                for c in m.get("components") or []:
                    if "声骸信息" in (c.get("title") or ""):
                        info = c.get("content") or ""
            ids = re.findall(r"/mc/item/(\d+)", info)
            names = []
            for i in ids:
                for en, ev in echoes.items():
                    if ev["id"] == i:
                        names.append(en)
                        break
            mapping[nm] = {"cost": cost, "res": names}

    # ---------- 组装 SET_4C：{合鸣id: [声骸名]} ----------
    set4c = collections.defaultdict(list)
    for nm, v in mapping.items():
        if v["cost"] != 4:
            continue
        for rn in v["res"]:
            set4c[rn].append(nm)

    # ---------- 写 声骸-套装.js ----------
    lines = ["// data/声骸-套装.js  —— 由 _scripts/gen_echo_set.py 从库街区官方 WIKI 生成",
             "// 数据来源：合鸣效果_Resonance.json（catalogueId=1219），共 33 个合鸣",
             "// 字段：id / name / p1 / p2 / p3 / p5（件套原文）/ zones",
             "",
             "window.DATA_ECHOES = ["]
    order = ["凝夜白霜", "熔山裂谷", "彻空冥雷", "啸谷长风", "浮星祛暗", "沉日劫明",
             "隐世回光", "轻云出月", "不绝余音"] + \
            [n for n in echoes if n not in ("凝夜白霜", "熔山裂谷", "彻空冥雷", "啸谷长风",
                                            "浮星祛暗", "沉日劫明", "隐世回光", "轻云出月", "不绝余音")]
    for nm in order:
        if nm not in echoes:
            continue
        e = echoes[nm]
        fid = OLD_ID.get(nm) or new_id(nm)
        pc = e["piece"]
        fields = ['id:"%s"' % fid, 'name:"%s"' % nm]
        for k in ("1", "2", "3", "5"):
            if k in pc:
                fields.append('p%s:"%s"' % (k, pc[k].replace('"', '\\"')))
        fields.append('zones:%s' % json.dumps(zones_of(e), ensure_ascii=False))
        lines.append("  { %s }," % ", ".join(fields))
    lines.append('  { id:"none", name:"（无套装）", p2:"-", p5:"-", zones:["-"] }')
    lines.append("];")
    io.open(D + r"\声骸-套装.js", "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
    print("写出 声骸-套装.js：%d 个合鸣（+none）" % len([n for n in order if n in echoes]))

    # ---------- 更新 DATA_SET_4C ----------
    fw = io.open(D + r"\声骸-首位.js", encoding="utf-8").read()
    id_of = {}
    for nm in echoes:
        id_of[nm] = OLD_ID.get(nm) or new_id(nm)
    newset = {}
    for rn, names in set4c.items():
        newset[id_of[rn]] = sorted(set(names))
    js = json.dumps(newset, ensure_ascii=False, separators=(",", ":"))
    m = re.search(r"window\.DATA_SET_4C\s*=\s*\{.*?\};", fw, flags=re.S)
    assert m, "DATA_SET_4C 未找到"
    fw = fw[:m.start()] + "window.DATA_SET_4C = " + js + ";" + fw[m.end():]
    io.open(D + r"\声骸-首位.js", "w", encoding="utf-8", newline="\n").write(fw)
    print("更新 DATA_SET_4C：%d 个合鸣有 4C 声骸" % len(newset))
    print()
    for k in list(newset)[:6]:
        print("  %s -> %s" % (k, newset[k]))


if __name__ == "__main__":
    main()
