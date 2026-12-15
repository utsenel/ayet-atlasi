"""Reproducible full-corpus lexical prepass. Never writes active edges or review counts."""
import argparse
import hashlib
import json
import platform
import re
import unicodedata
from pathlib import Path

import numpy as np
import scipy
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer

CORPUS = Path("data/corpus.json")
CORPUS_SHA = "a8e06e961a8d5034f31e921eb664a46dd6b9dd96f46cce35af43af4e1674d7e3"
WORK = Path("work/hybrid-v6/lexical")
LIMIT = 30


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def norm(s):
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if unicodedata.category(c)[0] != "M" and c != "ـ")
    return re.sub(r"\s+", " ", s.translate(str.maketrans("ٱأإآى", "ااااي"))).strip()


def load_corpus(raw):
    if digest(raw) != CORPUS_SHA:
        raise ValueError("Unexpected corpus revision. Audit the new source before indexing.")
    verses = json.loads(raw)["verses"]
    ids = [v["id"] for v in verses]
    if (len(ids) != 6236 or len(set(ids)) != 6236
            or ids != [f"{v['surah']}:{v['ayah']}" for v in verses]
            or {v['surah'] for v in verses} != set(range(1, 115))):
        raise ValueError("Corpus inventory mismatch")
    ar, tr = [], []
    basmala = norm(verses[0]["arabic"])
    for v in verses:
        text = norm(v["arabic"])
        if v["ayah"] == 1 and v["surah"] not in (1, 9):
            if not text.startswith(basmala + " "):
                raise ValueError("Unexpected surah opening " + v["id"])
            text = text[len(basmala):].strip()
        ar.append(text)
        tr.append(v["translation"].replace("İ", "i").replace("I", "ı").lower())
    if not all(ar) or not all(tr) or ar[0] != basmala or basmala not in ar[ids.index("27:30")]:
        raise ValueError("Missing text or damaged basmala")
    return ids, ar, tr


def matrices(ar, tr):
    def vectorize(texts, low):
        return TfidfVectorizer(analyzer="char_wb", ngram_range=(low, 5), min_df=2,
                               sublinear_tf=True).fit_transform(texts)
    return vectorize(ar, 2), vectorize(tr, 3)


def ranked(scores, q):
    """All n−1 targets, stable tie break by corpus index, no self."""
    if not np.isfinite(scores).all():
        raise ValueError("Non-finite similarity")
    order = np.argsort(-scores, kind="stable")
    return order[order != q]


def rows(views, queries, block=96):
    n = views[0].shape[0]
    if block < 1 or len(views) != 2 or any(m.shape[0] != n for m in views):
        raise ValueError("Invalid matrix dimensions or block size")
    transpose = [m.T.tocsr() for m in views]
    for start in range(0, len(queries), block):
        batch = queries[start:start + block]
        grids = [(m[batch] @ t).toarray() for m, t in zip(views, transpose)]
        for i, q in enumerate(batch):
            if not 0 <= q < n:
                raise ValueError("Unknown query")
            a, t = (g[i] for g in grids)
            ar, tr = ranked(a, q), ranked(t, q)
            ranks = np.zeros((2, n), dtype=np.int32)
            for r, order in zip(ranks, (ar, tr)):
                r[order] = np.arange(1, n)
            # Do not promote zero-overlap ties from either channel in this preview.
            score = (a > 0) / (60.0 + ranks[0]) + (t > 0) / (60.0 + ranks[1])
            top = ranked(score, q)
            yield q, ar, tr, top[score[top] > 0][:3], a, t, ranks


def write_atomic(path, raw):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_bytes(raw)
    temp.replace(path)


def build(ids, views, block):
    n = len(ids)
    ranking_hash = [hashlib.sha256(), hashlib.sha256()]
    union_hash = hashlib.sha256()
    seen = set()
    compact = []
    total = ties = 0
    for q, a, t, top, sa, st, _ in rows(views, list(range(n)), block):
        if (q in seen or q != len(seen) or any(len(order) != n - 1 or q in order
                                              for order in (a, t))):
            raise ValueError("Incomplete or repeated comparison row")
        seen.add(q)
        for h, order in zip(ranking_hash, (a, t)):
            h.update(order.astype("<u2").tobytes())
        union = np.union1d(a[:LIMIT], t[:LIMIT])
        union_hash.update(np.array([q, len(union)], dtype="<u2").tobytes())
        union_hash.update(union.astype("<u2").tobytes())
        total += len(union)
        ties += int(sa[a[LIMIT-1]] <= 0 or st[t[LIMIT-1]] <= 0)
        compact.append(" ".join([ids[q]] + [ids[j] for j in top]))
    if seen != set(range(n)):
        raise ValueError("Missing verses")
    table = ("\n".join(compact) + "\n").encode()
    report = {
        "schema": 1, "kind": "lexical_prepass_only", "corpusSha256": CORPUS_SHA,
        "environment": {"python": platform.python_version(), "numpy": np.__version__,
                        "scipy": scipy.__version__, "sklearn": sklearn.__version__,
                        "unicode": unicodedata.unidata_version},
        "queries": len(seen), "targetsPerQuery": n - 1, "directions": n * (n - 1),
        "unorderedPairs": n * (n - 1) // 2, "perChannelK": LIMIT,
        "channels": ["ar_char_wb_2_5", "tr_char_wb_3_5"],
        "rankingHashes": [h.hexdigest() for h in ranking_hash],
        "topKUnionDirections": total, "topKUnionSha256": union_hash.hexdigest(),
        "queriesWithZeroAtKInEitherChannel": ties,
        "previewRows": len(compact), "previewSha256": digest(table),
        "hybridCompletionsClaimed": 0, "editorialDecisionsClaimed": 0,
        "activeEdgesWritten": 0,
    }
    return report, table


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--block", type=int, default=96)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--query", nargs="+", help="Show the raw top-30 union, not editorial decisions")
    args = p.parse_args()
    if not 1 <= args.block <= 512:
        p.error("block must be in 1..512")
    ids, ar, tr = load_corpus(CORPUS.read_bytes())
    if args.query and set(args.query) - set(ids):
        p.error("unknown verse ID")
    views = matrices(ar, tr)
    if args.query:
        for q, a, t, top, sa, st, ranks in rows(views, [ids.index(i) for i in args.query], args.block):
            print(json.dumps({"query": ids[q], "kind": "lexical_only", "compared": len(a),
                              "preview": [ids[i] for i in top],
                              "union": [{"target": ids[i], "ranks": ranks[:, i].tolist(),
                                         "similarities": [float(sa[i]), float(st[i])]}
                                        for i in np.union1d(a[:LIMIT], t[:LIMIT])]}))
        return
    report, table = build(ids, views, args.block)
    manifest, preview = WORK / "manifest.json", WORK / "preview.txt"
    if args.check:
        expected = json.loads(manifest.read_bytes())
        if expected["environment"] != report["environment"]:
            print("Runtime differs; comparing the actual rankings and preview.")
        if (preview.read_bytes() != table or any(report[k] != expected.get(k)
                                                for k in report if k != "environment")):
            raise SystemExit("Lexical prepass mismatch")
    else:
        write_atomic(preview, table)
        write_atomic(manifest, (json.dumps(report, indent=2) + "\n").encode())
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
