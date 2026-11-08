import re
import os as _os
_HERE = _os.path.dirname(_os.path.abspath(__file__))
_ROOT = _os.path.dirname(_HERE)   # 2026-11-08：工作区迁到 C:\002START，按本文件位置自推导
p = _os.path.join(_ROOT, '鸣潮伤害模拟器.html')
s=open(p,encoding='utf-8').read().splitlines()
pat=re.compile(r'^(\s{0,6})(function\s+([A-Za-z_$][\w$]*)|const\s+([A-Za-z_$][\w$]*)|let\s+([A-Za-z_$][\w$]*)|var\s+([A-Za-z_$][\w$]*))')
for i,l in enumerate(s,1):
    m=pat.match(l)
    if m:
        name=m.group(3) or m.group(4) or m.group(5) or m.group(6)
        print(f'{i}\t{name}\t{l.strip()[:120]}')
