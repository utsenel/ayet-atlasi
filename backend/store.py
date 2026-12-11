"""Persistent, source-aware graph projection. No third-party packages required."""
from __future__ import annotations

from collections import deque
from pathlib import Path
import hashlib
import json
import re
import sqlite3
import unicodedata


VERSE_RE = re.compile(r"^([1-9]\d{0,2}):([1-9]\d{0,2})$")
NODE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9:_./-]{0,159}$")

# These fields describe an assertion's evidence and scope, not a stronger
# theological conclusion. Unknown fields are also retained in the JSON payload.
RELATION_DETAIL_FIELDS = (
    "family", "analysisKind", "evidenceType", "evidenceLabel", "conclusionStrength",
    "sourceRange", "targetRange", "referenceScope", "scopeNote", "verification",
    "retrievedAt", "method", "language", "documentId", "direction", "reviewStatus",
)


def validate_node_id(value: str) -> str:
    if not isinstance(value, str) or not NODE_RE.fullmatch(value):
        raise ValueError("Geçersiz kayıt kimliği.")
    if m := VERSE_RE.fullmatch(value):
        if int(m[1]) > 114 or int(m[2]) > 286:
            raise ValueError("Geçersiz sure/ayet aralığı.")
    return value


def normalize(value: str) -> str:
    value = str(value).replace("ı", "i").replace("İ", "i").casefold()
    return " ".join("".join(c for c in unicodedata.normalize("NFKD", value)
                             if unicodedata.category(c) != "Mn").split())


def records(corpus: dict, relation_data: dict) -> tuple[list[dict], list[dict], list[dict]]:
    """Validate known records and keep source assertions separate from candidates."""
    nodes, seen = [], set()
    for kind, values in (("verse", corpus.get("verses", [])),
                         ("hadith", relation_data.get("hadiths", []))):
        for item in values:
            item = dict(item)
            key = validate_node_id(item.get("id", ""))
            if key in seen:
                raise ValueError(f"Mükerrer kayıt: {key}")
            if kind == "verse" and not VERSE_RE.fullmatch(key):
                raise ValueError(f"Ayet kimliği bekleniyor: {key}")
            seen.add(key)
            nodes.append({**item, "id": key, "kind": kind})
    relations, edge_seen = [], set()
    for n, raw in enumerate(relation_data.get("relations", [])):
        edge = dict(raw)
        src, dst = validate_node_id(edge.get("from", "")), validate_node_id(edge.get("to", ""))
        if src not in seen or dst not in seen:
            raise ValueError(f"İlişkide eksik kayıt: {src} / {dst}")
        key = str(edge.get("id") or f"relation-{n}")
        if key in edge_seen:
            raise ValueError(f"Mükerrer ilişki: {key}")
        edge_seen.add(key)
        status = edge.get("status", "candidate")
        if status not in {"source_attributed", "candidate", "reviewed"}:
            status = "candidate"
        evidence = edge.get("evidence") or {}
        if not isinstance(evidence, dict):
            raise ValueError(f"İlişki kanıtı nesne olmalıdır: {key}")
        if status != "candidate" and not (evidence.get("url") or evidence.get("sourceId")):
            raise ValueError(f"Kaynaklı ilişki kanıtsız olamaz: {key}")
        relations.append({**edge, "id": key, "from": src, "to": dst,
                          "status": status, "evidence": evidence})
    # A hadith's URL proves where its record can be read, not the strength of
    # every verse connection. Per-edge verseLinks evidence is required to promote
    # an omitted edge; a plain verseIds list only produces research candidates.
    linked = {(e["from"], e["to"]) for e in relations}
    for hadith in relation_data.get("hadiths", []):
        per_verse = {v.get("verseId"): v for v in hadith.get("verseLinks", []) if isinstance(v, dict)}
        for verse_id in hadith.get("verseIds", []):
            if verse_id not in seen:
                raise ValueError(f"Hadis bağlantısında eksik ayet: {verse_id}")
            if (verse_id, hadith["id"]) in linked or (hadith["id"], verse_id) in linked:
                continue
            link = per_verse.get(verse_id, {})
            evidence = link.get("evidence") or {"sourceId": hadith.get("sourceId", ""),
                                                "url": hadith.get("url", ""),
                                                "locator": hadith.get("number", ""),
                                                "summary": hadith.get("summary", hadith.get("title", ""))}
            if not isinstance(evidence, dict):
                raise ValueError(f"Hadis bağlantısı kanıtı nesne olmalıdır: {hadith['id']} / {verse_id}")
            status = link.get("status", "candidate")
            if status not in {"source_attributed", "reviewed"} or not (evidence.get("sourceId") or evidence.get("url")):
                status = "candidate"
            relations.append({
                **{key: link[key] for key in RELATION_DETAIL_FIELDS if key in link},
                "id": f"hadith-ref:{hadith['id']}:{verse_id}",
                "from": verse_id, "to": hadith["id"], "type": "hadith_reference",
                "label": "Hadis kaynağında ilişkilendirilir" if status != "candidate" else "Ayet–hadis inceleme adayı",
                "status": status, "evidence": evidence,
            })
            linked.add((verse_id, hadith["id"]))
    sources = corpus.get("sources", []) + relation_data.get("sources", [])
    return nodes, relations, sources


