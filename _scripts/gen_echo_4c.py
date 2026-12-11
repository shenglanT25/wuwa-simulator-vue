# -*- coding: utf-8 -*-
"""从官方 JSON 重建 data/声骸-首位.js 的 DATA_ECHO_4C_DB（4C 首位声骸全库）。

字段：
  name  官方名
  elem  属性（气动/衍射/…）
  q     5★ 首段倍率（%）
  qKind atk / hp / def（按描述里"生命上限"/"防御"判断）
  first 首位效果：{elem: 属性伤害加成, skill: {技能类型: 加成}}
  desc  完整技能描述（5★）
  who/stype  沿用旧手写值（按 name 合并）

首位效果提取规则（只看「在首位装配该声骸技能时」那段）：
  · 自身<属性>伤害加成提升 N%      -> first.elem += N
  · 自身<技能类型>伤害加成提升 N%  -> first.skill[类型] += N
  · 带「额外提升」的句子跳过（那是有条件的触发效果，不是常驻首位加成）
"""
import io, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    if not _EXT:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return _EXT

ELEMS = ["气动", "衍射", "湮灭", "热熔", "冷凝", "导电"]
# 长名在前，避免"共鸣技能"被更短的词抢先匹配
SKILLS = ["共鸣解放", "共鸣技能", "空中攻击", "闪避反击", "变奏技能", "延奏技能",
          "声骸技能", "协同攻击", "普攻", "重击", "变奏", "延奏"]


def strip(h):
    return (re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or ""))
            .replace("&middot;", "·").replace("&nbsp;", " ").strip())


def parse_skill_5star(txt):
    """从「声骸技能」内容里取 5★ 描述。

    注意：正文里可能自带「冷却时间」字样（如异构武装「重置声骸技能的冷却时间」），
    所以必须用「冷却时间：」（带冒号）作为结束标记，否则会被提前截断。
    """
    m = re.search(r"5★\s*技能描述\s*(.*?)(?:冷却时间\s*[:：]|4★\s*技能描述|$)", txt, flags=re.S)
    if m:
        return m.group(1).strip()
    # 兜底：取「5★ 技能描述」之后全部，但砍掉末尾的 4★ 段
    m2 = re.search(r"5★\s*技能描述\s*(.*)", txt, flags=re.S)
    if not m2:
        return txt.strip()
    body = m2.group(1)
    body = re.split(r"4★\s*技能描述", body)[0]
    return body.strip()


def first_bonus(desc):
    """抽首位效果。

    按用户要求：**从描述末尾往前找** —— 取最后一个「在首位装配该声骸技能时」开头的段落。
    属性加成：若只涉及 1 个属性 -> 存数字；涉及多个 -> 存 {属性: 值}（HTML 侧按角色属性取）。
    """
    idx = desc.rfind("在首位装配该声骸技能时")
    if idx < 0:
        return {}
    tail = desc[idx + len("在首位装配该声骸技能时"):]
    m = re.match(r"[，,]?\s*(.*?)(?=\s*冷却时间\s*[:：]|\s*4★|$)", tail, flags=re.S)
    seg = m.group(1) if m else tail

    elem_acc = {}        # 属性 -> 加成
    out = {}
    ruo = False
    for sent in re.split(r"[。；;，、]", seg):
        sent = sent.strip()
        if not sent:
            continue
        if "若" in sent or "同时装配" in sent:
            ruo = True
        if ruo or "额外" in sent:
            continue
        for e in ELEMS:
            mm = (re.search(re.escape(e) + r"伤害(?:加成)?提升\s*([\d.]+)\s*%", sent)
                  or re.search(r"([\d.]+)\s*%\s*" + re.escape(e) + r"伤害(?:加成)?提升", sent))
            if mm:
                elem_acc[e] = elem_acc.get(e, 0.0) + float(mm.group(1)) / 100.0
        for sk in SKILLS:
            mm = (re.search(re.escape(sk) + r"(?:造成的)?伤害(?:加成)?提升\s*([\d.]+)\s*%", sent)
                  or re.search(r"([\d.]+)\s*%\s*" + re.escape(sk) + r"(?:造成的)?伤害(?:加成)?提升", sent))
            if mm:
                out.setdefault("skill", {})
                out["skill"][sk] = out["skill"].get(sk, 0.0) + float(mm.group(1)) / 100.0

    if len(elem_acc) == 1:
        out["elem"] = list(elem_acc.values())[0]        # 单属性 -> 数字
    elif len(elem_acc) > 1:
        out["elem"] = elem_acc                          # 多属性 -> {属性: 值}
    if not out.get("skill"):
        out.pop("skill", None)
    return out

def q_of(desc):
    """首段倍率：兼容「造成 N%」「造成两段 N%」「造成五段 A%和一段 B%」等写法。
       取「造成」之后第一个百分比数字（中文量词可选）。"""
    m = re.search(r"造成[^0-9]{0,8}?([\d.]+)\s*%", desc)
    if m:
        return float(m.group(1))
    m = re.search(r"([\d.]+)\s*%", desc)
    return float(m.group(1)) if m else 0.0


def main():
    W = os.path.join(_ext_root(), "鸣潮Wiki数据")
    # 旧数据（拿 who/stype/elem）
    old_js = io.open(D + r"\声骸-首位.js", encoding="utf-8").read()
    m = re.search(r"window\.DATA_ECHO_4C_DB\s*=\s*(\[.*?\]);", old_js, flags=re.S)
    old = {x["name"]: x for x in json.loads(m.group(1))} if m else {}

    rows = []
    d4 = json.load(io.open(W + r"\声骸4c_Echoes_COST4.json", encoding="utf-8"))
    for k, v in d4.items():
        nm = re.sub(r"[（(]声骸[)）]", "", v.get("name") or "").strip()
        txt = ""
        for mod in (v.get("content") or {}).get("modules") or []:
            for c in mod.get("components") or []:
                if "声骸技能" in (c.get("title") or ""):
                    txt = strip(c.get("content"))
        d5 = parse_skill_5star(txt)
        fb = first_bonus(d5)
        elem = ""
        for e in ELEMS:
            if e in d5[:60]:
                elem = e
                break
        qk = "hp" if "生命上限" in d5 else ("def" if "防御" in d5 else "atk")
        o = old.get(nm, {})
        rows.append({
            "name": nm, "elem": elem, "first": fb,
            "desc": d5[:400], "q": q_of(d5), "qKind": qk,
            "who": o.get("who", ""), "stype": o.get("stype", ""),
        })

    rows.sort(key=lambda x: x["name"])
    js = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    old_js = old_js[:m.start()] + "window.DATA_ECHO_4C_DB = " + js + ";" + old_js[m.end():]

    # 修 DATA_ECHO_4C.da 的名字
    old_js = old_js.replace('da: { name:"迷胧幻蛾"', 'da: { name:"共鸣回响·达妮娅"')

    io.open(D + r"\声骸-首位.js", "w", encoding="utf-8", newline="\n").write(old_js)
    print("重建 DATA_ECHO_4C_DB：%d 条" % len(rows))
    print()
    for r in rows[:12]:
        print("  %-22s elem=%-4s q=%-8s %-4s first=%s" % (r["name"], r["elem"], r["q"], r["qKind"], r["first"]))


if __name__ == "__main__":
    main()
