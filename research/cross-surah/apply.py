"""Writes one fully read package to the decision log and the seed files. Existing links and propositions stay.

    python3 research/cross-surah/apply.py 03 --dir /tmp/atlas-03 --date 2026-12-27 [--dry]

Every accepted link and comparison needs an independent second check; a disagreement is stored as `beklemede`.
The only change made to an existing proposition is an added family id. Run `npm run build:meaning` afterwards.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

from common import ROOT, WORK, load_candidates
from packs import TEXTS, Book, first_decisions, key, plan, problems, read_rows

FIXABLE = {*TEXTS, "type", "from", "to", "familyId", "reasonTr", "fromPatternAr", "toPatternAr", "typeLabelTr"}
STANDALONE = {"practice.json"}  # tests/meaning-build.test.mjs compiles this pack without the others
SUMMARY = "Arapça sınırlı önermelerin editoryal karşılaştırması; kaynak onaylı ilişki olarak sınıflandırılmadı."


def settle(row: dict, check: dict | None, book: Book) -> Tuple[dict, dict | None, List[str]]:
    """(reader row after the second check, stored check, errors)."""
    if row["decision"] not in ("kabul", "analitik"):
        return row, None, []
    if not check:
        return row, None, ["ikinci kontrol yok"]
    note = check["noteTr"].strip()
    if check["verdict"] == "anlasmazlik":
        reason = f"İlk okuma bağ önerdi: {row['reasonTr'].strip()} İkinci kontrol katılmadı: {note}"
        return {**row, "decision": "beklemede", "reasonTr": reason}, {"result": "anlasmazlik", "noteTr": note}, []
    if check["verdict"] == "duzelt":
        fix = check.get("fix") or {}
        if not fix or set(fix) - FIXABLE:
            return row, None, [f"düzeltme alanları geçersiz: {sorted(fix)}"]
        row = {**row, **fix}
        note += " (Metin bu nota göre düzeltildi.)"
    elif check["verdict"] != "uygun":
        return row, None, [f"geçersiz kontrol sonucu {check['verdict']}"]
    return row, {"result": "uygun", "noteTr": note}, problems(row, book)


def add_family(text: str, proposition: str, family: str) -> str:
    """Appends one family id without touching any other character of the seed file."""
    start = re.search(rf'"id"\s*:\s*"{re.escape(proposition)}"', text).start()
    first = text.index('"familyIds"', start)
    listed = text[first : text.index("]", first)]
    last = first + listed.rindex('"') + 1
    lines = re.search(r'\n(\s*)"[^"]*"\s*$', listed)
    gap = f",\n{lines[1]}" if lines else (", " if '", "' in listed else ",")
    changed = f'{text[:last]}{gap}"{family}"{text[last:]}'

    def rest(source: str) -> Tuple[dict, List[str]]:
        data, families = json.loads(source), []
        for p in data["propositions"]:
            if p["id"] == proposition:
                families = p.pop("familyIds")
        return data, families

    (old, before), (new, after) = rest(text), rest(changed)
    if old != new or after != [*before, family]:
        raise SystemExit(f"{proposition}: beklenmeyen değişiklik")
    return changed


def shared_family(relation: dict, book: Book, home: Dict[str, Path], packs: Dict[Path, dict]) -> str:
    """The reader's family, unless an end lives in a pack that must compile alone and does not define it."""
    for end in ("from", "to"):
        path = home[relation[end]]
        if path.name in STANDALONE and relation["familyId"] not in {f["id"] for f in packs[path]["families"]}:
            return book.propositions[relation[end]]["familyIds"][0]
    return relation["familyId"]


