"""Tests for the numpy-only lexical stand-ins and the cross-surah candidate exporter."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from channels import RetrievalChannels
from export_cross_surah import candidates_for, format_rows, merge_queries, pair_of, pick_even
from lexical_numpy import BM25Okapi, CharTfidf, char_wb_ngrams
from normalize import load_corpus

ROOT = Path(__file__).resolve().parents[3]


class LexicalNumpyTests(unittest.TestCase):
    def test_char_wb_ngrams_pad_words_and_keep_short_words_once(self) -> None:
        self.assertEqual(char_wb_ngrams("ab", 3, 5), [" ab", "ab ", " ab "])
        self.assertEqual(char_wb_ngrams("a", 3, 5), [" a "])

    def test_bm25_matches_hand_computation(self) -> None:
        bm = BM25Okapi([["a", "b"], ["a", "a", "c"], ["d"], ["e"], ["f"]])
        avgdl = 8 / 5
        idf_b = math.log(5 - 1 + 0.5) - math.log(1.5)
        expected = idf_b * 1 * 2.5 / (1 + 1.5 * (0.25 + 0.75 * 2 / avgdl))
        scores = bm.get_scores(["b", "missing"])
        self.assertAlmostEqual(scores[0], expected)
        self.assertEqual(scores[1], 0)

    def test_char_tfidf_cosine(self) -> None:
        index = CharTfidf(["kitab nur", "kitab nur", "zzz"])
        scores = index.cosine_to_all(0)
        self.assertAlmostEqual(scores[0], 1)
        self.assertAlmostEqual(scores[1], 1)
        self.assertEqual(scores[2], 0)


class CandidateTests(unittest.TestCase):
    def test_pair_order_is_numeric(self) -> None:
        self.assertEqual(pair_of("10:2", "9:100"), ("9:100", "10:2"))

    def test_candidates_leave_out_same_surah_and_known_pairs(self) -> None:
        verses, corpus_hash = load_corpus(ROOT)
        ch = RetrievalChannels(verses, ROOT, ROOT / "research" / "hybrid-v6" / ".cache", corpus_hash, dense_backend="none")
        idx = ch.id_to_idx["6:82"]
        first = candidates_for(ch, idx, set(), 5)
        self.assertEqual(len(first), 5)
        self.assertTrue(all(sum(v.startswith("6:") for v in r["pair"]) == 1 for r in first))
        self.assertTrue(all(len(r["channels"]) >= 2 for r in first))
        again = candidates_for(ch, idx, {first[0]["pair"]}, 5)
        self.assertNotIn(first[0]["pair"], [r["pair"] for r in again])
        self.assertEqual(again[0]["pair"], first[1]["pair"])

    def test_pick_is_seeded_even_and_uses_a_query_verse_once(self) -> None:
        rows = [
            {"pair": (f"2:{q}", f"3:{q * 10 + r}"), "channels": [], "queryVerse": f"2:{q}", "rank": r}
            for q in range(1, 41)
            for r in range(1, 6)
        ]
        picked = pick_even(rows, 20, 7, 5)
        self.assertEqual(picked, pick_even(rows, 20, 7, 5))
        self.assertEqual([sum(p["rank"] == r for p in picked) for r in range(1, 6)], [4] * 5)
        self.assertEqual(len({p["queryVerse"] for p in picked}), 20)

    def test_full_list_keeps_one_row_per_pair_and_marks_unlinked_queries(self) -> None:
        rows = [
            {"pair": ("2:1", "3:1"), "channels": ["x"], "queryVerse": "3:1", "rank": 4},
            {"pair": ("2:1", "3:1"), "channels": ["y"], "queryVerse": "2:1", "rank": 2},
            {"pair": ("1:9", "3:1"), "channels": ["x"], "queryVerse": "3:1", "rank": 1},
        ]
        merged = merge_queries(rows, linked={"3:1"})
        self.assertEqual([(r["pair"], r["list"], r["rank"]) for r in merged], [(("1:9", "3:1"), 2, 1), (("2:1", "3:1"), 1, 2)])
        self.assertEqual(format_rows(merged).splitlines()[2], "2:1\t3:1\t1\t2\tx,y")


if __name__ == "__main__":
    unittest.main()
