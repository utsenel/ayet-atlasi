"""Reviewed, explicit tafsir cross-references; never active graph edges."""
from collections import defaultdict
from urllib.parse import urlparse
import json

def load_source_references(raw, verse_ids):
    data=json.loads(raw)
    if data.get("schema")!=1 or data.get("kind")!="research_source_candidates_only":
        raise ValueError("invalid source registry")
    ids=set(verse_ids); seen=set(); adjacency=defaultdict(set); evidence=defaultdict(list)
    for row in data["references"]:
        x,y=row["sourceVerse"],row["targetVerse"]
        u=urlparse(row["url"])
        if (row["id"] in seen or x==y or x not in ids or y not in ids
            or row["access"] not in {"indexed_text_read","live_text_read"}
            or u.scheme!="https" or u.hostname!="kuran.diyanet.gov.tr"
            or not row["scope"].strip() or not row["date"]
            or x not in row["passage"] or not set(row["passage"])<=ids):
            raise ValueError("invalid or unverified source reference: "+row["id"])
        seen.add(row["id"])
        adjacency[x].add(y); adjacency[y].add(x)
        evidence[x,y].append(row); evidence[y,x].append(row)
    return adjacency,evidence

def pending_queries(queries, path_for, validate):
    """Preflight all existing checkpoint files before any model initialization."""
    todo=[]
    for q in queries:
        p=path_for(q)
        if p.exists():
            validate(q,json.loads(p.read_text(encoding="utf-8")))
        else:
            todo.append(q)
    return todo
