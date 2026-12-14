"""Read-only snapshot audit: compare tracked graph vs rebuilt graph and historical discovery.
No model downloads, no active seed changes, no graph writes.
"""
import argparse
import hashlib
import json
from pathlib import Path

def load(path):
    raw = Path(path).read_bytes()
    g = json.loads(raw)
    return g, hashlib.sha256(raw).hexdigest()

def directional(graph):
    return {f"{a}>{b}" for r in graph["relations"]
            for a,b in ((r["fromVerseId"],r["toVerseId"]),(r["toVerseId"],r["fromVerseId"]))
            if a.startswith("1:") and a != b}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--tracked",required=True)
    p.add_argument("--rebuilt",default="data/meaning-graph.json")
    args=p.parse_args()
    checkpoint=json.loads(Path("work/hybrid-v6/checkpoint.json").read_text(encoding="utf8"))
    hist={f'{q["query"]}>{t}' for q in checkpoint["candidateQueue"]["queries"] for t in q["required"].split()}
    assert len(hist)==checkpoint["discovery"]["knownGraphDirectional"]
    old,oh=load(args.tracked)
    new,nh=load(args.rebuilt)
    before,after=directional(old),directional(new)
    def report(graph,raw_hash,directions):
        return {"sha256":raw_hash,"contentHash":graph["metadata"]["contentHash"],
                "directional":len(directions),"missingFromHistorical":sorted(hist-directions),
                "addedToHistorical":sorted(directions-hist),
                "affectedRelations":[{"id":r["id"],"from":r["fromPropositionId"],"to":r["toPropositionId"],"type":r["type"]}
                  for r in graph["relations"] if {r["fromVerseId"],r["toVerseId"]} in ({"1:2","6:45"},{"1:2","6:3"})]}
    result={"historicalCount":len(hist),"tracked":report(old,oh,before),"rebuilt":report(new,nh,after),
            "rebuiltAdded":sorted(after-before),"rebuiltRemoved":sorted(before-after),
            "draftBlockedByCanonicalPair":"1:2>6:45" in after}
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if result["draftBlockedByCanonicalPair"]:
        print("Draft cannot be staged: rebuilt canonical pair already exists.")
    elif hist-after:
        print("Historical discrepancy remains: do not stage until evidence reconciled.")
    else:
        print("Historical required pair set reconciled; independent editorial gate still applies.")

if __name__=="__main__":main()