def graph_path(nodes: dict, edges: list[dict], start: str, end: str,
               max_depth: int = 6, max_visited: int = 5000) -> dict:
    """Undirected research path; edge direction is preserved in returned records."""
    if start not in nodes or end not in nodes:
        return {"found": False, "reason": "unknown_node", "nodes": [], "edges": []}
    if start == end:
        return {"found": True, "nodes": [nodes[start]], "edges": [], "depth": 0}
    adjacency: dict[str, list] = {}
    for e in edges:
        adjacency.setdefault(e["from"], []).append((e["to"], e))
        adjacency.setdefault(e["to"], []).append((e["from"], e))
    queue, previous = deque([(start, 0)]), {start: None}
    while queue:
        current, depth = queue.popleft()
        if depth >= max_depth:
            continue
        for target, edge in adjacency.get(current, []):
            if target in previous:
                continue
            previous[target] = (current, edge)
            if target == end:
                route, route_edges, cursor = [target], [], target
                while previous[cursor] is not None:
                    prior, path_edge = previous[cursor]
                    route.append(prior)
                    route_edges.append(path_edge)
                    cursor = prior
                return {"found": True, "nodes": [nodes[n] for n in reversed(route)],
                        "edges": list(reversed(route_edges)), "depth": len(route_edges)}
            if len(previous) >= max_visited:
                return {"found": False, "reason": "visited_limit", "nodes": [], "edges": []}
            queue.append((target, depth + 1))
    return {"found": False, "reason": "not_found_within_limits", "nodes": [], "edges": []}


