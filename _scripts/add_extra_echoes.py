# -*- coding: utf-8 -*-
"""把官方 JSON 里没有、但旧数据里存在且已确认正确的合鸣补回 声骸-套装.js。
   这 3 个是 3.x 版本新增（合鸣效果_Resonance.json 抓取时可能还没收录）。
"""
import io, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
p = D + r"\声骸-套装.js"
s = io.open(p, encoding="utf-8").read()

EXTRA = [
    '  // —— 以下 3 个官方 JSON 未收录（3.x 新增），保留旧数据（已核对）——',
    '  { id:"mlhy", name:"命理崩毁之弦", p3:"为敌人添加【虚湮效应】时，攻击提升20%、共鸣解放伤害提升30%，持续5秒。", zones:["攻击", "共鸣解放"] },',
    '  { id:"xmzs", name:"衔梦照世之心", p2:"导电伤害提升10%", p5:"为敌人添加【电磁效应】或触发同奏时，自身暴击提升15%、导电伤害提升22.5%，持续30秒。", zones:["导电", "暴击"] },',
    '  { id:"jyld", name:"镜影流电之瞬", p2:"导电伤害提升10%", p5:"施加【电磁效应】后自身导电伤害提升；施放延奏技能时为下一个登场角色提供导电伤害加成。", zones:["导电"] },',
]
anchor = '  { id:"none", name:"（无套装）", p2:"-", p5:"-", zones:["-"] }'
assert s.count(anchor) == 1, "anchor"
s = s.replace(anchor, "\n".join(EXTRA) + "\n" + anchor)
io.open(p, "w", encoding="utf-8", newline="\n").write(s)
print("已补回 3 个合鸣")
print("总行数:", len([l for l in s.split("\n") if l.strip().startswith("{ id:")]))
