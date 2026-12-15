"""Fast independent sample checks. Full rerun: python research/hybrid-v6/lexical_pass.py --check"""
import json
import unittest

import numpy as np
from scipy.sparse import csr_matrix

from lexical_pass import CORPUS, WORK, digest, load_corpus, matrices, norm, ranked, rows


class LexicalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ids, cls.ar, cls.tr = load_corpus(CORPUS.read_bytes())
        cls.preview = (WORK / "preview.txt").read_bytes()
        cls.table = [line.split() for line in cls.preview.decode().splitlines()]
        cls.report = json.loads((WORK / "manifest.json").read_bytes())

    def test_corpus_integrity_and_openings(self):
        with self.assertRaises(ValueError):
            load_corpus(CORPUS.read_bytes() + b" ")
        self.assertEqual(self.ar[0], norm("بسم الله الرحمن الرحيم"))
        self.assertIn(self.ar[0], self.ar[self.ids.index("27:30")])
        self.assertEqual(self.ar[self.ids.index("2:1")], norm("الم"))
        self.assertTrue(self.ar[self.ids.index("9:1")].startswith(norm("براءة")))
        self.assertFalse(any(v.startswith(self.ar[0] + " ") for v in self.ar[1:]))

    def test_inventory_and_separation(self):
        r = self.report
        self.assertEqual(r["kind"], "lexical_prepass_only")
        self.assertEqual(r["corpusSha256"], digest(CORPUS.read_bytes()))
        self.assertEqual(r["previewSha256"], digest(self.preview))
        self.assertEqual([row[0] for row in self.table], self.ids)
        valid = set(self.ids)
        for row in self.table:
            self.assertEqual(len(row), 4)
            self.assertEqual(len(set(row)), 4)
            self.assertTrue(set(row) <= valid)
        n = len(self.ids)
        self.assertEqual((r["queries"], r["targetsPerQuery"]), (n, n-1))
        self.assertEqual(r["directions"], n * (n-1))
        self.assertEqual(r["directions"], 2 * r["unorderedPairs"])
        self.assertTrue(n*30 <= r["topKUnionDirections"] <= n*60)
        for field in ("hybridCompletionsClaimed", "editorialDecisionsClaimed", "activeEdgesWritten"):
            self.assertEqual(r[field], 0)

    def test_ties_zero_overlap_and_nonfinite(self):
        arr = np.array([0.3, 0.4, 0.3, 0.3])
        self.assertEqual(ranked(arr, 1).tolist(), [0, 2, 3])
        with self.assertRaises(ValueError):
            ranked(np.array([1., np.nan]), 0)
        m = csr_matrix(np.eye(4))
        self.assertEqual(list(rows([m,m], [0]))[0][3].tolist(), [])
        with self.assertRaises(ValueError):
            list(rows([m, m], [0], 0))

    def test_boundaries_against_individual_cosines(self):
        # A single sparse row times the original transpose should match the block scan.
        views = matrices(self.ar, self.tr)
        qs = [self.ids.index(x) for x in ("1:1","1:7","2:1","2:282","9:1","27:30","114:6")]
        for q, a, t, top, sa, st, ranks in rows(views, qs, block=3):
            for j, (view, order, scores) in enumerate(zip(views, (a, t), (sa, st))):
                other = (view[q] @ view.T).toarray().ravel()
                np.testing.assert_allclose(scores, other, atol=1.e-12)
                self.assertEqual(sorted(order.tolist()), [i for i in range(len(self.ids)) if i != q])
                self.assertEqual(ranks[j, q], 0)
                self.assertTrue(np.all(np.diff(scores[order]) <= 0))
                self.assertAlmostEqual(scores[q], 1.)
            self.assertEqual([self.ids[i] for i in top], self.table[q][1:])


if __name__ == "__main__":
    unittest.main()
