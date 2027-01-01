"""python3 -m unittest discover research/cross-surah/tests"""

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_vector_list import first_copies, nearest_pairs  # noqa: E402
from vectors import neighbours, ranks_of, statement_similarity, verse_similarity, without_hubs  # noqa: E402


def unit(rows):
    rows = np.asarray(rows, np.float32)
    return rows / np.linalg.norm(rows, axis=1, keepdims=True)


class VectorTest(unittest.TestCase):
    def test_statement_similarity_is_the_best_pair_of_statements(self):
        rng = np.random.default_rng(0)
        vectors, owner = unit(rng.normal(size=(60, 8))), np.concatenate([np.arange(20), rng.integers(0, 20, 40)])
        s = statement_similarity(vectors, owner, 20)
        for i in range(20):
            for j in range(20):
                if i != j:
                    self.assertAlmostEqual(s[i, j], (vectors[owner == i] @ vectors[owner == j].T).max(), places=5)

    def test_verse_without_a_statement_is_an_error(self):
        with self.assertRaises(ValueError):
            statement_similarity(unit(np.eye(3)), np.array([0, 0, 2]), 3)

    def test_a_hub_stops_being_everyones_neighbour(self):
        rng = np.random.default_rng(1)
        centre = np.ones(30)
        vectors = unit(np.vstack([centre, centre * 0.6 + rng.normal(size=(200, 30))]))
        raw = verse_similarity(vectors)
        before, after = ((neighbours(s, 5) == 0).any(1).sum() for s in (raw, without_hubs(raw)))
        self.assertGreater(before, 2 * after)

    def test_rank_is_taken_from_the_closer_side(self):
        s = np.array([[-9, 3, 2], [3, -9, 5], [2, 5, -9]], np.float32)
        self.assertEqual(ranks_of(s, [(0, 1), (0, 2), (1, 2)]), [1, 2, 1])

    def test_copies_of_a_wording_do_not_fill_each_others_places(self):
        first = first_copies(["a", "b", "a", "a", "c"])
        self.assertEqual(first.tolist(), [0, 1, 0, 0, 4])
        s = np.full((5, 5), 1.0, np.float32)
        s[0, 2] = s[2, 0] = s[0, 3] = s[3, 0] = 9
        np.fill_diagonal(s, -np.inf)
        self.assertEqual(set(nearest_pairs(s, first, 2)), {(0, 1), (0, 4), (1, 4)})


if __name__ == "__main__":
    unittest.main()
