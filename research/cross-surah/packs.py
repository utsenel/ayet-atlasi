"""Reading packs for one package of paket-plani.tsv. Packs live in a scratch directory, not in the repository.

    python3 research/cross-surah/packs.py read   03 --dir /tmp/atlas-03   # first decision, about 100 pairs a pack
    python3 research/cross-surah/packs.py check  03 --dir /tmp/atlas-03   # second check of what the readers accepted
    python3 research/cross-surah/packs.py blind  03 --dir /tmp/atlas-03   # same pairs, no names, no numbers, no decision
    python3 research/cross-surah/packs.py third  03 --dir /tmp/atlas-03   # rejected first, accepted blind: decide again

`check` and `third` stop when a reader file is missing, out of order or malformed.
"""

from __future__ import annotations

import argparse
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, List, Sequence, Set, Tuple

from common import ROOT, WORK, order, pair_of, load_graph, load_verses, read_json

READ, CHECK, BLIND = 105, 55, 210  # pairs per pack
TEXTS = ("bridgeTr", "contributionTr", "differenceTr", "scopeTr")
TYPES = (
    "explained_by specified_by conditioned_by illustrated_by supported_by complemented_by contrasted_with "
    "narrative_resolved_by means_to_goal cause_to_consequence principle_applied_by reformulated_by"
).split()
FORBIDDEN = re.compile(r"\b(s\d{3}[a-z]?-|aday\w*|paket|önerme(?!me))|—|m[ae]m[ae]\w* yasa", re.I)


class Book:
    def __init__(self) -> None:
        graph = load_graph()
        self.verses = load_verses()
        self.surahs = {s["id"]: s["name"] for s in read_json(ROOT / "data" / "corpus.json")["surahs"]}
        self.families = {f["id"]: f["titleTr"] for f in graph["families"]}
        self.propositions = {p["id"]: p for p in graph["propositions"]}
        self.of_verse: Dict[str, List[dict]] = defaultdict(list)
        for p in graph["propositions"]:
            self.of_verse[p["verseId"]].append(p)

    def neighbours(self, verse_id: str) -> List[Tuple[str, dict]]:
        s, a = order(verse_id)
        found = [("önce", self.verses.get(f"{s}:{a - 1}")), ("sonra", self.verses.get(f"{s}:{a + 1}"))]
        return [(when, v) for when, v in found if v]

    def verse(self, verse_id: str, shown: Set[str], families: Set[str]) -> str:
        v = self.verses[verse_id]
        head = f"[{verse_id}] {self.surahs[v['surah']]}"
        if verse_id in shown:
            return f"{head} — yukarıda\n"
        shown.add(verse_id)
        out = f"{head}\n{v['arabic']}\n{v['translation']}\n"
        out += "".join(f"  ({when} {x['id']}: {cut(x['translation'])})\n" for when, x in self.neighbours(verse_id))
        for p in self.of_verse[verse_id]:
            families.update(p["familyIds"])
            speaker = "" if p["speaker"]["labelTr"] == "İlâhî hitap" else f" [söyleyen: {p['speaker']['labelTr']}]"
            limits = [f["labelTr"] for k in ("conditions", "exceptions") for f in p[k]]
            note = f" [kayıt: {'; '.join(limits)}]" if limits else ""
            out += f"• {p['id']} {{{','.join(p['familyIds'])}}} {p['statementTr']} ⟨{p['evidence']['text']}⟩{speaker}{note}\n"
        return out

    def family_names(self, families: Set[str]) -> str:
        return "\n=====\nAile adları (familyId seçerken)\n" + "\n".join(f"{f}: {self.families[f]}" for f in sorted(families)) + "\n"


def cut(text: str, limit: int = 170) -> str:
    return text if len(text) <= limit else text[:limit].rsplit(" ", 1)[0] + " …"


def key(pair: Sequence[str]) -> str:
    return f"{pair[0]}-{pair[1]}"


def plan(package: str) -> List[Tuple[str, List[Tuple[str, str]]]]:
    groups: Dict[str, Tuple[str, list]] = {}
    for line in (WORK / "candidates" / "paket-plani.tsv").read_text("utf-8").splitlines()[1:]:
        n, g, shared, a, b = line.split("\t")
        if n == package:
            groups.setdefault(g, (shared, []))[1].append((a, b))
    return list(groups.values())


