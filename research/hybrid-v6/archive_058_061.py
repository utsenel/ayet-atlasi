"""One-time, fail-closed replay of the completed Bakara page 9 run.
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
OLD_RUN=49499662853
OLD_HEAD="499001a66867b8f3716e5bb930de4f366b910260"
DIGEST="8ef23aecbbe6b6ad6462b0dc52cdadf11c8e2c268f92a0e326666730f81e22bf"
NEXT_SOURCE="https://kuran.diyanet.gov.tr/mushaf/kuran-meal-1/bakara-suresi-2/ayet-62/kuran-yolu-meali-5"

def main(archive):
    state=json.loads(CP.read_bytes())
    prior=state["nextDiscovery"]
    check(prior["run"]==OLD_RUN and prior["workflowCommit"]==OLD_HEAD,"Unexpected pending run; never repeat")
    qs=[f"2:{i}" for i in range(58,62)]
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
    check(not existing.intersection(f"2:{i}" for i in range(62,70)),"Next range already present")
    check(manifest["candidates"]==530,"Counts differ from Actions evidence")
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
    rank=ROOT/"surah-002/ranks-058-061.tsv"
    record=ROOT/"surah-002/batch-058-061.json"
    check(not rank.exists() and not record.exists(),"Refusing to overwrite archive")
    meta={**manifest,"surah":2,"start":58,"end":61,"page":9,"pageSource":prior["pageSource"],"workflowCommit":OLD_HEAD,"run":OLD_RUN,"job":152387131908,"artifact":16860364994,"expiry":"2026-12-18T09:19:06Z","rankPath":str(rank),"sourceEvidence":source_evidence,"reverseReconciliationPending":reverse_pending,"reviewed":0,"accepted":0,"retained":0,"rejected":0,"pending":manifest["candidates"],"lastVerse":"2:61","nextVerse":"2:62"}
    rank.write_text(table,encoding="utf-8")
    record.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    state.setdefault("additionalBatches",[]).append({**meta,"recordPath":str(record)})
    totals=state["totalsIncludingPrefetch"]
    for key in ("verses_scanned","comparisons","candidates","pending"):
        totals[key]+=meta[key]
    state["nextDiscovery"]={"surah":2,"start":62,"end":69,"page":10,"pageSource":NEXT_SOURCE,"workflowCommit":os.environ["GITHUB_SHA"],"run":int(os.environ["GITHUB_RUN_ID"]),"job":None,"status":"queued_after_verified_page_9_archive","policy":"Check current push run and discover job; do not repeat while active."}
    # H01 evidence obtained from completed job 152387131908, step 9; preserve the result separately.
    state["h01"]["realTokenizerAudit"]={"run":49499662853,"job":152387131908,"status":"passed","channels":[{"model":"BAAI/bge-m3","language":"ar","verses":6236,"maxTokens":226,"roundTripMismatches":0},{"model":"BAAI/bge-m3","language":"tr","verses":6236,"maxTokens":350,"roundTripMismatches":0},{"model":"BAAI/bge-reranker-v2-m3","language":"ar","verses":6236,"maxTokens":226,"maxRetokenizedWindow":220,"roundTripMismatches":0}],"allWithin512":True}
    state["h01"]["status"]="partial"
    state["h01"]["pending"]="Real tokenizer round-trip passed for current ayet channels. Proposition/passage coverage and full H01 acceptance still open."
    state["status"]="page9_archive_verified; page10_discovery_queued; pilot_editorial_partial"
    CP.write_text(json.dumps(state,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in meta.items() if k not in ("queries","config","sourceEvidence")}))
    print("Verified and archived",len(qs),"queries; next: Bakara 62–69")
if __name__=="__main__":
    main(Path(sys.argv[1]))
