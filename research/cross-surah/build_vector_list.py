"""The candidate list read from now on: each verse's nearest verses in meaning, out of the whole Quran.

Every verse is compared with every other one (vectors.py) and gets the same number of places, NEIGHBOURS. Surah number,
distance, shared words and earlier decisions are not used. Verses with the same wording count once: the copies do not
fill each other's places, and the first copy is the one that is compared. Pairs already decided or linked are left out.

    python3 research/cross-surah/build_vector_list.py --dir /tmp/bge-m3
"""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

import numpy as np

from common import NEAR, WORK, Pair, distance, load_decisions, load_graph, load_verses, pair_of, pair_order, read_json, recorded_pairs
from embed import texts
from vectors import fuse, load, neighbours, ranks_of

NEIGHBOURS = 10


def first_copies(rows: Sequence[str]) -> np.ndarray:
    """Index of the first verse with the same wording, for every verse."""
    seen: Dict[str, int] = {}
    return np.array([seen.setdefault(text, i) for i, text in enumerate(rows)])


def nearest_pairs(score: np.ndarray, first: np.ndarray, k: int) -> Dict[Tuple[int, int], int]:
    """(i, j) -> best place from either side, among verses that are first copies of their wording."""
    kept = np.flatnonzero(first == np.arange(len(first)))
    near = neighbours(score[np.ix_(kept, kept)], k)
    pairs: Dict[Tuple[int, int], int] = {}
    for row, i in enumerate(kept):
        for place, column in enumerate(near[row], 1):
            j = kept[column]
            key = (int(min(i, j)), int(max(i, j)))
            pairs[key] = min(pairs.get(key, k), place)
    return pairs


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dir", type=Path, required=True)
    parser.add_argument("--dry", action="store_true", help="print the measurement, write nothing")
    args = parser.parse_args()
    target = WORK / "candidates" / "vektor.tsv"
    if target.exists() and not args.dry:
        raise SystemExit(f"{target} already exists; a list that is being read is not regenerated")
    graph, ids = load_graph(), list(load_verses())
    index = {v: i for i, v in enumerate(ids)}
    first = first_copies(texts()["arabic"])
    scores = load(args.dir, np.array([index[p["verseId"]] for p in graph["propositions"]]), len(ids))
    fused = fuse(scores)
    found: Dict[Pair, int] = {pair_of(ids[i], ids[j]): place for (i, j), place in nearest_pairs(fused, first, NEIGHBOURS).items()}
    copies = defaultdict(list)
    for i, f in enumerate(first):
        copies[f].append(ids[i])
    same_words = {pair_of(a, b) for group in copies.values() for n, a in enumerate(group) for b in group[n + 1 :] if distance((a, b))}
    decided, linked = load_decisions(), recorded_pairs(graph)
    fresh = {p: (place, "bge_m3") for p, place in found.items()} | {p: (1, "same_wording") for p in same_words}
    fresh = {p: v for p, v in fresh.items() if p not in decided and p not in linked}

    outside = {
        "tafsirSourcedLinks": {pair_of(r["fromVerseId"], r["toVerseId"]) for r in graph["relations"] if r["evidenceStatus"] == "source_attributed"},
        "developmentList": {pair_of(*p) for p in read_json(WORK / "lists" / "development-30.json")["pairs"]},
    }
    def recall(score: np.ndarray, pairs: List[Pair]) -> dict:
        places = ranks_of(score, [(index[a], index[b]) for a, b in pairs])
        return {f"first{k}": sum(r <= k for r in places) for k in (5, 10, 20, 50)}
    known = [(p, decided[p]["decision"] == "kabul", found[p]) for p in found if p in decided]
    report = {
        "versesCompared": len(ids), "pairsCompared": len(ids) * (len(ids) - 1) // 2, "neighboursPerVerse": NEIGHBOURS,
        "sameWordingCopiesSkipped": int((first != np.arange(len(first))).sum()),
        "neighbourPairs": len(found), "alreadyLinked": len(found.keys() & linked), "alreadyDecided": len(known),
        "acceptedOfDecided": {"first5": [sum(a for _, a, r in known if r <= 5), sum(r <= 5 for *_, r in known)],
                              "sixthToTenth": [sum(a for _, a, r in known if r > 5), sum(r > 5 for *_, r in known)]},
        "pairsToRead": len(fresh), "ofThoseFirst5": sum(place <= 5 for place, _ in fresh.values()),
        "acrossSurahs": sum(distance(p) > 0 for p in fresh),
        "nearShareAcrossSurahs": round(sum(0 < distance(p) <= NEAR for p in fresh) / sum(distance(p) > 0 for p in fresh), 3),
        "recallOfPairsNamedElsewhere": {
            name: {"pairs": len(pairs), **{c: recall(s, sorted(pairs)) for c, s in (*scores.items(), ("together", fused))}} for name, pairs in outside.items()
        },
    }
    print(json.dumps(report, indent=1))
    if args.dry:
        return
    rows = "".join(f"{p[0]}\t{p[1]}\t4\t{fresh[p][0]}\t{fresh[p][1]}\n" for p in sorted(fresh, key=pair_order))
    target.write_text("a\tb\tlist\trank\tchannels\n" + rows, "utf-8")
    (WORK / "calibration" / "vektor.json").write_text(json.dumps(report, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main()