def dump(path: Path, data: dict, **style) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, **style) + "\n", "utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("package")
    parser.add_argument("--dir", type=Path, required=True)
    parser.add_argument("--date", required=True)
    parser.add_argument("--dry", action="store_true")
    args = parser.parse_args()
    folder, book = args.dir, Book()
    queue = f"tum-kuran-{args.package}"
    seed = f"cross-surah-1{args.package}-tum-kuran"
    channels = {key(c.pair): list(c.channels) for c in load_candidates()}
    readings = first_decisions(folder)
    reader = {k: f.stem for step in ("in", "tin") for f in sorted((folder / step).glob("*.keys")) for k in json.loads(f.read_text("utf-8"))}
    checks = {r["pair"]: r for r in read_rows(folder / "cout", folder / "cin")}
    pairs = [p for _, ps in plan(args.package) for p in ps]
    if {key(p) for p in pairs} != set(readings):
        raise SystemExit("okunan çiftler paketteki çiftlerle aynı değil")

    decisions: List[dict] = []
    relations: List[dict] = []
    comparisons: List[dict] = []
    errors: List[str] = []
    reasons: Dict[str, str] = {}
    for pair in pairs:
        k = key(pair)
        row, check, found = settle(readings[k], checks.get(k), book)
        errors += [f"{k}: {e}" for e in found]
        entry = {"pair": list(pair), "queue": queue, "channels": channels[k], "reader": reader[k],
                 "decision": row["decision"], "reasonTr": row["reasonTr"].strip()}
        if entry["reasonTr"] in reasons:
            errors.append(f"{k}: {reasons[entry['reasonTr']]} ile aynı gerekçe")
        reasons[entry["reasonTr"]] = k
        texts = {f: row[f].strip() for f in TEXTS} if check and check["result"] == "uygun" else {}
        if texts:
            relation = ("xq-" if row["decision"] == "kabul" else "xqa-") + k.replace(":", "-")
            entry["relationIds"] = [relation]
            if row["decision"] == "kabul":
                relations.append({"id": relation, "from": row["from"], "to": row["to"], "type": row["type"], "familyId": row["familyId"],
                                  **texts, "evidenceStatus": "editorial_reasoned", "sourceUrls": [], "sourceSummaryTr": SUMMARY})
            else:
                comparisons.append({"id": relation, "fromVerseId": pair[0], "toVerseId": pair[1], "fromPatternAr": row["fromPatternAr"],
                                    "toPatternAr": row["toPatternAr"], "type": "condition_scope_comparison", "typeLabelTr": row["typeLabelTr"],
                                    **texts, "status": "analytical_comparison"})
        decisions.append({**entry, **({"check": check} if check else {}), "decidedAt": args.date})
    print(json.dumps({"pairs": len(pairs), **Counter(d["decision"] for d in decisions),
                      "checks": Counter(c["verdict"] for c in checks.values()), "types": Counter(r["type"] for r in relations)}, ensure_ascii=False))
    if errors:
        raise SystemExit("\n".join(errors))
    if args.dry:
        return

    seeds = ROOT / "data" / "meaning-seeds"
    packs = {path: json.loads(path.read_text("utf-8")) for path in sorted(seeds.glob("*.json")) if path.stem != seed}
    home = {p["id"]: path for path, pack in packs.items() for p in pack.get("propositions", [])}
    for r in relations:
        r["familyId"] = shared_family(r, book, home, packs)
    grow = [(r[end], r["familyId"]) for r in relations for end in ("from", "to") if r["familyId"] not in book.propositions[r[end]]["familyIds"]]
    for proposition, family in sorted(set(grow)):
        path = home[proposition]
        path.write_text(add_family(path.read_text("utf-8"), proposition, family), "utf-8")
    dump(seeds / f"{seed}.json", {
        "metadata": {"id": seed, "method": "arabic_proposition_reading", "status": "editorial_semantic_draft",
                     "scopeTr": "Sûreler arası çalışma: work/cross-surah kararlarında kabul edilen bağlar. Önermeler kendi sûre paketlerinde kalır."},
        "families": [], "propositions": [], "relations": relations, "negativePairs": []}, indent=1)
    dump(ROOT / "data" / "analytical-seeds" / f"{seed}.json", {
        "metadata": {"id": seed, "method": "arabic_proposition_reading", "expertReviewed": False, "automaticLogicalInference": False,
                     "presentationLanguage": "tr", "status": "editorial_analytical_draft", "source": "original_arabic",
                     "scopeTr": "Sûreler arası çalışma: work/cross-surah kararlarında analitik sayılan karşılaştırmalar."},
        "verseNotes": [], "relations": comparisons, "guardrails": []}, indent=1)
    dump(WORK / "queues" / f"{queue}.json", {
        "id": queue, "titleTr": f"Bütün Kur’an taraması, paket {int(args.package)}",
        "originTr": "candidates/paket-plani.tsv içindeki dengeli paket. İlk kararda aday sırası, skoru ve kanalı gösterilmedi.",
        "secondCheck": "accepted", "pairs": [{"pair": d["pair"], "channels": d["channels"]} for d in decisions]}, separators=(",", ":"))
    lines = (json.dumps(d, ensure_ascii=False, separators=(",", ":")) for d in decisions)
    (WORK / "decisions" / f"{queue}.jsonl").write_text("\n".join(lines) + "\n", "utf-8")
    if any((folder / "bin").glob("*.keys")):
        names = json.loads((folder / "blind-map.json").read_text("utf-8"))
        blind = {names[r["k"]]: r for r in read_rows(folder / "bout", folder / "bin", "k")}
        first = {r["pair"]: r["decision"] for r in read_rows(folder / "out", folder / "in")}
        (WORK / "blind").mkdir(exist_ok=True)
        (WORK / "blind" / f"{queue}.jsonl").write_text("".join(
            json.dumps({"pair": d["pair"], "first": first[key(d["pair"])], "blind": blind[key(d["pair"])]["decision"],
                        "noteTr": blind[key(d["pair"])]["noteTr"]}, ensure_ascii=False, separators=(",", ":")) + "\n" for d in decisions), "utf-8")
    print(len(relations), "bağ,", len(comparisons), "analitik karşılaştırma,", len(set(grow)), "aile eklemesi")


if __name__ == "__main__":
    main()
