"""The same bias measurement after every package, next to the baselines it has to be read against.

    python3 research/cross-surah/measure_bias.py tum-kuran-03

Writes work/cross-surah/bias/<package>.json. "Near" always means at most 3 surahs apart. The Quran's own neighbouring
surahs do resemble each other more, so the target is not the random baseline; it is
  - every surah read in the same proportion,
  - near and far pairs judged alike once similarity and verse length are equal,
  - the same answer from a reader who sees no surah name or number.
"""

from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from typing import Dict, List, Sequence

import numpy as np

import similarity
from common import NEAR, WORK, Pair, active_candidates, cross_links, distance, load_decisions, load_graph, load_verses, pair_of, read_json, surah
from logistic import fit

BALANCED_FROM = "tum-kuran-03"  # first package dealt over the whole Quran
LINKED = ("kabul", "analitik")


def is_near(pair: Pair) -> bool:
    return 0 < distance(pair) <= NEAR


def share(pairs: Sequence[Pair]) -> dict:
    """Near share among pairs of two different surahs; the vector list also holds pairs inside one surah."""
    across = [p for p in pairs if distance(p)]
    return {"pairs": len(pairs), "acrossSurahs": len(across), "near": round(sum(map(is_near, across)) / max(1, len(across)), 3)}


def baselines(verse_ids: Sequence[str], pairs: Sequence[Pair], seed: int = 1) -> dict:
    """Near share if verses were paired blindly: all verses alike, and with each verse as often as it occurs in `pairs`."""
    rng = random.Random(seed)
    uniform = [(rng.choice(verse_ids), rng.choice(verse_ids)) for _ in range(200_000)]
    ends = [v for p in pairs for v in p] * max(1, 200_000 // max(1, len(pairs)))
    rng.shuffle(ends)
    shuffled = list(zip(ends[::2], ends[1::2]))
    return {name: share([p for p in ps if distance(p)])["near"] for name, ps in (("randomVerses", uniform), ("sameVersesShuffled", shuffled))}


def coverage(candidates: Sequence[Pair], decided: Dict[Pair, dict], only: Sequence[Pair]) -> dict:
    """Read share of each surah's candidates. Even reading means a narrow range."""
    total = Counter(s for p in candidates for s in {surah(p[0]), surah(p[1])})
    def spread(pairs: Sequence[Pair]) -> dict:
        read = Counter(s for p in pairs for s in {surah(p[0]), surah(p[1])})
        rates = sorted((read[s] / n, s) for s, n in total.items())
        big = [r for r, s in rates if total[s] >= 100]
        mean = sum(read.values()) / sum(total.values())
        noise = [(1 - mean) / (mean * total[s]) for _, s in rates if total[s] >= 100]
        return {"surahsWithReadPairs": sum(r > 0 for r, _ in rates), "lowest": [round(rates[0][0], 3), rates[0][1]],
                "highest": [round(rates[-1][0], 3), rates[-1][1]],
                "variationOverSurahsWith100Candidates": round(float(np.std(big) / np.mean(big)), 2) if big else None,
                "sameIfReadAtRandom": round(float(np.sqrt(np.mean(noise))), 2) if big else None}
    return {"thisPackage": spread(only), "allRead": spread([p for p in candidates if p in decided])}


def rate(rows: Sequence[dict], test) -> List[int]:
    return [sum(test(r) for r in rows), len(rows)]


def by_distance(rows: Sequence[dict], test) -> dict:
    apart = [(distance(pair_of(*r["pair"])), r) for r in rows]
    return {name: rate([r for d, r in apart if low <= d <= high], test) for name, low, high in (("sameSurah", 0, 0), ("near", 1, NEAR), ("far", NEAR + 1, 113))}


def distance_effect(rows: Sequence[dict], graph: dict) -> dict:
    """Does being near raise the odds of acceptance when similarity and length are held equal?"""
    verses, vectors = similarity.build(graph)
    index = {v.verse_id: v.index for v in verses}
    lengths = np.array([len(v.arabic_search_raw.split()) for v in verses])
    pairs = [pair_of(*r["pair"]) for r in rows]
    i, j = (np.array([index[p[s]] for p in pairs]) for s in (0, 1))
    apart = np.array([distance(p) for p in pairs])
    groups = {"near": (apart > 0) & (apart <= NEAR), "sameSurah": apart == 0}
    groups = {name: inside for name, inside in groups.items() if inside.any()}
    x = np.hstack([similarity.features(vectors, lengths, i, j), np.stack(list(groups.values()), 1).astype(float)])
    model = fit(x, np.array([float(r["decision"] == "kabul") for r in rows]))
    out = {}
    for name, effect, error in zip(groups, model.coef[-len(groups):], model.error[-len(groups):]):
        out[name] = {"logOdds": round(float(effect), 2), "standardError": round(float(error), 2), "clear": bool(abs(effect) > 2 * error)}
    return out


def recall(graph: dict, candidates: Sequence[Pair]) -> dict:
    """How many pairs named outside this search are linked, and how many are at least on a list to be read."""
    linked = {pair_of(r["fromVerseId"], r["toVerseId"]) for r in cross_links(graph)}
    listed = set(candidates) | set(load_decisions())
    out = {}
    for path in sorted((WORK / "lists").glob("*.json")):
        pairs = {pair_of(*(x["pair"] if isinstance(x, dict) else x)) for x in read_json(path)["pairs"]}
        pairs = {p for p in pairs if distance(p)}
        out[path.stem] = {"pairs": len(pairs), "linked": len(pairs & linked), "linkedOrListed": len(pairs & (linked | listed))}
    return out


def report(queue: str) -> dict:
    graph = load_graph()
    verse_ids = list(load_verses())
    rows = load_decisions(queue)
    if not rows:
        raise SystemExit(f"{queue}: karar yok")
    scan = load_decisions("tum-kuran-")
    lists = active_candidates()
    candidates = [c.pair for c in lists]
    source = {c.pair: c.source for c in lists}
    here = list(rows.values())
    links = [pair_of(r["fromVerseId"], r["toVerseId"]) for r in cross_links(graph)]
    accepted = [p for p, r in rows.items() if r["decision"] == "kabul"]
    readers = defaultdict(list)
    for r in here:
        if "reader" in r:
            readers[r["reader"]].append(r)
    checked = [r for r in here if r.get("check")]
    out = {
        "package": queue,
        "decisions": dict(Counter(r["decision"] for r in here)),
        "remainingCandidates": sum(p not in scan for p in candidates),
        "nearShare": {"graphLinks": share(links), "candidates": share(candidates), "unread": share([p for p in candidates if p not in scan]),
                      "read": share(list(rows)), "accepted": share(accepted),
                      "baselineForGraph": baselines(verse_ids, links),
                      "baselineForRead": baselines(verse_ids, list(rows))},
        "surahCoverage": coverage(candidates, scan, list(rows)),
        "acceptedOfRead": by_distance(here, lambda r: r["decision"] == "kabul"),
        "nearEffectAtEqualSimilarity": distance_effect(here, graph),
        "nearEffectAllBalancedPackages": distance_effect([r for r in scan.values() if BALANCED_FROM <= r["queue"] <= queue], graph)
        if queue >= BALANCED_FROM else None,
        "secondCheckDisagreement": by_distance(checked, lambda r: r["check"]["result"] == "anlasmazlik"),
        "acceptedByList": {s: rate([r for p, r in rows.items() if source.get(p) == s], lambda r: r["decision"] == "kabul") for s in ("v1-open", "v1-linked", "v2", "vektor")},
        "acceptedByReader": {k: rate(v, lambda r: r["decision"] == "kabul") for k, v in sorted(readers.items())},
        "recall": recall(graph, candidates),
    }
    blind_path = WORK / "blind" / f"{queue}.jsonl"
    if blind_path.exists():
        blind = [json.loads(line) for line in blind_path.read_text("utf-8").splitlines()]
        out["blindReading"] = {
            "sameAnswer": by_distance(blind, lambda r: (r["first"] in LINKED) == (r["blind"] in LINKED)),
            "acceptedWithNames": by_distance(blind, lambda r: r["first"] in LINKED),
            "acceptedBlind": by_distance(blind, lambda r: r["blind"] in LINKED),
            "firstRejectedBlindAccepted": sum(r["first"] == "ret" and r["blind"] == "kabul" for r in blind),
            "ofThoseLinkedAfterThirdReading": sum(r["first"] == "ret" and r["blind"] == "kabul" and rows[pair_of(*r["pair"])]["decision"] == "kabul" for r in blind),
        }
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("queue")
    out = report(parser.parse_args().queue)
    path = WORK / "bias" / f"{out['package']}.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
