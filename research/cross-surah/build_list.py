"""Second candidate list for the whole Quran: what the first list's fixed cut of five lexical hits left out.

The first list (candidates/tum-kuran.tsv) stays as it is and is still read to the end. This script learns from
the decisions already made which similarity leads to an accepted link, scores every cross-surah verse pair and adds
  - the best FLOOR pairs of every verse, so no verse and no surah is left without candidates,
  - further pairs up to CAP per verse while the expected acceptance is at least STRONG.
Scores only choose what is read. They are not shown to readers and are not a reason for a link.

    python3 research/cross-surah/build_list.py --date 2026-12-27
"""

from __future__ import annotations

import argparse
import json
from typing import Dict, List, Set

import numpy as np

import similarity
from common import (
    WORK, Pair, cross_links, distance, load_candidates, load_decisions, load_graph, pair_of, pair_order, read_json, recorded_pairs,
)
from logistic import auc, fit, predict, sigmoid

FLOOR, STRONG, CAP = 5, 0.5, 15


def select(scores: np.ndarray, surahs: np.ndarray, floor: int, strong: float, cap: int) -> Dict[tuple, int]:
    """(i, j) with i < j -> best rank from either side. Same-surah pairs are never returned."""
    chosen: Dict[tuple, int] = {}
    for i in range(len(surahs)):
        row = np.where(surahs == surahs[i], -np.inf, scores[i])
        top = np.argpartition(-row, cap)[:cap]
        for rank, j in enumerate(top[np.argsort(-row[top], kind="stable")], 1):
            if np.isfinite(row[j]) and (rank <= floor or sigmoid(row[j]) >= strong):
                key = (min(i, int(j)), max(i, int(j)))
                chosen[key] = min(chosen.get(key, cap), rank)
    return chosen


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--date", required=True)
    parser.add_argument("--dry", action="store_true", help="print the measurement, write nothing")
    args = parser.parse_args()
    target = WORK / "candidates" / "tum-kuran-2.tsv"
    if target.exists() and not args.dry:
        raise SystemExit(f"{target} already exists; a list that is being read is not regenerated")

    graph = load_graph()
    verses, vectors = similarity.build(graph)
    index = {v.verse_id: v.index for v in verses}
    surahs = np.array([v.surah for v in verses])
    lengths = np.array([len(v.arabic_search_raw.split()) for v in verses])
    decided = load_decisions("tum-kuran-")
    pairs: List[Pair] = sorted(decided, key=pair_order)
    i, j = (np.array([index[p[side]] for p in pairs]) for side in (0, 1))
    x = similarity.features(vectors, lengths, i, j)
    y = np.array([decided[p]["decision"] == "kabul" for p in pairs], float)
    held_out = np.zeros(len(y))
    fold = (j // 60) % 5  # whole verse blocks are held out, so one hub verse cannot sit on both sides
    for f in range(5):
        held_out[fold == f] = predict(fit(x[fold != f], y[fold != f]), x[fold == f])
    model = fit(x, y)

    chosen = select(similarity.all_scores(vectors, lengths, model.coef, model.intercept), surahs, FLOOR, STRONG, CAP)
    known: Set[Pair] = recorded_pairs(graph) | set(load_decisions()) | {c.pair for c in load_candidates() if c.source != "v2"}
    rows = sorted(
        ((pair_of(verses[a].verse_id, verses[b].verse_id), rank) for (a, b), rank in chosen.items()),
        key=lambda r: pair_order(r[0]),
    )
    fresh = [(p, rank) for p, rank in rows if p not in known]
    outside = {
        "tafsirSourcedLinks": [pair_of(r["fromVerseId"], r["toVerseId"]) for r in cross_links(graph) if r["evidenceStatus"] == "source_attributed"],
        "developmentList": [pair_of(*p) for p in read_json(WORK / "lists" / "development-30.json")["pairs"]],
    }
    selected = {p for p, _ in rows}
    recall = {}
    for name, listed in outside.items():
        across = {p for p in listed if distance(p)}
        recall[name] = {"pairs": len(across), "foundByThisSelection": len(across & selected)}
    text = (
        "a\tb\tlist\trank\tchannels\n" + "".join(f"{p[0]}\t{p[1]}\t3\t{rank}\tlearned_similarity\n" for p, rank in fresh)
    )
    report = {
        "date": args.date,
        "trainedOnDecisions": len(y),
        "accepted": int(y.sum()),
        "heldOutAuc": round(auc(y, held_out), 3),
        "acceptedByHeldOutTenth": [round(float(part.mean()), 2) for part in np.array_split(y[np.argsort(held_out)], 10)],
        "features": [*similarity.NAMES, "log_shorter_verse", "log_longer_verse"],
        "coef": [round(float(c), 4) for c in model.coef],
        "intercept": round(model.intercept, 4),
        "floor": FLOOR, "strong": STRONG, "cap": CAP,
        "selectedPairs": len(rows),
        "newPairs": len(fresh),
        "newPairsNearShare": round(sum(distance(p) <= 3 for p, _ in fresh) / len(fresh), 3),
        "recallOfPairsNamedElsewhere": recall,
    }
    if args.dry:
        print(json.dumps(report, indent=1))
        return
    target.write_text(text, "utf-8")
    (WORK / "calibration" / f"{args.date}.json").write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
