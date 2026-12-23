"""Cross-surah candidate pairs for verses that have no cross-surah link yet.

Reuses the V6-H lexical channels, fusion weights, pool and multi-signal gate. Existing links are
used only to drop pairs that are already recorded, never as a retrieval signal. The queue carries
channel names but no scores or ranks: the first editorial decision must not see them. Ranks go to a
separate origin file, so acceptance can be measured per rank after the decisions are written.

    python3 research/hybrid-v6/export_cross_surah.py --queue-id pilot-100 --pick 100 --seed 20261223

With --all-verses nothing is drawn: every verse is a query, linked or not, and the whole candidate
list goes to candidates/<queue-id>.tsv. Its pairs are then decided package by package.

    python3 research/hybrid-v6/export_cross_surah.py --queue-id tum-kuran --all-verses
"""

from __future__ import annotations

import argparse
import json
import random
from multiprocessing import Pool
from pathlib import Path
from typing import Dict, List, Set, Tuple

import numpy as np

from channels import RetrievalChannels, count_supporting_signals, rrf_fuse, specialist_quota_union
from normalize import load_corpus

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "work" / "cross-surah"
# Same values as run.py for the channels that need no embedding model.
WEIGHTS = {"ar_char_tfidf": 1.0, "ar_morph_bm25": 1.35, "tr_bm25": 0.85, "ontology_struct": 1.25}
QUOTAS = {"ontology_struct": 25, "ar_morph_bm25": 40, "ar_char_tfidf": 20}
Pair = Tuple[str, str]


def order(vid: str) -> Tuple[int, int]:
    surah, ayah = vid.split(":")
    return int(surah), int(ayah)


def pair_of(a: str, b: str) -> Pair:
    return (a, b) if order(a) <= order(b) else (b, a)


def recorded_pairs() -> Tuple[Set[Pair], Set[Pair]]:
    """(meaning pairs, all pairs that already have a link or a decision), cross-surah only."""
    graph = json.loads((ROOT / "data" / "meaning-graph.json").read_text("utf-8"))
    verse_of = {p["id"]: p["verseId"] for p in graph["propositions"]}
    meaning = {pair_of(verse_of[r["from"]], verse_of[r["to"]]) for r in graph["relations"]}
    network = json.loads((ROOT / "data" / "surah-network.json").read_text("utf-8"))
    known = {pair_of(r["fromVerseId"], r["toVerseId"]) for r in network["relations"]}
    for path in sorted((WORK / "queues").glob("*.json")):
        known |= {pair_of(*p["pair"]) for p in json.loads(path.read_text("utf-8"))["pairs"]}
    cross = lambda pairs: {p for p in pairs if p[0].split(":")[0] != p[1].split(":")[0]}
    return cross(meaning), cross(meaning | known)


def candidates_for(ch: RetrievalChannels, idx: int, known: Set[Pair], per_verse: int) -> List[dict]:
    query = ch.verses[idx]
    scores = ch.score_all_targets(idx)
    same_surah = np.array([v.surah == query.surah for v in ch.verses])
    for channel in scores.values():
        channel[same_surah] = -np.inf
    fused, ranks = rrf_fuse(scores, channel_weights=WEIGHTS, k=60, top_n_per_channel=250)
    fused[same_surah] = -np.inf
    found: List[dict] = []
    for target in specialist_quota_union(idx, scores, fused, quotas=QUOTAS, rrf_quota=60, max_pool=120):
        other = ch.verses[target]
        pair = pair_of(query.verse_id, other.verse_id)
        if pair in known:
            continue
        shared = sorted(set(query.content_roots) & set(other.content_roots))
        support, signals = count_supporting_signals(target, ranks, scores, shared)
        if support < 2:
            continue
        found.append({"pair": pair, "channels": signals, "queryVerse": query.verse_id, "rank": len(found) + 1})
        if len(found) == per_verse:
            break
    return found


_STATE: Dict[str, object] = {}


def _work(idx: int) -> List[dict]:
    return candidates_for(_STATE["channels"], idx, _STATE["known"], _STATE["per_verse"])


def pick_even(rows: List[dict], count: int, seed: int, per_verse: int) -> List[dict]:
    """Seeded draw with equal shares per rank and no verse queried twice, so the pilot is not cherry-picked."""
    rng = random.Random(seed)
    picked: List[dict] = []
    used: Set[str] = set()
    for rank in range(1, per_verse + 1):
        pool = [r for r in rows if r["rank"] == rank]
        rng.shuffle(pool)
        share = count // per_verse + (1 if rank <= count % per_verse else 0)
        for row in pool:
            if share == 0:
                break
            if row["queryVerse"] in used:
                continue
            used.add(row["queryVerse"])
            picked.append(row)
            share -= 1
    return sorted(picked, key=lambda r: (order(r["pair"][0]), order(r["pair"][1])))