class GraphStore:
    def __init__(self, path: str | Path):
        self.db_path = Path(path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS nodes (
              id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL,
              search_text TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS edges (
              id TEXT PRIMARY KEY, from_id TEXT NOT NULL REFERENCES nodes(id),
              to_id TEXT NOT NULL REFERENCES nodes(id), status TEXT NOT NULL,
              kind TEXT NOT NULL, payload TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS edges_from ON edges(from_id);
            CREATE INDEX IF NOT EXISTS edges_to ON edges(to_id);
            CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, payload TEXT NOT NULL);
            """)

    def connect(self):
        db = sqlite3.connect(self.db_path, timeout=10)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        return db

    def ingest(self, corpus: dict, relation_data: dict) -> dict:
        nodes, edges, sources = records(corpus, relation_data)
        revision = hashlib.sha256(json.dumps([corpus, relation_data], ensure_ascii=False,
                                             sort_keys=True).encode()).hexdigest()
        encode = lambda x: json.dumps(x, ensure_ascii=False)
        with self.connect() as db:
            db.execute("DELETE FROM edges")
            db.execute("DELETE FROM nodes")
            db.executemany("INSERT INTO nodes VALUES (?,?,?,?)", [
                (n["id"], n["kind"], encode(n), normalize(" ".join(str(n.get(k, ""))
                 for k in ["id", "arabic", "translation", "title", "summary"]))) for n in nodes])
            db.executemany("INSERT INTO edges VALUES (?,?,?,?,?,?)", [
                (e["id"], e["from"], e["to"], e["status"], e.get("type", "related"), encode(e))
                for e in edges])
            for key, value in {"revision": revision, "sources": sources,
                               "corpus": corpus.get("metadata", {})}.items():
                db.execute("INSERT OR REPLACE INTO metadata VALUES (?,?)", (key, encode(value)))
        return self.stats()

    def stats(self) -> dict:
        with self.connect() as db:
            counts = dict(db.execute("SELECT kind,COUNT(*) FROM nodes GROUP BY kind").fetchall())
            statuses = dict(db.execute("SELECT status,COUNT(*) FROM edges GROUP BY status").fetchall())
            revision = db.execute("SELECT payload FROM metadata WHERE key='revision'").fetchone()
        return {"storage": "sqlite", "verses": counts.get("verse", 0),
                "hadiths": counts.get("hadith", 0), "relations": sum(statuses.values()),
                "relationStatuses": statuses, "revision": json.loads(revision[0]) if revision else None}

    def node(self, node_id: str) -> dict | None:
        validate_node_id(node_id)
        with self.connect() as db:
            row = db.execute("SELECT payload FROM nodes WHERE id=?", (node_id,)).fetchone()
        return json.loads(row[0]) if row else None

    def search(self, query: str, limit: int = 20) -> list[dict]:
        query = normalize(query.strip())
        if not query:
            return []
        limit = max(1, min(int(limit), 100))
        terms = [t for t in query.split() if len(t) > 1][:12]
        if not terms:
            return []
        clauses, args = [], []
        for term in terms:
            clauses.append("search_text LIKE ? ESCAPE '\\'")
            args.append("%" + term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%")
        with self.connect() as db:
            rows = db.execute("SELECT payload FROM nodes WHERE " + " AND ".join(clauses)
                              + " ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END,id LIMIT ?",
                              [*args, query, limit]).fetchall()
        return [json.loads(r[0]) for r in rows]

    def neighbors(self, node_id: str, include_candidates: bool = False, limit: int = 40,
                  mode: str = "all") -> dict:
        center = self.node(node_id)
        if not center:
            return {"center": None, "nodes": [], "edges": [], "truncated": False}
        limit = max(1, min(int(limit), 200))
        with self.connect() as db:
            candidates_sql = "" if include_candidates else " AND status!='candidate'"
            rows = db.execute("SELECT payload FROM edges WHERE (from_id=? OR to_id=?)"
                              + candidates_sql + " ORDER BY id", (node_id, node_id)).fetchall()
            edges = [json.loads(r[0]) for r in rows]
            others, selected_edges = {}, []
            for e in edges:
                target = e["to"] if e["from"] == node_id else e["from"]
                n = db.execute("SELECT payload FROM nodes WHERE id=?", (target,)).fetchone()
                node = json.loads(n[0]) if n else None
                if not node or (mode == "verses" and node["kind"] != "verse") or (mode == "hadith" and node["kind"] != "hadith"):
                    continue
                selected_edges.append(e)
                others[target] = node
            truncated = len(others) > limit
            selected_nodes = list(others.values())[:limit]
            allowed = {node_id, *(n["id"] for n in selected_nodes)}
            selected_edges = [e for e in selected_edges if e["from"] in allowed and e["to"] in allowed]
        return {"center": center, "nodes": [center, *selected_nodes],
                "edges": selected_edges, "truncated": truncated}

    def path(self, start: str, end: str, include_candidates: bool = False,
             max_depth: int = 6) -> dict:
        validate_node_id(start)
        validate_node_id(end)
        with self.connect() as db:
            nodes = {r["id"]: json.loads(r["payload"]) for r in db.execute("SELECT id,payload FROM nodes")}
            sql = "SELECT payload FROM edges" + ("" if include_candidates else " WHERE status!='candidate'")
            edges = [json.loads(r[0]) for r in db.execute(sql)]
        return graph_path(nodes, edges, start, end, max(1, min(int(max_depth), 12)))

    def projection(self, include_candidates: bool = False) -> dict:
        with self.connect() as db:
            nodes = [json.loads(r[0]) for r in db.execute("SELECT payload FROM nodes ORDER BY id")]
            sql = "SELECT payload FROM edges" + ("" if include_candidates else " WHERE status!='candidate'")
            edges = [json.loads(r[0]) for r in db.execute(sql)]
            sources = db.execute("SELECT payload FROM metadata WHERE key='sources'").fetchone()
        return {"nodes": nodes, "edges": edges, "sources": json.loads(sources[0]) if sources else []}
