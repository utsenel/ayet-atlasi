"""Shared loading for the cross-surah procedure. Read-only: nothing here writes to the graph or the corpus."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Dict, List, NamedTuple, Set, Tuple

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "work" / "cross-surah"
sys.path.insert(0, str(ROOT / "research" / "hybrid-v6"))

Pair = Tuple[str, str]
NEAR = 3  # surahs apart; the distance the nearby-surah question is measured at


class Candidate(NamedTuple):
    pair: Pair
    source: str  # "v1-open", "v1-linked", "v2", "vektor"
    channels: Tuple[str, ...]


def order(verse_id: str) -> Tuple[int, int]:
    surah, ayah = verse_id.split(":")
    return int(surah), int(ayah)


def surah(verse_id: str) -> int:
    return int(verse_id.split(":")[0])


def pair_of(a: str, b: str) -> Pair:
    return (a, b) if order(a) <= order(b) else (b, a)


def distance(pair: Pair) -> int:
    return abs(surah(pair[0]) - surah(pair[1]))


def pair_order(pair: Pair) -> Tuple[Tuple[int, int], Tuple[int, int]]:
    return order(pair[0]), order(pair[1])


def read_json(path: Path) -> dict:
    return json.loads(path.read_text("utf-8"))


def load_graph() -> dict:
    return read_json(ROOT / "data" / "meaning-graph.json")


def load_verses() -> Dict[str, dict]:
    return {v["id"]: v for v in read_json(ROOT / "data" / "corpus.json")["verses"]}


def load_decisions(prefix: str = "") -> Dict[Pair, dict]:
    """Every recorded decision; `prefix` keeps only the queues whose id starts with it."""
    found: Dict[Pair, dict] = {}
    for path in sorted((WORK / "decisions").glob("*.jsonl")):
        if path.stem.startswith(prefix):
            for line in path.read_text("utf-8").splitlines():
                if line.strip():
                    row = json.loads(line)
                    found[pair_of(*row["pair"])] = row
    return found


def load_candidates() -> List[Candidate]:
    """Every list ever made. The vector list may repeat a pair of the older two; then the later row is the one in use."""
    rows: List[Candidate] = []
    for name, version in (("tum-kuran.tsv", 1), ("tum-kuran-2.tsv", 2), ("vektor.tsv", 3)):
        path = WORK / "candidates" / name
        if not path.exists():
            continue
        for line in path.read_text("utf-8").splitlines()[1:]:
            a, b, part, _rank, channels = line.split("\t")
            source = "vektor" if version == 3 else "v2" if version == 2 else ("v1-open" if part == "1" else "v1-linked")
            rows.append(Candidate((a, b), source, tuple(channels.split(","))))
    return rows


def active_candidates() -> List[Candidate]:
    """What the scan consists of now: pairs already decided in it, and the vector list. The older lists are kept but no longer read."""
    decided = load_decisions("tum-kuran-")
    rows = {c.pair: c for c in load_candidates()}
    return [c for c in rows.values() if c.source == "vektor" or c.pair in decided]


def cross_links(graph: dict) -> List[dict]:
    return [r for r in graph["relations"] if surah(r["fromVerseId"]) != surah(r["toVerseId"])]


def recorded_pairs(graph: dict) -> Set[Pair]:
    return {pair_of(r["fromVerseId"], r["toVerseId"]) for r in graph["relations"]}
