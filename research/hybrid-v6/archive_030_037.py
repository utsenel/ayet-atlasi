"""One-time, fail-closed replay of the completed Bakara page 6 run.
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
OLD_RUN=49464420366
OLD_HEAD="fc8ba336864ccf390bc4601e12b293f1eb2eb241"
DIGEST="21cc20c73232e1ed4f3d0a2829b3b670a5634d7ddc56041823d8cfa99e9d09d9"
NEXT_SOURCE="https://kuran.diyanet.gov.tr/mushaf/kuran-tefsir-1/Bakara-S%C3%BCresi-2/ayet-38/diyanet-isleri-baskanligi-meali-1"

def main(archive):
    state=json.loads(CP.read_bytes())
    prior=state["nextDiscovery"]
    check(prior["run"]==OLD_RUN and prior["workflowCommit"]==OLD_HEAD,"Unexpected pending run; never repeat")
    qs=[f"2:{i}" for i in range(30,38)]
    corpus=Path("data/corpus.json").read_bytes()
    manifest,table=verify(archive,DIGEST,qs,corpus,state["discovery"])
    check(manifest["fingerprint"]=="234841ee103460ed3c3fdbf0366a5c3ad678296970961b63109ef5a29f81401b","Wrong fingerprint")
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
    check(not existing.intersection(f"2:{i}" for i in range(38,49)),"Next range already present")
    check(manifest["candidates"]==1016,"Counts differ from Actions evidence")
    # Check newly finalized rejection against the rebuilt canonical graph and exact evidence.
    review=json.loads((ROOT/"surah-001/review-20261215-f.json").read_bytes())["pairs"][0]
    check(review["decision"]=="reject_candidate" and not review["relations"],"Invalid editorial rejection")
    a,b=review["pair"]
    check(b not in adj[a],"Rebuilt graph contains rejected pair; reconcile before proceeding")
    verse_text={v["id"]:v["arabic"] for v in json.loads(corpus)["verses"]}
    for e in review["evidence"]:
        raw=verse_text[e["verseId"]].encode("utf-16-le")
        check(raw[e["start"]*2:e["end"]*2].decode("utf-16-le")==e["text"],"Editorial evidence mismatch")
    # No resolved historical pair includes these query verses; otherwise stop for manual reverse reconciliation.
    resolved=set()
    for entry in state["decisionBatches"]:
        doc=json.loads(Path(entry["path"]).read_bytes())
        for p in doc["pairs"]:
            if not p["decision"].startswith("hold_"):
                resolved.add(tuple(sorted(p["pair"])))
    for q in manifest["queries"]:
        for kind in ("required","priority","deferred"):
            for target in q[kind].split():
                check(tuple(sorted((q["query"],target))) not in resolved,"Existing pair requires reverse reconciliation")
    rank=ROOT/"surah-002/ranks-030-037.tsv"
    record=ROOT/"surah-002/batch-030-037.json"
    check(not rank.exists() and not record.exists(),"Refusing to overwrite archive")
    meta={**manifest,"surah":2,"start":30,"end":37,"page":6,"pageSource":prior["pageSource"],"workflowCommit":OLD_HEAD,"run":OLD_RUN,"job":152269536287,"artifact":16846022733,"expiry":"2026-12-18T05:23:10Z","rankPath":str(rank),"sourceEvidence":source_evidence,"reviewed":0,"accepted":0,"retained":0,"rejected":0,"pending":manifest["candidates"],"lastVerse":"2:37","nextVerse":"2:38"}
    rank.write_text(table,encoding="utf-8")
    record.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    state.setdefault("additionalBatches",[]).append({**meta,"recordPath":str(record)})
    totals=state["totalsIncludingPrefetch"]
    for key in ("verses_scanned","comparisons","candidates","pending"):
        totals[key]+=meta[key]
    state["nextDiscovery"]={"surah":2,"start":38,"end":48,"page":7,"pageSource":NEXT_SOURCE,"workflowCommit":os.environ["GITHUB_SHA"],"run":int(os.environ["GITHUB_RUN_ID"]),"job":None,"status":"queued_after_verified_page_6_archive","policy":"Check current push run and discover job; do not repeat while active."}
    # Identify records by path; a newer editorial batch may have been appended.
    for entry in state["decisionBatches"]:
        if entry["path"] == str(ROOT/"surah-001/review-20261215-f.json"):
            entry["verification"]["ci"]="rebuilt canonical graph and exact UTF16 evidence checked in archive job"
        if entry["path"] == str(ROOT/"surah-001/review-20261215-g.json"):
            pair=json.loads(Path(entry["path"]).read_bytes())["pairs"][0]
            check(pair["decision"]=="retain_canonical","Invalid retained decision")
            for rel in pair["relations"]:
                matches=[r for r in graph["relations"] if r["id"]==rel["id"]]
                check(len(matches)==1 and all(matches[0][k]==v for k,v in rel.items()) and [matches[0]["fromVerseId"],matches[0]["toVerseId"]]==pair["pair"],"Retained canonical edge mismatch")
            for e in pair["evidence"]:
                raw=verse_text[e["verseId"]].encode("utf-16-le")
                check(raw[e["start"]*2:e["end"]*2].decode("utf-16-le")==e["text"],"Retained editorial evidence mismatch")
            entry["verification"]["ci"]="rebuilt canonical edge, direction, type and exact UTF16 evidence checked in archive job"
    state["status"]="page6_archive_verified; page7_discovery_queued; pilot_editorial_partial"
    CP.write_text(json.dumps(state,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in meta.items() if k not in ("queries","config","sourceEvidence")}))
    print("Verified and archived",len(qs),"queries; next: Bakara 38–48")
if __name__=="__main__":
    main(Path(sys.argv[1]))
