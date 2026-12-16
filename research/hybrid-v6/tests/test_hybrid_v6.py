"""Unit tests for V6-H hybrid retrieval pipeline & 6 anti-noise layers."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from channels import RetrievalChannels, adaptive_rerank_cutoff, rrf_fuse, specialist_quota_union
from normalize import load_corpus, normalize_arabic_for_search
from run import load_reference_edges_and_anchors


REPO_ROOT = Path(__file__).resolve().parents[3]


class HybridV6Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.verses, cls.corpus_hash = load_corpus(REPO_ROOT)
        cls.by_id = {v.verse_id: v for v in cls.verses}

    def test_corpus_count_and_immutability(self) -> None:
        self.assertEqual(len(self.verses), 6236)
        self.assertEqual(len(self.corpus_hash), 64)

    def test_bismillah_stripping_preserves_1_1_and_27_30(self) -> None:
        v1_1 = self.by_id["1:1"]
        v27_30 = self.by_id["27:30"]
        v2_1 = self.by_id["2:1"]

        self.assertEqual(v1_1.arabic_search_raw, v1_1.arabic_original)
        self.assertEqual(v27_30.arabic_search_raw, v27_30.arabic_original)
        self.assertIn("بسم الله الرحمن الرحيم", normalize_arabic_for_search(v1_1.arabic_search_raw))
        self.assertIn("بسم الله الرحمن الرحيم", normalize_arabic_for_search(v27_30.arabic_search_raw))
        self.assertNotIn("بسم", normalize_arabic_for_search(v2_1.arabic_search_raw))
        self.assertIn("بِسْمِ", v2_1.arabic_original)

    def test_stop_roots_filter_blocks_gyr_trap(self) -> None:
        v1_7 = self.by_id["1:7"]
        v74_10 = self.by_id["74:10"]
        # Raw roots share gyr, but filtered content_roots MUST NOT share gyr
        self.assertIn("gyr", v1_7.roots)
        self.assertIn("gyr", v74_10.roots)
        self.assertNotIn("gyr", v1_7.content_roots)
        self.assertNotIn("gyr", v74_10.content_roots)
        self.assertEqual(set(v1_7.content_roots).intersection(v74_10.content_roots), set())
        # Domain roots preserved
        self.assertIn("nEm", v1_7.content_roots)
        self.assertIn("gDb", v1_7.content_roots)
        self.assertIn("Dll", v1_7.content_roots)

    def test_context_window_never_crosses_surah_boundary(self) -> None:
        v1_7 = self.by_id["1:7"]
        v2_1 = self.by_id["2:1"]
        self.assertNotIn("الٓمٓ", v1_7.context_ar)
        self.assertNotIn("الضالين", normalize_arabic_for_search(v2_1.context_ar))

    def test_adaptive_cutoff_and_multi_signal_gate(self) -> None:
        items = [
            ("88:25", 0.9, 1),   # single-signal fluke -> blocked by min_support=2
            ("2:45",  0.8, 3),
            ("2:21",  0.7, 2),
            ("11:123",0.5, 2),
            ("53:62", 0.3, 2),
            ("2:133", 0.2, 2),
            ("99:9", -6.0, 2),   # below score_floor / large drop -> cut off
        ]
        selected = adaptive_rerank_cutoff(items, min_k=5, max_k=25, min_support=2, score_floor=-3.0, max_drop_from_top=5.0)
        self.assertNotIn("88:25", selected)
        self.assertIn("2:45", selected)
        self.assertNotIn("99:9", selected)

    def test_fatiha_exact_43645_and_quota_union_recall(self) -> None:
        cache_dir = REPO_ROOT / "research" / "hybrid-v6" / ".cache"
        ch = RetrievalChannels(
            verses=self.verses,
            repo_root=REPO_ROOT,
            cache_dir=cache_dir,
            corpus_hash=self.corpus_hash,
            dense_backend="none",
        )
        v5_pos, _ = load_reference_edges_and_anchors(REPO_ROOT, surah=1)
        total = 0
        hits = 0
        for idx in range(7):
            qv = self.verses[idx]
            sc = ch.score_all_targets(idx)
            finite = int((sc["ar_char_tfidf"] > -1e9).sum())
            self.assertEqual(finite, 6235)
            total += finite
            fused, _ = rrf_fuse(sc, k=60, top_n_per_channel=250)
            fused[idx] = -1e9
            pool = specialist_quota_union(idx, sc, fused, max_pool=120)
            pool_vids = {self.verses[i].verse_id for i in pool}
            for a, b in v5_pos:
                if a == qv.verse_id and b in pool_vids:
                    hits += 1
        self.assertEqual(total, 43645)
        self.assertGreaterEqual(hits, 15, f"Expected >=15/19 lexical+ontology K=120 recall, got {hits}/19")

    def test_colab_notebook_is_valid_nbformat(self) -> None:
        nb_path = REPO_ROOT / "research" / "hybrid-v6" / "colab_part_a_discovery.ipynb"
        with nb_path.open("r", encoding="utf-8") as f:
            nb = json.load(f)
        self.assertEqual(nb.get("nbformat"), 4)
        self.assertGreaterEqual(len(nb.get("cells", [])), 5)


if __name__ == "__main__":
    unittest.main()
