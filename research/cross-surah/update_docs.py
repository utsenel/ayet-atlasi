"""Rewrites the figures that depend on the compiled graph and the decision log. Run after build:meaning and prepare-data."""

from __future__ import annotations

import json
import re
from collections import Counter

from common import ROOT, WORK, active_candidates, read_json

NAMES = {
    "complemented_by": "Tamamlayıcı", "reformulated_by": "Yeniden ifade", "contrasted_with": "Karşıtlık", "specified_by": "Belirginleştirme",
    "narrative_resolved_by": "Anlatı çözümü", "explained_by": "Açıklama", "supported_by": "Destekleme", "illustrated_by": "Örnekleme",
    "cause_to_consequence": "Sebep → sonuç", "conditioned_by": "Şartlandırma", "principle_applied_by": "İlkenin uygulanması", "means_to_goal": "Araç → amaç",
}


def number(value: int) -> str:
    return f"{value:,}".replace(",", ".")


def once(pattern: str, replacement, text: str, flags: int = 0) -> str:
    text, count = re.subn(pattern, replacement, text, flags=flags)
    if count != 1:
        raise SystemExit(f"{pattern}: {count} eşleşme")
    return text


def main() -> None:
    total = len(active_candidates())
    rows, whole = "", Counter()
    for path in sorted((WORK / "decisions").glob("tum-kuran-*.jsonl")):
        c = Counter(json.loads(line)["decision"] for line in path.read_text("utf-8").splitlines())
        c["çift"] = c.total()
        whole += c
        rows += f"| {path.stem} | " + " | ".join(number(c[k]) for k in ("çift", "kabul", "analitik", "ret", "beklemede")) + " |\n"
    rows += f"| Bitti | {number(whole['çift'])} / {number(total)} | " + " | ".join(number(whole[k]) for k in ("kabul", "analitik", "ret", "beklemede")) + " |\n"
    path = WORK / "README.md"
    path.write_text(once(r"(\| Paket \| Çift \|.*\n\|[-:|]+\|\n)(?:\|.*\n)+", lambda m: m[1] + rows, path.read_text("utf-8")), "utf-8")

    counts = read_json(ROOT / "data" / "surah-progress.json")["metadata"]["counts"]
    network = len(read_json(ROOT / "data" / "surah-network.json")["pairs"])
    path = ROOT / "README.md"
    text = path.read_text("utf-8")
    for label, value in (("Sınırlı anlam önermesi", counts["meaningPropositions"]), ("Gerekçeli anlam ilişkisi", counts["meaningRelations"]),
                         ("Editoryal analitik ilişki", counts["analyticalRelations"]), ("Bağlantılı sûre çifti", network)):
        text = once(rf"^\| {label} \| .*\|$", f"| {label} | {number(value)} |", text, re.M)
    path.write_text(text, "utf-8")

    types = Counter(r["type"] for r in read_json(ROOT / "data" / "meaning-graph.json")["relations"])
    bars = "\n".join(
        f'<li><span class="rel-name">{NAMES[t]}</span><span class="rel-bar" aria-hidden="true"><i data-w="{n}"></i></span><span class="rel-count">{number(n)}</span></li>'
        for t, n in types.most_common()
    )
    path = ROOT / "app" / "yontem.html"
    text = re.sub(r'(data-method-total="(\w+)">)[\d.]+<', lambda m: f"{m[1]}{number(counts[m[2]])}<", path.read_text("utf-8"))
    text = once(r'(<ul class="rel-bars" role="list">\n).*?(\n   </ul>)', lambda m: m[1] + bars + m[2], text, re.S)
    text = once(r"(<dt>Sûreler arası karar</dt><dd>)[^<]*", lambda m: f"{m[1]}{number(whole['çift'])} / {number(total)}", text)
    path.write_text(text, "utf-8")
    print(rows)


if __name__ == "__main__":
    main()
