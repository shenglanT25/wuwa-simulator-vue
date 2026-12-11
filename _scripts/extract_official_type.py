# -*- coding: utf-8 -*-
"""建立「官方明文权威映射」：
   扫描所有角色的所有组件，提取「(技能名)…此次/本次伤害为 XX 伤害」的权威型别
   输出 _scripts/_official_type.json  供核对
"""
import io, json, os, re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


W = os.path.join(_ext_root(), "鸣潮Wiki数据")
D = ROOT


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h); h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


TYPE_WORDS = ["重击伤害", "共鸣解放伤害", "共鸣技能伤害", "声骸技能伤害", "普攻伤害",
              "变奏技能伤害", "延奏技能伤害", "热熔伤害", "衍射伤害", "气动伤害",
              "导电伤害", "冷凝伤害", "湮灭伤害"]

d = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
out = defaultdict(dict)          # 角色 -> 技能名 -> 权威type
stat = defaultdict(int)

for k, v in d.items():
    nm = (v.get("name") or "").strip()
    txt = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            t = (c.get("title") or "")
            if t in ("技能介绍", "技能说明", "共鸣链", "固有技能", "共鸣回路"):
                txt += clean(c.get("content") or "") + "\n"
    if not txt:
        continue
    # 形如：XXX伤害为重击伤害 / 此次伤害为声骸技能伤害
    for m in re.finditer(r"([^\n，。；：]{2,30}?)伤害为([\u4e00-\u9fa5]{2,8}?)伤害", txt):
        name, ty = m.group(1).strip(), m.group(2).strip()
        # 去掉前缀修饰
        name = re.sub(r"^(施放|造成|该|其|使|此次|本次|的)", "", name).strip()
        if len(name) < 2:
            continue
        if ty.endswith("技能"):
            ty = ty[:-2]            # 声骸技能伤害 -> 声骸
        out[nm][name] = ty
        stat[ty] += 1

out2 = {k: v for k, v in out.items() if v}
io.open(D + r"\_scripts\_official_type.json", "w", encoding="utf-8").write(
    json.dumps(out2, ensure_ascii=False, indent=1))
print("提取到 %d 个角色的官方明文型别，共 %d 条" % (len(out2), sum(len(v) for v in out2.values())))
print("型别分布：", dict(stat))
print("\n=== 样例（嘉贝莉娜 / 景燃 / 爱弥斯）===")
for nm in ("嘉贝莉娜", "景燃", "爱弥斯"):
    if nm in out2:
        print("## %s" % nm)
        for k2, v2 in out2[nm].items():
            print("   %-32s -> %s" % (k2[:30], v2))
