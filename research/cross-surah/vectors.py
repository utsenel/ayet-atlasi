"""Relations between the BGE-M3 vectors: every verse against every other verse, 19,440,730 pairs.

Nothing here knows a surah number, a distance or an existing link. Three readings of the same meaning are compared:
  arabic        verse with verse, unvowelled Arabic
  translation   verse with verse, Turkish
  propositions  best matching pair of meaning statements of the two verses
Each is corrected for hubs: a verse that is close to everything (a short general one) says little when it is close to
this one, so the average similarity to both verses' nearest neighbours is subtracted (CSLS). The three corrected
scores are put on one scale and averaged with equal weights; no weight is learned from earlier decisions.
"""

from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Sequence

import numpy as np

CHANNELS = ("arabic", "translation", "propositions")
HUB = 10  # neighbours that define how crowded a verse's surroundings are


def verse_similarity(vectors: np.ndarray) -> np.ndarray:
    s = (vectors @ vectors.T).astype(np.float32)
    np.fill_diagonal(s, -1)
    return s


def statement_similarity(vectors: np.ndarray, owner: np.ndarray, verses: int) -> np.ndarray:
    """Highest similarity between any statement of one verse and any statement of the other."""
    by_owner = np.argsort(owner, kind="stable")
    starts = np.searchsorted(owner[by_owner], np.arange(verses))
    if not np.array_equal(np.unique(owner), np.arange(verses)):
        raise ValueError("önermesi olmayan ayet var")
    v = vectors[by_owner]
    columns = np.empty((verses, len(v)), np.float32)
    for start in range(0, len(v), 2048):  # rows reduced per verse, then columns
        block = v @ v[start : start + 2048].T
        columns[:, start : start + 2048] = np.maximum.reduceat(block, starts, axis=0)
    s = np.maximum.reduceat(columns, starts, axis=1)
    np.fill_diagonal(s, -1)
    return s


def without_hubs(s: np.ndarray, k: int = HUB) -> np.ndarray:
    crowd = np.partition(s, -k, axis=1)[:, -k:].mean(1)
    out = 2 * s - crowd[:, None] - crowd[None, :]
    inside = out[np.triu_indices(len(out), 1)]
    out = (out - inside.mean()) / inside.std()
    np.fill_diagonal(out, -np.inf)
    return out.astype(np.float32)


def load(folder: Path, owner: np.ndarray, verses: int) -> Dict[str, np.ndarray]:
    return {
        "arabic": without_hubs(verse_similarity(np.load(folder / "arabic.npy"))),
        "translation": without_hubs(verse_similarity(np.load(folder / "translation.npy"))),
        "propositions": without_hubs(statement_similarity(np.load(folder / "propositions.npy"), owner, verses)),
    }


def fuse(scores: Dict[str, np.ndarray], names: Sequence[str] = CHANNELS) -> np.ndarray:
    return sum(scores[n] for n in names) / len(names)


def ranks_of(score: np.ndarray, pairs: Sequence[tuple]) -> List[int]:
    """Place of each pair in the neighbour list of whichever of its two verses ranks it higher."""
    return [int(min((score[i] > score[i, j]).sum(), (score[j] > score[i, j]).sum())) + 1 for i, j in pairs]


def neighbours(score: np.ndarray, k: int) -> np.ndarray:
    top = np.argpartition(-score, k, axis=1)[:, :k]
    return np.take_along_axis(top, np.argsort(-np.take_along_axis(score, top, 1), 1, kind="stable"), 1)