def split(items: Sequence, sizes: Sequence[int], target: int) -> List[List]:
    """Near-equal packs of about `target` pairs without cutting a group."""
    total = sum(sizes)
    count = max(1, round(total / target))
    packs: List[List] = [[] for _ in range(count)]
    done = 0
    for item, size in zip(items, sizes):
        packs[min(count - 1, int((done + size / 2) * count / total))].append(item)
        done += size
    return [p for p in packs if p]


def write(folder: Path, name: str, text: str, keys: List[str]) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f"{name}.md").write_text(text, "utf-8")
    (folder / f"{name}.keys").write_text(json.dumps(keys), "utf-8")
    print(name, len(keys), "çift", len(text), "karakter")


def reader_pack(book: Book, name: str, groups: Sequence[Tuple[str, List[Tuple[str, str]]]]) -> Tuple[str, List[str]]:
    shown: Set[str] = set()
    families: Set[str] = set()
    keys: List[str] = []
    out = f"# Paket {name}\n"
    for shared, pairs in groups:
        out += f"\n=====\nORTAK AYET {book.verse(shared, shown, families)}"
        for p in pairs:
            keys.append(key(p))
            out += f"\n## {key(p)}\n{book.verse(p[0] if p[1] == shared else p[1], shown, families)}"
    return out + book.family_names(families), keys


def read_rows(folder: Path, keys_folder: Path, field: str = "pair") -> List[dict]:
    rows: List[dict] = []
    for keys_path in sorted(keys_folder.glob("*.keys")):
        path = folder / f"{keys_path.stem}.jsonl"
        if not path.exists():
            raise SystemExit(f"{path} yok: okuma bitmemiş")
        part = [json.loads(line) for line in path.read_text("utf-8").splitlines() if line.strip()]
        if [r[field] for r in part] != json.loads(keys_path.read_text("utf-8")):
            raise SystemExit(f"{path}: satırlar paketteki sırayla aynı değil")
        rows += part
    return rows


def problems(row: dict, book: Book) -> List[str]:
    """What keeps a reader's row from being written to the graph."""
    a, b = row["pair"].split("-")
    decision = row.get("decision")
    if decision not in ("kabul", "analitik", "ret", "beklemede"):
        return [f"geçersiz karar {decision}"]
    found = [] if len(row.get("reasonTr", "").strip()) >= 30 else ["gerekçe kısa"]
    if decision in ("kabul", "analitik"):
        texts = [row.get(f, "").strip() for f in TEXTS]
        if len(set(texts)) < 4 or min(map(len, texts)) < 15:
            found.append("dört açıklama eksik ya da aynı")
        found += [f"iç söz: {m[0]}" for t in texts if (m := FORBIDDEN.search(t))]
    if decision == "kabul":
        ends = [book.propositions.get(row.get(f)) for f in ("from", "to")]
        if None in ends or {e["verseId"] for e in ends} != {a, b}:
            found.append("uçlar bu iki ayetin önermeleri değil")
        elif row.get("familyId") not in ends[0]["familyIds"] + ends[1]["familyIds"]:
            found.append("aile iki uçta da yok")
        if row.get("type") not in TYPES:
            found.append(f"geçersiz tür {row.get('type')}")
    if decision == "analitik":
        for f, verse in (("fromPatternAr", a), ("toPatternAr", b)):
            if not row.get(f) or row[f] not in book.verses[verse]["arabic"]:
                found.append(f"{f} ayette yok")
        if len(row.get("typeLabelTr", "")) < 4:
            found.append("karşılaştırma adı yok")
    return found


def first_decisions(folder: Path) -> Dict[str, dict]:
    """Reader decisions; a pair decided again in a third reading keeps the later one."""
    rows = read_rows(folder / "out", folder / "in")
    if (folder / "tin").exists():
        rows += read_rows(folder / "tout", folder / "tin")
    return {r["pair"]: r for r in rows}


def check_pack(book: Book, name: str, rows: Sequence[dict]) -> Tuple[str, List[str]]:
    shown: Set[str] = set()
    families: Set[str] = set()
    out = f"# Paket {name}\n"
    for r in rows:
        a, b = r["pair"].split("-")
        out += f"\n=====\n## {r['pair']} — {r['decision']}\n{book.verse(a, shown, families)}{book.verse(b, shown, families)}"
        if r["decision"] == "kabul":
            ends = [book.propositions[r[f]]["verseId"] for f in ("from", "to")]
            out += f"KARAR {ends[0]} → {ends[1]} tür {r['type']} aile {r['familyId']}\n  from {r['from']} | to {r['to']}\n"
        else:
            out += f"ANALİTİK {r['typeLabelTr']}: ⟨{r['fromPatternAr']}⟩ / ⟨{r['toPatternAr']}⟩\n"
        out += f"  gerekçe: {r['reasonTr']}\n" + "".join(f"  {f}: {r[f]}\n" for f in TEXTS)
    return out + book.family_names(families), [r["pair"] for r in rows]