def merge_queries(rows: List[dict], linked: Set[str]) -> List[dict]:
    """One row per pair with its best rank. List 1: a verse without a cross-surah link asked for it."""
    merged: Dict[Pair, dict] = {}
    for row in rows:
        kept = merged.setdefault(row["pair"], {"pair": row["pair"], "rank": row["rank"], "list": 2, "channels": set()})
        kept["rank"] = min(kept["rank"], row["rank"])
        kept["channels"] |= set(row["channels"])
        if row["queryVerse"] not in linked:
            kept["list"] = 1
    return sorted(merged.values(), key=lambda r: (order(r["pair"][0]), order(r["pair"][1])))


def format_rows(rows: List[dict]) -> str:
    lines = ["\t".join([*r["pair"], str(r["list"]), str(r["rank"]), ",".join(sorted(r["channels"]))]) for r in rows]
    return "\n".join(["a\tb\tlist\trank\tchannels", *lines]) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--queue-id", required=True)
    parser.add_argument("--pick", type=int)
    parser.add_argument("--seed", type=int)
    parser.add_argument("--all-verses", action="store_true")
    parser.add_argument("--per-verse", type=int, default=5)
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    if not args.all_verses and (args.pick is None or args.seed is None):
        parser.error("--pick and --seed are required unless --all-verses is given")
    queue_path = WORK / "queues" / f"{args.queue_id}.json"
    full_path = WORK / "candidates" / f"{args.queue_id}.tsv"
    for path in (queue_path, full_path):
        if path.exists():
            raise SystemExit(f"{path} already exists; a decided queue is not regenerated")

    verses, corpus_hash = load_corpus(ROOT)
    channels = RetrievalChannels(verses, ROOT, ROOT / "research" / "hybrid-v6" / ".cache", corpus_hash, dense_backend="none")
    meaning, known = recorded_pairs()
    linked = {v for pair in meaning for v in pair}
    open_verses = [v.index for v in verses if args.all_verses or v.verse_id not in linked]
    _STATE.update(channels=channels, known=known, per_verse=args.per_verse)
    with Pool(args.jobs) as pool:  # fork: workers share the built indexes
        per_query = pool.map(_work, open_verses, chunksize=32)

    if args.all_verses:
        rows = merge_queries([r for rows in per_query for r in rows], linked)
        full_path.write_text(format_rows(rows), "utf-8")
        print(json.dumps({
            "verses": len(open_verses),
            "versesWithoutCandidates": sum(1 for r in per_query if not r),
            "uniquePairs": len(rows),
            "fromVersesWithoutLink": sum(1 for r in rows if r["list"] == 1),
            "onlyFromLinkedVerses": sum(1 for r in rows if r["list"] == 2),
        }, indent=1))
        return

    unique: Dict[Pair, dict] = {}
    for row in (r for rows in per_query for r in rows):
        kept = unique.get(row["pair"])
        if kept is None or row["rank"] < kept["rank"]:
            unique[row["pair"]] = row
    rows = list(unique.values())
    picked = pick_even(rows, args.pick, args.seed, args.per_verse)
    stats = {
        "openVerses": len(open_verses),
        "versesWithCandidates": sum(1 for r in per_query if r),
        "directedCandidates": sum(len(r) for r in per_query),
        "uniquePairs": len(rows),
        "picked": len(picked),
        "seed": args.seed,
        "perVerse": args.per_verse,
        "denseModel": None,
        "corpusSha256": corpus_hash,
    }
    queue = {
        "id": args.queue_id,
        "titleTr": f"Sûreler arası bağı olmayan ayetlerden {len(picked)} aday",
        "originTr": "research/hybrid-v6 sözcüksel kanalları; en az iki sinyal, ayet başına en çok "
        f"{args.per_verse} aday, sıra başına eşit pay, tohum {args.seed}. Vektör kanalı kullanılmadı.",
        "pairs": [{"pair": list(r["pair"]), "channels": r["channels"]} for r in picked],
    }
    origin = {
        "queue": args.queue_id,
        "noteTr": "Sıralar yalnız kararlar yazıldıktan sonra ölçüm için okunur; karar gerekçesi değildir.",
        "stats": stats,
        "pairs": [{"pair": list(r["pair"]), "queryVerse": r["queryVerse"], "rank": r["rank"]} for r in picked],
    }
    (WORK / "candidates").mkdir(exist_ok=True)
    for path, payload in ((queue_path, queue), (WORK / "candidates" / f"{args.queue_id}-origin.json", origin)):
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(json.dumps(stats, indent=1))


if __name__ == "__main__":
    main()
