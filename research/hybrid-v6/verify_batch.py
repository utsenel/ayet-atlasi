"""Check a bounded discovery ZIP against a trusted Actions digest and the local corpus.
No network, no extraction, no promotion. Emits a small queue and optional rank archive.
"""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
from zipfile import ZipFile

CHANNELS = ("ar_lex", "tr_lex", "ar_dense", "tr_dense")
QUEUES = ("required", "priority", "deferred")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def verify(path, expected, queries, corpus, models):
    check(path.stat().st_size <= 64 * 1024**2, "ZIP exceeds bounded discovery size")
    raw = path.read_bytes()
    check(sha(raw) == expected.removeprefix("sha256:"), "ZIP digest mismatch")
    verses = {v["id"]: v for v in json.loads(corpus)["verses"]}
    n = len(verses)
    check(n == 6236 and 1 <= len(queries) <= 30 and len(set(queries)) == len(queries)
          and set(queries) <= verses.keys(), "Invalid scope")
    docs = {}
    with ZipFile(io.BytesIO(raw)) as archive:
        entries = [x for x in archive.infolist() if not x.is_dir()]
        check(len(entries) == len(queries) and sum(x.file_size for x in entries) <= 128 * 1024**2,
              "Wrong file count or uncompressed size")
        for item in entries:
            d = json.loads(archive.read(item))
            q = d["query"]
            check(q in queries and q not in docs, "Unexpected or repeated query")
            docs[q] = d
    config = docs[queries[0]]["config"]
    fp = sha(json.dumps(config, sort_keys=True).encode())
    check(config["corpus"] == sha(corpus) and config["embedding"] == "BAAI/bge-m3"
          and config["reranker"] == "BAAI/bge-reranker-v2-m3"
          and config["embedding_revision"] == models["embeddingRevision"]
          and config["reranker_revision"] == models["rerankerRevision"], "Corpus or model mismatch")
    table = io.StringIO()
    out = csv.writer(table, delimiter="\t", lineterminator="\n")
    out.writerow(["query", "target", "queue", "position", *CHANNELS, "rrf", "cross", "flags"])
    counts = dict.fromkeys(QUEUES, 0)
    compact = []
    for q in queries:
        doc = docs[q]
        check(doc["config"] == config and doc["fingerprint"] == fp
              and doc["targets_compared"] == n - 1, "Incomplete or mixed snapshot")
        check(doc["query_ar"] == verses[q]["arabic"] and doc["query_tr"] == verses[q]["translation"],
              "Query text mismatch")
        seen, queues = set(), {k: [] for k in QUEUES}
        last = (float("inf"), float("inf"))
        ranksets = [set() for _ in CHANNELS]
        for pos, row in enumerate(doc["candidates"], 1):
            t, kind = row["target"], row["queue"]
            check(t in verses and t != q and t not in seen and kind in queues
                  and row["status"] == "candidate_only", "Invalid candidate")
            check(row["target_ar"] == verses[t]["arabic"] and row["target_tr"] == verses[t]["translation"],
                  "Target text mismatch")
            seen.add(t)
            queues[kind].append(t)
            counts[kind] += 1
            ranks = [row["ranks"][k] for k in CHANNELS]
            for rankset, rank in zip(ranksets, ranks):
                check(type(rank) is int and 1 <= rank < n and rank not in rankset, "Invalid rank")
                rankset.add(rank)
            rrf, cross = row["rrf"], row["cross_encoder_score"]
            check(math.isfinite(cross) and math.isclose(rrf, sum(1/(60+r) for r in ranks), rel_tol=1e-12)
                  and (cross,rrf) <= last, "Score or order mismatch")
            last = (cross,rrf)
            flags = "".join(c for c,k in (("G","known_graph"),("S","known_source_attributed"),
                            ("T","explicit_source_candidate"),("R","role_candidate"),
                            ("P","pure_retrieval")) if row.get(k))
            check((kind == "required") == ("G" in flags or "T" in flags), "Required queue mismatch")
            out.writerow([q,t,kind,pos,*ranks,rrf,cross,flags])
        check(all(set(range(1,31)) <= r for r in ranksets), "Missing top-30 candidate")
        check(len(queues["required"]) == doc.get("required_count",doc["known_positive_count"]),
              "Required count mismatch")
        compact.append({"query":q, **{k:" ".join(v) for k,v in queues.items()}})
    summary = dict(status="verified_candidates_only",artifactSha256=sha(raw),fingerprint=fp,config=config,
                   verses_scanned=len(queries),comparisons=len(queries)*(n-1),candidates=sum(counts.values()),
                   queueCounts=counts,queries=compact,rankSha256=sha(table.getvalue().encode()))
    return summary, table.getvalue()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    p.add_argument("--sha256",required=True)
    p.add_argument("--surah",type=int,required=True)
    p.add_argument("--start",type=int,required=True)
    p.add_argument("--end",type=int,required=True)
    p.add_argument("--out",type=Path,required=True,help="Output stem, e.g. /tmp/batch")
    args = p.parse_args()
    check(1 <= args.start <= args.end <= 286 and args.end-args.start < 30,"Invalid bounds")
    qs = [f"{args.surah}:{i}" for i in range(args.start,args.end+1)]
    state = json.loads(Path("work/hybrid-v6/checkpoint.json").read_bytes())
    manifest, table = verify(args.archive,args.sha256,qs,Path("data/corpus.json").read_bytes(),state["discovery"])
    existing = {q["query"]:q for block in (state["candidateQueue"],state["prefetch"],
                *state.get("additionalBatches",[])) for q in block["queries"]}
    overlap = [q for q in manifest["queries"] if q["query"] in existing]
    check(not overlap or (len(overlap)==len(qs) and all(existing[q["query"]]==q for q in overlap)),
          "Partial overlap or changed candidate list. Reconcile manually.")
    manifest["existingBatch"] = bool(overlap)
    args.out.parent.mkdir(exist_ok=True,parents=True)
    for ext, value in ((".tsv",table),(".json",json.dumps(manifest,indent=2)+"\n")):
        path = Path(str(args.out)+ext)
        if path.exists():
            check(path.read_bytes()==value.encode(), "Refusing to overwrite a different output")
        else:
            with path.open("xb") as f:
                f.write(value.encode())
    print(json.dumps({k:v for k,v in manifest.items() if k not in ("queries","config")}))


if __name__=="__main__":
    main()