def blind_pack(book: Book, name: str, rows: Sequence[Tuple[str, str]], start: int) -> Tuple[str, List[str]]:
    out, keys = f"# Paket {name}\n", []
    for n, pair in enumerate(rows, start):
        keys.append(f"{n:04}")
        out += f"\n## {n:04}\n"
        for label, verse_id in zip("AB", pair):
            v = book.verses[verse_id]
            out += f"{label}: {v['arabic']}\n{v['translation']}\n"
            out += "".join(f"  ({when}: {cut(x['translation'])})\n" for when, x in book.neighbours(verse_id))
    return out, keys


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("step", choices=("read", "check", "blind", "third"))
    parser.add_argument("package")
    parser.add_argument("--dir", type=Path, required=True)
    args = parser.parse_args()
    folder: Path = args.dir
    for name in ("in", "out", "cin", "cout", "bin", "bout", "tmp"):
        (folder / name).mkdir(parents=True, exist_ok=True)
    for brief in (WORK / "briefs").glob("*.md"):
        text = brief.read_text("utf-8").replace("{DIR}", str(folder)).replace("{REPO}", str(ROOT))
        (folder / brief.name).write_text(text, "utf-8")
    book, groups = Book(), plan(args.package)
    if args.step == "read":
        for n, part in enumerate(split(groups, [len(ps) for _, ps in groups], READ), 1):
            name = f"r{args.package}-{n:02}"
            write(folder / "in", name, *reader_pack(book, name, part))
        return
    if args.step == "blind":
        pairs = [p for _, ps in groups for p in ps]
        random.Random(int(args.package)).shuffle(pairs)
        # Either verse may come first, so the order does not give the place in the mushaf away.
        shown = [p if random.Random(key(p)).random() < 0.5 else (p[1], p[0]) for p in pairs]
        (folder / "blind-map.json").write_text(json.dumps({f"{n:04}": key(pair_of(*p)) for n, p in enumerate(shown, 1)}), "utf-8")
        start = 1
        for n, part in enumerate(split(shown, [1] * len(shown), BLIND), 1):
            name = f"b{args.package}-{n:02}"
            write(folder / "bin", name, *blind_pack(book, name, part, start))
            start += len(part)
        return
    first = first_decisions(folder)
    bad = [(k, e) for k, r in first.items() if (e := problems(r, book))]
    for k, e in bad:
        print("SORUN", k, "; ".join(e))
    if bad:
        raise SystemExit(f"{len(bad)} satır düzeltilmeden sürmez")
    print(dict(Counter(r["decision"] for r in first.values())))
    if args.step == "third":
        names = json.loads((folder / "blind-map.json").read_text("utf-8"))
        blind = {names[r["k"]]: r["decision"] for r in read_rows(folder / "bout", folder / "bin", "k")}
        again = {k for k, r in first.items() if r["decision"] == "ret" and blind[k] == "kabul"}
        rest = [(hub, [p for p in ps if key(p) in again]) for hub, ps in groups]
        rest = [(hub, ps) for hub, ps in rest if ps]
        for n, part in enumerate(split(rest, [len(ps) for _, ps in rest], READ), 1):
            name = f"t{args.package}-{n:02}"
            (folder / "tout").mkdir(exist_ok=True)
            write(folder / "tin", name, *reader_pack(book, name, part))
        return
    packed = {k for f in (folder / "cin").glob("*.keys") for k in json.loads(f.read_text("utf-8"))}
    accepted = [r for r in first.values() if r["decision"] in ("kabul", "analitik") and r["pair"] not in packed]
    start = len(list((folder / "cin").glob("*.keys"))) + 1
    for n, part in enumerate(split(accepted, [1] * len(accepted), CHECK), start):
        name = f"c{args.package}-{n:02}"
        write(folder / "cin", name, *check_pack(book, name, part))


if __name__ == "__main__":
    main()
