"""python3 -m unittest discover research/cross-surah/tests"""

import json
import sys
import unittest
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from apply import add_family, settle, shared_family  # noqa: E402
from build_list import select  # noqa: E402
from common import distance, pair_of, surah  # noqa: E402
from logistic import auc, fit, predict  # noqa: E402
from make_packages import cover_all_surahs, deal, group_by_shared_verse  # noqa: E402
from packs import FORBIDDEN, split  # noqa: E402


def quran_like_pairs():
    """60 surahs of 10 verses; surah 1 is a hub linked to everything, the rest pair with surahs near and far."""
    pairs = {pair_of(f"1:{k % 10 + 1}", f"{s}:{k % 7 + 1}") for s in range(2, 61) for k in range(6)}
    pairs |= {pair_of(f"{s}:{k}", f"{(s + step - 2) % 59 + 2}:{k + 1}") for s in range(2, 61) for k in range(1, 9) for step in (1, 20)}
    return sorted(pairs)


class SelectionTest(unittest.TestCase):
    def test_floor_reaches_every_verse_and_same_surah_never_enters(self):
        rng = np.random.default_rng(0)
        surahs = np.repeat(np.arange(8), 5)
        raw = rng.normal(-3, 1, (40, 40))
        chosen = select((raw + raw.T) / 2, surahs, floor=3, strong=0.5, cap=6)
        self.assertTrue(all(surahs[i] != surahs[j] and i < j for i, j in chosen))
        per_verse = Counter(v for p in chosen for v in p)
        self.assertGreaterEqual(min(per_verse[v] for v in range(40)), 3)

    def test_strong_pairs_pass_the_floor_up_to_the_cap(self):
        surahs = np.arange(20)
        chosen = select(np.full((20, 20), 2.0), surahs, floor=2, strong=0.5, cap=7)
        self.assertGreater(len(chosen), 2 * 20)
        self.assertLessEqual(max(chosen.values()), 7)


class PackageTest(unittest.TestCase):
    def setUp(self):
        self.pairs = quran_like_pairs()
        self.packages = deal(group_by_shared_verse(self.pairs), 6, seed=3)

    def test_every_pair_is_in_exactly_one_package(self):
        cover_all_surahs(self.packages)
        placed = [p for groups in self.packages for _, ps in groups for p in ps]
        self.assertEqual(sorted(placed), self.pairs)

    def test_groups_share_their_verse_and_stay_small(self):
        for groups in self.packages:
            for shared, ps in groups:
                self.assertTrue(all(shared in p for p in ps))
                self.assertLessEqual(len(ps), 8)

    def test_packages_have_the_same_size_and_near_share(self):
        flat = [[p for _, ps in groups for p in ps] for groups in self.packages]
        sizes = [len(p) for p in flat]
        self.assertLessEqual(max(sizes) - min(sizes), 8)
        near = [sum(distance(p) <= 3 for p in ps) / len(ps) for ps in flat]
        self.assertLess(max(near) - min(near), 0.15)

    def test_first_package_touches_every_surah(self):
        cover_all_surahs(self.packages)
        self.assertEqual({surah(v) for _, ps in self.packages[0] for p in ps for v in p}, set(range(1, 61)))

    def test_same_seed_gives_the_same_packages(self):
        self.assertEqual(self.packages, deal(group_by_shared_verse(self.pairs), 6, seed=3))


class LogisticTest(unittest.TestCase):
    def test_recovers_a_known_effect_and_leaves_a_null_one_near_zero(self):
        rng = np.random.default_rng(1)
        x = rng.normal(0, 1, (6000, 2))
        y = (rng.random(6000) < 1 / (1 + np.exp(-(0.5 + 1.5 * x[:, 0])))).astype(float)
        model = fit(x, y)
        self.assertAlmostEqual(model.coef[0], 1.5, delta=0.15)
        self.assertLess(abs(model.coef[1]), 3 * model.error[1])
        self.assertGreater(auc(y, predict(model, x)), 0.75)


class PacksAndApplyTest(unittest.TestCase):
    def test_split_keeps_order_and_loses_nothing(self):
        items = list(range(50))
        packs = split(items, [(n % 7) + 1 for n in items], 40)
        self.assertEqual([x for p in packs for x in p], items)

    def test_internal_words_are_caught_but_the_verb_is_not(self):
        self.assertTrue(FORBIDDEN.search("Bu önerme ötekini açıklar"))
        self.assertFalse(FORBIDDEN.search("barış önermemesi"))

    def test_disagreement_never_becomes_a_link_and_a_missing_check_is_an_error(self):
        row = {"pair": "1:1-2:2", "decision": "kabul", "reasonTr": "İki yargı aynı soruya cevap verir."}
        settled, check, errors = settle(row, {"verdict": "anlasmazlik", "noteTr": "Yön ters."}, None)
        self.assertEqual((settled["decision"], check["result"], errors), ("beklemede", "anlasmazlik", []))
        self.assertTrue(settle(row, None, None)[2])

    def test_family_is_added_without_touching_the_rest(self):
        text = json.dumps({"propositions": [{"id": "a", "familyIds": ["x"], "t": 1}, {"id": "ab", "familyIds": ["x", "y"]}]}, indent=1)
        changed = json.loads(add_family(text, "ab", "z"))
        self.assertEqual([p["familyIds"] for p in changed["propositions"]], [["x"], ["x", "y", "z"]])

    def test_pack_that_compiles_alone_keeps_its_own_family(self):
        class Graph:
            propositions = {"p": {"familyIds": ["pr"]}, "q": {"familyIds": ["other"]}}
        practice, second = Path("practice.json"), Path("surah-006.json")
        packs = {practice: {"families": [{"id": "pr"}]}, second: {"families": [{"id": "other"}]}}
        link = {"from": "q", "to": "p", "familyId": "other"}
        self.assertEqual(shared_family(link, Graph, {"p": practice, "q": second}, packs), "pr")
        self.assertEqual(shared_family(link, Graph, {"p": second, "q": second}, packs), "other")


if __name__ == "__main__":
    unittest.main()
