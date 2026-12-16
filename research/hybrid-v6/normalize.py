"""Corpus loading, SHA-256 verification, Arabic search normalization, QAC content-root parser,
and same-surah passage context windows.

Original Arabic text in data/corpus.json is NEVER mutated.
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Set, Tuple

_AR_DIACRITICS_RE = re.compile(
    r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8\u06EA-\u06ED]"
)
_NON_AR_SPACE_RE = re.compile(r"[^\u0621-\u063A\u0641-\u064A\s]+")
_MULTI_SPACE_RE = re.compile(r"\s+")
_TR_TOKEN_RE = re.compile(r"[a-zçğıöşüâîû]+", re.IGNORECASE)
_TR_LOWER_MAP = str.maketrans("IİÇĞÖŞÜÂÎÛ", "ıiçğöşüâîû")

# High-frequency structural/function QAC roots that cause surface noise (e.g. gyr in 1:7 -> 74:10)
STOP_ROOTS: Set[str] = {
    "gyr",  # غير (non-/other than)
    "kwn",  # كان (to be)
    "qwl",  # قال (to say)
    "$yA",  # شيء (thing)
    "bEd",  # بعد (after)
    "qbl",  # قبل (before)
    "kll",  # كل (all/every)
    "mvl",  # مثل (like/similar)
    "Eml",  # عمل (very generic verb when alone — kept in lemmas, filtered only if needed; actually keep Eml? Let's keep Eml!)
    "jEl",  # جعل (generic make/render)
    "Aty",  # أتى (come/bring — very generic)
    "rAy",  # رأى (see — generic)
    "dxL",  # dummy safety
    "End",  # عند (with/at)
    "fym",  # فيما
    "byn",  # بين (between — preposition usage)
    "dwn",  # دون (besides/without)
    "Hty",  # حتى
    "Ayn",  # أين
    "kyf",  # كيف
    "mty",  # متى
    "lwm",  # dummy
}
# Keep Eml (deeds/action) as content root; remove dummy entries
STOP_ROOTS.discard("Eml")
STOP_ROOTS.discard("dxL")
STOP_ROOTS.discard("lwm")

# Content-bearing QAC POS tags (exclude pure particles, pronouns, prepositions, conjunctions)
CONTENT_POS: Set[str] = {"N", "PN", "ADJ", "V", "VN"}


@dataclass(frozen=True)
class VerseRecord:
    index: int
    verse_id: str
    surah: int
    ayah: int
    arabic_original: str
    arabic_search_raw: str       # External surah-opening Bismillah stripped (1:1 & 27:30 preserved)
    arabic_norm: str             # Diacritics stripped, alef/ya normalized for search only
    translation_tr: str
    context_ar: str              # Same-surah [v-1] + [TARGET: v] + [v+1] for dense & reranker
    context_tr: str              # Same-surah Turkish context window
    roots: Tuple[str, ...]       # All QAC roots
    content_roots: Tuple[str, ...]  # Filtered content-bearing QAC roots (no stop-roots / function POS)
    lemmas: Tuple[str, ...]
    content_lemmas: Tuple[str, ...]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def normalize_arabic_for_search(text: str) -> str:
    """Produce a search-only normalized Arabic string. Never written back to corpus."""
    s = _AR_DIACRITICS_RE.sub("", text)
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه")
    s = _NON_AR_SPACE_RE.sub(" ", s)
    return _MULTI_SPACE_RE.sub(" ", s).strip()


def tokenize_turkish(text: str) -> List[str]:
    lowered = text.translate(_TR_LOWER_MAP).lower()
    return [tok for tok in _TR_TOKEN_RE.findall(lowered) if len(tok) >= 2]


def strip_external_bismillah(verse_obj: dict) -> str:
    """Remove only external surah-opening Bismillah prefix for search representation.

    Preserves 1:1 and 27:30 verbatim as required by V6-H Section 2.A.
    """
    vid = verse_obj["id"]
    arabic = verse_obj["arabic"]
    if vid in ("1:1", "27:30"):
        return arabic
    if verse_obj.get("arabicBismillahIncluded") and verse_obj.get("arabicBismillahPrefix"):
        prefix = verse_obj["arabicBismillahPrefix"]
        if arabic.startswith(prefix):
            return arabic[len(prefix):].strip()
    return arabic


def load_qac_morphology(
    morph_path: Path,
) -> Tuple[
    Dict[str, List[str]],
    Dict[str, List[str]],
    Dict[str, List[str]],
    Dict[str, List[str]],
]:
    """Parse Quranic Arabic Corpus morphology into all & content-only roots and lemmas."""
    roots_all: Dict[str, List[str]] = {}
    roots_content: Dict[str, List[str]] = {}
    lemmas_all: Dict[str, List[str]] = {}
    lemmas_content: Dict[str, List[str]] = {}

    loc_re = re.compile(r"^\((\d+):(\d+):\d+:\d+\)$")
    root_re = re.compile(r"ROOT:([^|\s]+)")
    lem_re = re.compile(r"LEM:([^|\s]+)")

    with morph_path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line or line[0] != "(":
                continue
            parts = line.rstrip("\r\n").split("\t")
            if len(parts) < 4:
                continue
            m = loc_re.match(parts[0])
            if not m:
                continue
            vid = f"{int(m.group(1))}:{int(m.group(2))}"
            pos = parts[2].strip()
            feats = parts[3]
            is_content_pos = pos in CONTENT_POS

            rm = root_re.search(feats)
            if rm:
                r = rm.group(1)
                roots_all.setdefault(vid, []).append(r)
                if is_content_pos and r not in STOP_ROOTS:
                    roots_content.setdefault(vid, []).append(r)

            lm = lem_re.search(feats)
            if lm:
                l = lm.group(1)
                lemmas_all.setdefault(vid, []).append(l)
                if is_content_pos and (not rm or rm.group(1) not in STOP_ROOTS):
                    lemmas_content.setdefault(vid, []).append(l)

    return roots_all, roots_content, lemmas_all, lemmas_content


def _clip(text: str, max_chars: int = 160) -> str:
    t = text.strip()
    return t if len(t) <= max_chars else t[:max_chars].rstrip() + "…"


def load_corpus(repo_root: Path) -> Tuple[List[VerseRecord], str]:
    """Load all 6,236 verses with verified hash, QAC content-roots, and same-surah context windows."""
    corpus_path = repo_root / "data" / "corpus.json"
    morph_path = repo_root / "data" / "semantic-sources" / "quranic-corpus-morphology-0.4.txt"
    corpus_hash = sha256_file(corpus_path)

    with corpus_path.open("r", encoding="utf-8") as f:
        raw = json.load(f)

    roots_all, roots_content, lemmas_all, lemmas_content = load_qac_morphology(morph_path)

    raw_verses = raw["verses"]
    search_ar_list = [strip_external_bismillah(v) for v in raw_verses]
    tr_list = [v.get("translation", "") for v in raw_verses]
    surah_list = [int(v["surah"]) for v in raw_verses]

    verses: List[VerseRecord] = []
    n = len(raw_verses)
    for idx, v in enumerate(raw_verses):
        vid = v["id"]
        s_num = surah_list[idx]
        ar_s = search_ar_list[idx]
        tr_s = tr_list[idx]

        # Build same-surah passage window for short/context-dependent verses (never crosses surah boundary)
        prev_ar = _clip(search_ar_list[idx - 1], 120) if idx > 0 and surah_list[idx - 1] == s_num else ""
        next_ar = _clip(search_ar_list[idx + 1], 120) if idx + 1 < n and surah_list[idx + 1] == s_num else ""
        ctx_ar_parts = [f"الآية: {ar_s}"]
        if prev_ar or next_ar:
            ctx_ar_parts.append(f"السياق: {prev_ar} | {next_ar}".strip())
        ctx_ar = " ".join(ctx_ar_parts)

        prev_tr = _clip(tr_list[idx - 1], 120) if idx > 0 and surah_list[idx - 1] == s_num else ""
        next_tr = _clip(tr_list[idx + 1], 120) if idx + 1 < n and surah_list[idx + 1] == s_num else ""
        ctx_tr_parts = [f"Ayet: {tr_s}"]
        if prev_tr or next_tr:
            ctx_tr_parts.append(f"Bağlam: {prev_tr} | {next_tr}".strip())
        ctx_tr = " ".join(ctx_tr_parts)

        verses.append(
            VerseRecord(
                index=idx,
                verse_id=vid,
                surah=s_num,
                ayah=int(v["ayah"]),
                arabic_original=v["arabic"],
                arabic_search_raw=ar_s,
                arabic_norm=normalize_arabic_for_search(ar_s),
                translation_tr=tr_s,
                context_ar=ctx_ar,
                context_tr=ctx_tr,
                roots=tuple(roots_all.get(vid, ())),
                content_roots=tuple(roots_content.get(vid, ())),
                lemmas=tuple(lemmas_all.get(vid, ())),
                content_lemmas=tuple(lemmas_content.get(vid, ())),
            )
        )

    assert len(verses) == 6236, f"Expected 6236 verses, got {len(verses)}"
    return verses, corpus_hash
