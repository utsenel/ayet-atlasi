"""BGE-M3 meaning vectors for all 6,236 verses, on a CPU. Every text is embedded alone: no neighbouring verse, no
surah name and no number ever reaches the model.

arabic        the verse without vowel signs; the model splits vowelled Uthmani text into four times as many pieces and
              places related verses further apart (see docs/CROSS_SURAH_PROCEDURE.md)
translation   the Turkish translation
propositions  each of the verse's meaning statements, one vector per statement, so a long verse is not one average

Runs the model's own ONNX export with onnxruntime, so no torch and no pickled weights are needed. The vectors are the
normalised first-token output, which is BGE-M3's dense retrieval vector. Model files and vectors stay out of git;
work/cross-surah/calibration/bge-m3.json records the exact revision and checksums.

    python3 -m pip install onnxruntime "tokenizers<1"
    python3 research/cross-surah/embed.py fetch --dir /tmp/bge-m3
    python3 research/cross-surah/embed.py check --dir /tmp/bge-m3
    python3 research/cross-surah/embed.py run   --dir /tmp/bge-m3      # resumes where it stopped
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import time
import unicodedata
import urllib.request
from pathlib import Path
from typing import Dict, List

import numpy as np

from common import WORK, load_graph, load_verses

MODEL = "BAAI/bge-m3"
REVISION = "5617a9f61b028005a4858fdac845db406aefb181"
FILES = ("model.onnx", "model.onnx_data", "Constant_7_attr__value", "tokenizer.json", "config.json")
MAX_TOKENS = 512
BATCH = 16
SHORT = {"رحمان": "رحمن", "ذالك": "ذلك", "لاكن": "لكن", "هاذ": "هذ", "هاؤلا": "هؤلا", "أولائك": "أولئك", "إلاه": "إله", "الربواا": "الربا"}
OPENING = "بسم الله الرحمن الرحيم "
RECORD = WORK / "calibration" / "bge-m3.json"


def plain_arabic(text: str) -> str:
    """Everyday spelling: no vowel or recitation signs; the small alif is written out except in words that never show it."""
    text = text.replace("\u0653", "")  # the lengthening sign, not the letter آ
    text = re.sub("ى\u0670", "ى", text)
    text = re.sub("و\u0670(?=[ةت])", "ا", text).replace("\u0670", "ا")  # صلوٰة is usually written صلاة
    text = re.sub("\u0640[\u064c-\u0652]*\u0654[\u064c-\u0652]*ا", "آ", text)
    text = re.sub("\u0640[\u064b-\u0652]*\u0654", "ئ", text)
    kept = (c for c in unicodedata.normalize("NFC", text) if not unicodedata.combining(c) and not "\u06d6" <= c <= "\u06ed" and c != "\u0640")
    plain = re.sub(r"\s+", " ", "".join(kept).replace("ٱ", "ا")).strip()
    plain = re.sub(r"\bياأي", "يا أي", plain.replace("ءا", "آ"))
    return re.sub("|".join(SHORT), lambda m: SHORT[m[0]], plain)


def own_words(verse: dict) -> str:
    """The corpus writes the opening basmala into the first verse of 112 surahs; left in, it would make them all alike."""
    text = plain_arabic(verse["arabic"])
    return text.removeprefix(OPENING) if verse["ayah"] == 1 else text


def texts() -> Dict[str, List[str]]:
    verses = list(load_verses().values())
    return {
        "arabic": [own_words(v) for v in verses],
        "translation": [v["translation"] for v in verses],
        "propositions": [p["statementTr"] for p in load_graph()["propositions"]],
    }


def digest(path: Path) -> str:
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fetch(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        if not (folder / name).exists():
            urllib.request.urlretrieve(f"https://huggingface.co/{MODEL}/resolve/{REVISION}/onnx/{name}", folder / name)
        print(name, (folder / name).stat().st_size)


class Encoder:
    def __init__(self, folder: Path) -> None:
        import onnxruntime
        from tokenizers import Tokenizer

        self.tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
        self.tokenizer.enable_truncation(MAX_TOKENS)
        self.tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
        self.session = onnxruntime.InferenceSession(str(folder / "model.onnx"), providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.session.get_inputs()}
        self.dense = self.session.get_outputs()[0].name

    def __call__(self, texts: List[str]) -> np.ndarray:
        batch = self.tokenizer.encode_batch(texts)
        feed = {
            "input_ids": np.array([e.ids for e in batch], np.int64),
            "attention_mask": np.array([e.attention_mask for e in batch], np.int64),
        }
        out = self.session.run([self.dense], {k: v for k, v in feed.items() if k in self.inputs})[0]
        first = out[:, 0] if out.ndim == 3 else out
        return (first / np.linalg.norm(first, axis=1, keepdims=True)).astype(np.float32)


def check(folder: Path) -> None:
    """Known pairs must come out closer than unrelated ones, and padding must not change a vector."""
    encode, verses = Encoder(folder), load_verses()
    for name, read in (("arabic", lambda v: plain_arabic(v["arabic"])), ("translation", lambda v: v["translation"])):
        one, same, other, longest = (read(verses[v]) for v in ("94:5", "94:6", "111:4", "2:282"))
        a, b, c = encode([one, same, other])
        padded = encode([one, longest])[0]
        print(name, "near", round(float(a @ b), 3), "far", round(float(a @ c), 3), "padding", round(float(a @ padded), 5))
        if a @ b <= a @ c or a @ padded < 0.999:
            raise SystemExit("model çıktısı beklenen gibi değil")


def run(folder: Path) -> None:
    encode, source = Encoder(folder), texts()
    for name, rows in source.items():
        target = folder / f"{name}.npy"
        if target.exists():
            continue
        by_length = sorted(range(len(rows)), key=lambda i: len(rows[i]))
        partial = folder / f"{name}.partial.npz"
        done, vectors = 0, np.zeros((len(rows), 1024), np.float32)
        if partial.exists():
            with np.load(partial) as saved:
                done, vectors = int(saved["done"]), saved["vectors"]
        for start in range(done, len(rows), BATCH):
            part = by_length[start : start + BATCH]
            vectors[part] = encode([rows[i] for i in part])
            if start // BATCH % 40 == 39:
                np.savez(partial, done=start + BATCH, vectors=vectors)
                print(name, start + BATCH, flush=True)
        if not np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-3):
            raise SystemExit(f"{name}: eksik vektör")
        np.save(target, vectors)
    RECORD.write_text(json.dumps({
        "model": MODEL, "revision": REVISION, "export": "onnx", "vector": "normalised first token (dense)", "maxTokens": MAX_TOKENS,
        "texts": {name: {"count": len(rows), "sha256": hashlib.sha256("\n".join(rows).encode()).hexdigest()} for name, rows in source.items()},
        "filesSha256": {n: digest(folder / n) for n in FILES},
    }, indent=1) + "\n", "utf-8")
    print("bitti", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("step", choices=("fetch", "check", "run"))
    parser.add_argument("--dir", type=Path, required=True)
    args = parser.parse_args()
    {"fetch": fetch, "check": check, "run": run}[args.step](args.dir)
