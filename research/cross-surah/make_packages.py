"""Splits every undecided candidate into packages that each look like the whole.

The first two packages were cut in mushaf order of the shared verse, so surahs 2-10 were read first and nearby
surahs looked closer than they are. Here pairs that share a verse stay together in groups of at most GROUP (one
reader then judges them with one measure), the groups are laid out in mushaf order and every run of consecutive
groups is dealt to different packages. Any package, read alone, is therefore spread over the whole Quran.

The list is read in two rounds: first each verse's five nearest verses, then its sixth to tenth. Each round is dealt by
itself, so the strongest relations of the whole Quran come first and reading can stop after any package.

    python3 research/cross-surah/make_packages.py --first 4 --size 1000 --seed 20270101
"""

from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from typing import Dict, List, Sequence, Tuple

from common import NEAR, WORK, Pair, distance, load_decisions, order, pair_order, surah

GROUP = 8
FIRST_ROUND = 5
PLAN = WORK / "candidates" / "paket-plani.tsv"
Group = Tuple[str, List[Pair]]


def group_by_shared_verse(pairs: Sequence[Pair], limit: int = GROUP) -> List[Group]:
    degree = Counter(v for p in pairs for v in p)
    by_hub: Dict[str, List[Pair]] = defaultdict(list)
    for p in sorted(pairs, key=pair_order):
        by_hub[max(p, key=lambda v: (degree[v], order(v)))].append(p)
    groups = []
    for hub in sorted(by_hub, key=order):
        # Strided, so a hub that is split does not put its near partners in one group and its far ones in another.
        rows = by_hub[hub]
        parts = -(-len(rows) // limit)
        groups += [(hub, rows[k::parts]) for k in range(parts)]
    return groups


def deal(groups: Sequence[Group], count: int, seed: int) -> List[List[Group]]:
    """Runs of `count` neighbouring groups go to `count` different packages, bigger groups to the emptier ones."""
    rng = random.Random(seed)
    packages: List[List[Group]] = [[] for _ in range(count)]
    size = [0] * count
    for start in range(0, len(groups), count):
        run = sorted(groups[start : start + count], key=lambda g: -len(g[1]))
        free = sorted(range(count), key=lambda k: (size[k], rng.random()))
        for g, k in zip(run, free):
            packages[k].append(g)
            size[k] += len(g[1])
    return packages


def cover_all_surahs(packages: List[List[Group]], first: int = 0) -> None:
    """The first package must show the procedure on all surahs: swap in a group for each surah it misses."""
    def surahs(groups: Sequence[Group]) -> Counter:
        return Counter(surah(v) for _, ps in groups for p in ps for v in p)

    everywhere = set().union(*(surahs(p) for p in packages))
    for missing in sorted(everywhere - set(surahs(packages[first]))):
        have = surahs(packages[first])
        if have[missing]:
            continue
        options = [(k, g) for k, p in enumerate(packages) if k != first for g in p if any(surah(v) == missing for x in g[1] for v in x)]
        k, g = min(options, key=lambda o: (len(o[1][1]), o[0], order(o[1][0])))
        spare = [
            x for x in packages[first]
            if all(have[s] > c for s, c in Counter(surah(v) for p in x[1] for v in p).items())
        ]
        out = min(spare, key=lambda x: (abs(len(x[1]) - len(g[1])), abs(surah(x[0]) - surah(g[0])), order(x[0])))
        packages[first].remove(out)
        packages[first].append(g)
        packages[k].remove(g)
        packages[k].append(out)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--first", type=int, required=True, help="number of the first package")
    parser.add_argument("--size", type=int, default=1000)
    parser.add_argument("--seed", type=int, required=True)
    args = parser.parse_args()
    if PLAN.exists():
        raise SystemExit(f"{PLAN} already exists; pairs are not moved between packages once reading has begun")
    decided = load_decisions()
    places = {}
    for line in (WORK / "candidates" / "vektor.tsv").read_text("utf-8").splitlines()[1:]:
        a, b, _, place, _ = line.split("\t")
        if (a, b) not in decided:
            places[a, b] = int(place)
    pairs = list(places)
    packages = []
    for chosen in ([p for p in pairs if places[p] <= FIRST_ROUND], [p for p in pairs if places[p] > FIRST_ROUND]):
        dealt = deal(group_by_shared_verse(chosen), round(len(chosen) / args.size), args.seed)
        cover_all_surahs(dealt)
        packages += dealt
    count = len(packages)
    rng = random.Random(args.seed + 1)
    lines = ["package\tgroup\tshared\ta\tb"]
    for n, groups in enumerate(packages, args.first):
        rng.shuffle(groups)  # each reader pack is mixed too: a strict reader must not hit one part of the Quran
        lines += [f"{n:02}\t{k}\t{hub}\t{p[0]}\t{p[1]}" for k, (hub, ps) in enumerate(groups, 1) for p in ps]
    PLAN.write_text("\n".join(lines) + "\n", "utf-8")
    sizes = [sum(len(ps) for _, ps in p) for p in packages]
    near = [sum(distance(x) <= NEAR for _, ps in p for x in ps) / s for p, s in zip(packages, sizes)]
    surahs = [len({surah(v) for _, ps in p for x in ps for v in x}) for p in packages]
    print(json.dumps({"pairs": len(pairs), "packages": count, "size": [min(sizes), max(sizes)],
                      "nearShare": [round(min(near), 3), round(max(near), 3)], "surahsPerPackage": [min(surahs), max(surahs)],
                      "surahsInFirst": surahs[0]}, indent=1))


if __name__ == "__main__":
    main()
