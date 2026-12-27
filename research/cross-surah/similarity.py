"""Numpy-only similarity vectors for all verses, used beside the four V6-H channels.

prop      Turkish proposition statements (what the verse was read to say)
tr_stem   Turkish translation, words cut to five letters because Turkish suffixes hide shared stems
root      Arabic content roots and lemmas
lsa_*     the same texts reduced to 200 latent dimensions, so verses can match without a shared word

None of them sees surah numbers, distance or existing links.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from typing import Dict, List, Sequence, Tuple

import numpy as np

from common import ROOT
from normalize import VerseRecord, load_corpus, tokenize_turkish

NAMES = ("tr_stem", "prop", "root", "lsa_root", "lsa_tr", "lsa_all")
DIMS = 200


def stems(text: str) -> List[str]:
    return [w[:5] for w in tokenize_turkish(text) if len(w) > 2]


def tfidf(docs: Sequence[Sequence[str]], min_df: int = 2, max_share: float = 0.12) -> np.ndarray:
    n = len(docs)
    df = Counter(t for d in docs for t in set(d))
    vocab = {t: i for i, t in enumerate(sorted(t for t, c in df.items() if min_df <= c <= max_share * n))}
    m = np.zeros((n, len(vocab)), np.float32)
    for i, doc in enumerate(docs):
        for term, count in Counter(doc).items():
            j = vocab.get(term)
            if j is not None:
                m[i, j] = (1 + np.log(count)) * np.log(n / df[term])
    return m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-9)


def latent(m: np.ndarray, dims: int = DIMS, seed: int = 0) -> np.ndarray:
    """Randomised truncated SVD with a fixed seed, rows scaled to unit length."""
    rng = np.random.default_rng(seed)
    dims = min(dims, min(m.shape) - 1)
    q = m @ rng.standard_normal((m.shape[1], min(dims + 20, min(m.shape)))).astype(np.float32)
    for _ in range(4):
        q, _r = np.linalg.qr(m @ (m.T @ q))
    u, s, _vt = np.linalg.svd(q.T @ m, full_matrices=False)
    z = (q @ u)[:, :dims] * s[:dims]
    return (z / (np.linalg.norm(z, axis=1, keepdims=True) + 1e-9)).astype(np.float32)


def with_neighbours(verses: Sequence[VerseRecord], docs: Sequence[List[str]]) -> List[List[str]]:
    out = []
    for i, v in enumerate(verses):
        doc = list(docs[i]) * 2
        for j in (i - 1, i + 1):
            if 0 <= j < len(verses) and verses[j].surah == v.surah:
                doc += docs[j]
        out.append(doc)
    return out


def build(graph: dict) -> Tuple[List[VerseRecord], Dict[str, np.ndarray]]:
    verses, _hash = load_corpus(ROOT)
    said = defaultdict(list)
    for p in graph["propositions"]:
        said[p["verseId"]].append(p["statementTr"])
    root = [[f"R{r}" for r in v.content_roots] + [f"L{x}" for x in v.content_lemmas] for v in verses]
    tr = [stems(v.translation_tr) for v in verses]
    prop = [stems(" ".join(said[v.verse_id])) for v in verses]
    joined = [a + b for a, b in zip(tr, prop)]
    root_m = tfidf(root)
    return verses, {
        "tr_stem": tfidf(tr),
        "prop": tfidf(prop),
        "root": root_m,
        "lsa_root": latent(tfidf(with_neighbours(verses, root))),
        "lsa_tr": latent(tfidf([a + b for a, b in zip(with_neighbours(verses, tr), prop)])),
        "lsa_all": latent(np.hstack([root_m, tfidf(joined)])),
    }


def features(vectors: Dict[str, np.ndarray], lengths: np.ndarray, i: np.ndarray, j: np.ndarray) -> np.ndarray:
    cols = [(vectors[k][i] * vectors[k][j]).sum(1) for k in NAMES]
    lo, hi = np.minimum(lengths[i], lengths[j]), np.maximum(lengths[i], lengths[j])
    return np.stack([*cols, np.log(lo), np.log(hi)], 1)


def all_scores(vectors: Dict[str, np.ndarray], lengths: np.ndarray, coef: np.ndarray, intercept: float) -> np.ndarray:
    """Log-odds of acceptance for every verse pair at once; same terms as features()."""
    q = np.full((len(lengths),) * 2, intercept, np.float32)
    for w, name in zip(coef, NAMES):
        q += np.float32(w) * (vectors[name] @ vectors[name].T)
    log = np.log(lengths).astype(np.float32)
    q += np.float32(coef[-2]) * np.minimum.outer(log, log) + np.float32(coef[-1]) * np.maximum.outer(log, log)
    return q
