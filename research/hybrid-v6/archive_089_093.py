"""One-time, fail-closed replay of the completed Bakara page 14 run.
Only candidate ledger/rank files; never writes graph seeds or compiled data.
"""
import hashlib
import json
import os
import sys
from pathlib import Path
from zipfile import ZipFile
from collections import defaultdict
from verify_batch import verify, check, sha
from source_refs import load_source_references

ROOT=Path("work/hybrid-v6")
CP=ROOT/"checkpoint.json"
OLD_RUN=49565094758
OLD_HEAD="c0d1c3d9620420df4270f9c456d425f3bbffa47d"
DIGEST="b192a52a159016ce1b429597fd52582b708517fbaf2af7af12fda2653ec70dba"
NEXT_SOURCE="https://kuran.diyanet.gov.tr/mushaf/kuran-meal-1/bakara-suresi-2/ayet-100/kuran-yolu-meali-5"

def main(archive):
    state=json.loads(CP.read_bytes())
    prior=state["nextDiscovery"]
    check(prior["run"]==OLD_RUN and prior["workflowCommit"]==OLD_HEAD,"Unexpected pending run; never repeat")
    qs=[f"2:{i}" for i in range(89,94)]
    corpus=Path("data/corpus.json").read_bytes()
    manifest,table=verify(archive,DIGEST,qs,corpus,state["discovery"])
    check(manifest["config"]["normalization"]=="v6h-ar-tr-v1","Wrong normalization")
    cfg=manifest["config"]
    files={"graph":"data/meaning-graph.json","script":"research/hybrid-v6/run.py","source_registry":"research/hybrid-v6/source-references.json","source_helper":"research/hybrid-v6/source_refs.py"}
    for key,p in files.items():
        check(sha(Path(p).read_bytes())==cfg[key],f"Snapshot mismatch: {key}")
    ids={v["id"] for v in json.loads(corpus)["verses"]}
    graph=json.loads(Path(files["graph"]).read_bytes())
    adj=defaultdict(set)
    for rel in graph["relations"]:
        a,b=rel["fromVerseId"],rel["toVerseId"]
        if a!=b:
            adj[a].add(b); adj[b].add(a)
    links,evidence=load_source_references(Path(files["source_registry"]).read_bytes(),ids)
    source_evidence=[]
    with ZipFile(archive) as z:
        for item in z.infolist():
            if item.is_dir(): continue
            d=json.loads(z.read(item)); q=d["query"]
            required=adj[q]|links[q]
            check({x["target"] for x in d["candidates"] if x["queue"]=="required"}==required,"Required targets mismatch")
            for x in d["candidates"]:
                t=x["target"]
                check(bool(x["known_graph"])==(t in adj[q]),"Canonical flag mismatch")
                check(bool(x["explicit_source_candidate"])==(t in links[q]),"Source flag mismatch")
                check(x["source_references"]==evidence[q,t],"Source evidence mismatch")
                if x["source_references"]:
                    source_evidence.append({"query":q,"target":t,"references":x["source_references"]})
    blocks=[state["candidateQueue"],state["prefetch"],*state.get("additionalBatches",[])]
    existing={q["query"] for b in blocks for q in b["queries"]}
    check(not existing.intersection(qs),"Overlapping query scope")
    check(not existing.intersection(f"2:{i}" for i in range(94,102)),"Next range already present")
    check(manifest["candidates"]==629,"Counts differ from Actions evidence")
    verse_text={v["id"]:v["arabic"] for v in json.loads(corpus)["verses"]}
    # No resolved historical pair includes these query verses; otherwise stop for manual reverse reconciliation.
    resolved=set()
    for entry in state["decisionBatches"]:
        doc=json.loads(Path(entry["path"]).read_bytes())
        for p in doc["pairs"]:
            if not p["decision"].startswith("hold_"):
                resolved.add(tuple(sorted(p["pair"])))
    # Reverse discoveries are retained pending direction reconciliation, never counted as fresh editorial decisions.
    reverse_pending=[{"query":q["query"],"target":t} for q in manifest["queries"] for kind in ("required","priority","deferred") for t in q[kind].split() if tuple(sorted((q["query"],t))) in resolved]
    rank=ROOT/"surah-002/ranks-089-093.tsv"
    record=ROOT/"surah-002/batch-089-093.json"
    check(not rank.exists() and not record.exists(),"Refusing to overwrite archive")
    meta={**manifest,"surah":2,"start":89,"end":93,"page":14,"pageSource":prior["pageSource"],"workflowCommit":OLD_HEAD,"run":OLD_RUN,"job":152615589932,"artifact":16894972063,"expiry":"2026-12-18T14:56:38Z","rankPath":str(rank),"sourceEvidence":source_evidence,"reverseReconciliationPending":reverse_pending,"reviewed":0,"accepted":0,"retained":0,"rejected":0,"pending":manifest["candidates"],"lastVerse":"2:93","nextVerse":"2:94"}
    rank.write_text(table,encoding="utf-8")
    record.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    state.setdefault("additionalBatches",[]).append({**meta,"recordPath":str(record)})
    totals=state["totalsIncludingPrefetch"]
    for key in ("verses_scanned","comparisons","candidates","pending"):
        totals[key]+=meta[key]
    state["nextDiscovery"]={"surah":2,"start":94,"end":101,"page":15,"pageSource":NEXT_SOURCE,"workflowCommit":os.environ["GITHUB_SHA"],"run":int(os.environ["GITHUB_RUN_ID"]),"job":None,"status":"queued_after_verified_page_14_archive","policy":"Check current push run and discover job; do not repeat while active."}
    state["status"]="page14_archive_verified; page15_discovery_queued; pilot_editorial_partial"
    from review_queue import plan
    q=plan(state,9)
    state["queueIntegrityCurrent"]={"date":"2026-12-15","archivedQueries":q["queries"],"directionalCandidates":q["directions"],"uniqueCandidatePairs":q["uniquePairs"],"resolvedPairs":q["decidedPairs"],"resolvedDirections":q["decidedDirections"],"openDirections":q["directions"]-q["decidedDirections"],"heldPairs":len(q["heldPairs"]),"activeGraphDelta":0}
    CP.write_text(json.dumps(state,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in meta.items() if k not in ("queries","config","sourceEvidence")}))
    print("Verified and archived",len(qs),"queries; next: Bakara 94–101")
if __name__=="__main__":
    main(Path(sys.argv[1]))
