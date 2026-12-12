# -*- coding: utf-8 -*-
"""T2 生成器回归：只调用纯函数，绝不运行 main() 或写生产 data。"""
import io
import json
import os
import re
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_official_panel as gen

ROOT = gen.ROOT


def official_node(name, cdm=None, crit="5%"):
    cdm_cell = "" if cdm is None else "<tr><td>暴击伤害</td><td>%s</td></tr>" % cdm
    table = ('<table><tr><td>基础生命</td><td>10000</td></tr>'
             '<tr><td>基础攻击</td><td>300</td></tr>'
             '<tr><td>基础防御</td><td>1000</td></tr>'
             '<tr><td>暴击率</td><td>%s</td></tr>%s</table>') % (crit, cdm_cell)
    return {"name": name, "content": {"modules": [{"components": [{
        "type": "tabs-component", "title": "角色统计", "tabs": [{"content": table}],
    }]}]}}


def panel_source():
    with io.open(os.path.join(ROOT, "data", "角色-面板.js"), encoding="utf-8") as f:
        return f.read()


def db_by_name():
    m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", panel_source(), flags=re.S)
    return {x["k"]: x for x in json.loads(m.group(1))}


class OfficialPanelTest(unittest.TestCase):
    def test_official_total_cdm_restores_all_nine_real_breakthrough_values(self):
        cached = gen.load_cached_cdm()
        nine = {name for name, value in cached.items() if value == 0.16}
        self.assertEqual(len(nine), 9, "真实 appfeng 缓存必须有 9 名 16% 爆伤角色")
        db = db_by_name()
        for name in nine:
            self.assertEqual(db[name]["bCdm"], 0.16, name)
        # 每名角色只给官方 90 级 tab 的总爆伤，生成结果不得清零或写死 0。
        data = {name: official_node(name, "150%（166％）") for name in nine}
        off = gen.build_official_panel(data)
        self.assertEqual({n for n, row in off.items() if row["bCdm"] == 0.16}, nine)
        for name in nine:
            self.assertEqual(off[name]["bCdm"], db[name]["bCdm"], name)
        source, changed = gen.sync_panel_source(panel_source(), off)
        self.assertEqual(set(changed), nine)
        m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", source, flags=re.S)
        synced = {x["k"]: x for x in json.loads(m.group(1))}
        for name in nine:
            self.assertEqual(synced[name]["bCdm"], 0.16, name)

    def test_real_cache_fallback_when_official_cdm_cell_is_missing(self):
        cached = gen.load_cached_cdm()
        nine = {name for name, value in cached.items() if value == 0.16}
        self.assertEqual(len(nine), 9)
        off = gen.build_official_panel({n: official_node(n) for n in nine}, cached)
        self.assertEqual({n for n, row in off.items() if row["bCdm"] == 0.16}, nine)

    def test_ambiguous_multiple_cache_entries_are_not_silently_summed(self):
        with tempfile.TemporaryDirectory() as cache:
            with open(os.path.join(cache, "_list.json"), "w", encoding="utf-8") as f:
                json.dump([{"name": "多条角色", "id": 1}], f)
            for raw_values in (["2.40%", "2.40%", "5.60%"], ["2.40%"] * 4):
                node = {"skillprop": [{"name": "暴击伤害提升", "value": value} for value in raw_values]}
                with open(os.path.join(cache, "1.json"), "w", encoding="utf-8") as f:
                    json.dump(node, f)
                cached = gen.load_cached_cdm(cache)
                self.assertNotIn("多条角色", cached, "缺成对节点或四条同值重复都不得静默相加")
                off = gen.build_official_panel({"多条角色": official_node("多条角色")}, cached)
                self.assertNotIn("bCdm", off["多条角色"])
                source = 'window.DATA_CHAR_DB = [{"k":"多条角色","bCdm":0.16}];'
                synced, _ = gen.sync_panel_source(source, off)
                self.assertIn('"bCdm":0.16', synced, "兜底跳过时必须保留 DB 原值")

    def test_missing_both_sources_omits_field_and_preserves_db_value(self):
        data = {"测试角色": official_node("测试角色")}
        off = gen.build_official_panel(data, {})
        self.assertNotIn("bCdm", off["测试角色"])
        source = 'window.DATA_CHAR_DB = [{"k":"测试角色","bCdm":0.16}];'
        synced, _ = gen.sync_panel_source(source, off)
        self.assertIn('"bCdm":0.16', synced)

    def test_official_zero_is_distinct_from_missing(self):
        off = gen.build_official_panel({"测试角色": official_node("测试角色", "150%")}, {})
        self.assertEqual(off["测试角色"]["bCdm"], 0.0)

    def test_import_and_render_have_no_production_write_side_effect(self):
        before = {}
        for name in ("角色-官方面板.js", "角色-面板.js"):
            path = os.path.join(ROOT, "data", name)
            with open(path, "rb") as f:
                before[name] = f.read()
        rendered = gen.render_official_panel({"测试角色": {"bCdm": 0.16}})
        self.assertIn('"bCdm": 0.16', rendered)
        self.assertIn("window.OFFICIAL_CHAR_PANEL", rendered)
        for name, raw in before.items():
            with open(os.path.join(ROOT, "data", name), "rb") as f:
                self.assertEqual(f.read(), raw, name)


if __name__ == "__main__":
    unittest.main()
