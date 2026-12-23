"""numpy-only stand-ins for rank_bm25.BM25Okapi and scikit-learn's char_wb TfidfVectorizer.

Used only when those packages are not installed, so the lexical channels still run in an
environment without a package index. Formulas and defaults follow the originals.
"""

from __future__ import annotations

from collections import Counter
from typing import Dict, List, Sequence, Tuple

import numpy as np


class _Postings:
    """term -> (document indices, weights), scored by accumulating postings."""

    def __init__(self, n_docs: int, rows: Dict[str, List[Tuple[int, float]]]) -> None:
        self.n_docs = n_docs
        self.index = {
            term: (np.array([d for d, _ in items], dtype=np.int64), np.array([w for _, w in items], dtype=np.float64))
            for term, items in rows.items()
        }

    def accumulate(self, weighted_terms: Sequence[Tuple[str, float]]) -> np.ndarray:
        out = np.zeros(self.n_docs, dtype=np.float64)
        for term, weight in weighted_terms:
            hit = self.index.get(term)
            if hit is not None:
                out[hit[0]] += weight * hit[1]  # a document occurs once per term
        return out


class BM25Okapi:
    def __init__(self, corpus: Sequence[Sequence[str]], k1: float = 1.5, b: float = 0.75, epsilon: float = 0.25) -> None:
        n = len(corpus)
        lengths = np.array([len(doc) for doc in corpus], dtype=np.float64)
        avgdl = float(lengths.sum()) / n
        tf_rows: Dict[str, List[Tuple[int, float]]] = {}
        for i, doc in enumerate(corpus):
            for term, freq in Counter(doc).items():
                tf_rows.setdefault(term, []).append((i, float(freq)))
        idf = {t: float(np.log(n - len(items) + 0.5) - np.log(len(items) + 0.5)) for t, items in tf_rows.items()}
        floor = epsilon * (sum(idf.values()) / len(idf))
        self.idf = {t: (v if v >= 0 else floor) for t, v in idf.items()}
        self.postings = _Postings(
            n,
            {
                t: [(i, f * (k1 + 1) / (f + k1 * (1 - b + b * lengths[i] / avgdl))) for i, f in items]
                for t, items in tf_rows.items()
            },
        )

    def get_scores(self, query: Sequence[str]) -> np.ndarray:
        return self.postings.accumulate([(t, self.idf[t]) for t in query if t in self.idf])


def char_wb_ngrams(text: str, low: int, high: int) -> List[str]:
    grams: List[str] = []
    for word in text.lower().split():
        padded = f" {word} "
        for n in range(low, high + 1):
            if len(padded) <= n:
                grams.append(padded)
                break
            grams.extend(padded[i : i + n] for i in range(len(padded) - n + 1))
    return grams


class CharTfidf:
    """L2-normalized sublinear TF-IDF over in-word character n-grams with smoothed IDF."""

    def __init__(self, texts: Sequence[str], ngram_range: Tuple[int, int] = (3, 5)) -> None:
        counts = [Counter(char_wb_ngrams(t, *ngram_range)) for t in texts]
        df: Counter = Counter()
        for c in counts:
            df.update(c.keys())
        n = len(texts)
        idf = {t: float(np.log((1 + n) / (1 + d)) + 1) for t, d in df.items()}
        self.rows: List[List[Tuple[str, float]]] = []
        by_term: Dict[str, List[Tuple[int, float]]] = {}
        for i, c in enumerate(counts):
            row = [(t, (1 + float(np.log(f))) * idf[t]) for t, f in c.items()]
            norm = float(np.sqrt(sum(w * w for _, w in row))) or 1.0
            row = [(t, w / norm) for t, w in row]
            self.rows.append(row)
            for t, w in row:
                by_term.setdefault(t, []).append((i, w))
        self.postings = _Postings(n, by_term)

    def cosine_to_all(self, idx: int) -> np.ndarray:
        return self.postings.accumulate(self.rows[idx])
