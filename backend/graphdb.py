"""GraphDB RDF4J HTTP adapter. Credentials remain server-side.

Each immutable source snapshot and candidate working graph has a content hash.
The active pointer is updated only after every upload chunk succeeds.
"""
from __future__ import annotations

from collections import defaultdict
import base64
import hashlib
import json
import os
import re
import urllib.parse
import urllib.request

from .store import RELATION_DETAIL_FIELDS, VERSE_RE, graph_path, records, validate_node_id

NS = "https://ayat-atlasi.example/ontology/"
META_GRAPH = "urn:ayat-atlasi:metadata"
DATASET = "urn:ayat-atlasi:dataset"
PREFIX = f"PREFIX aa: <{NS}>\nPREFIX prov: <http://www.w3.org/ns/prov#>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n"


def literal(value) -> str:
    """JSON escaping is valid for the double-quoted RDF string used here."""
    return json.dumps(str(value), ensure_ascii=False)


def metadata_literal(value) -> str:
    """Structured scope data round-trips as JSON inside an escaped RDF literal."""
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return literal(value)


def relation_metadata(edge: dict) -> list[str]:
    """Expose provenance for SPARQL without dropping its original JSON form.

    Evidence-level source scope takes precedence when both forms are supplied;
    the engine's explicit edge scopeNote remains the display-level scope note.
    The payload always preserves both forms, including any differing values.
    """
    result, evidence = [], edge["evidence"]
    for key in RELATION_DETAIL_FIELDS:
        if key in {"family", "analysisKind", "evidenceType", "evidenceLabel",
                   "conclusionStrength", "scopeNote", "direction", "reviewStatus"}:
            value = edge.get(key, evidence.get(key))
        else:
            value = evidence.get(key, edge.get(key))
        if value is not None and value != "":
            result.append(f"aa:{key} {metadata_literal(value)}")
    return result


def resource(kind: str, value: str) -> str:
    if kind not in {"node", "relation", "source"}:
        raise ValueError("Unsupported RDF resource type")
    if kind == "node":
        validate_node_id(value)
        kind = "verse" if VERSE_RE.fullmatch(value) else "hadith"
    elif kind == "relation":
        kind = "assertion"
    return "<urn:ayat-atlasi:" + kind + ":" + urllib.parse.quote(str(value), safe="") + ">"


def external_iri(value: str) -> str | None:
    try:
        parsed = urllib.parse.urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            return None
        return "<" + urllib.parse.quote(value, safe=":/?#[]@!$&'()*+,;=%") + ">"
    except (ValueError, TypeError):
        return None


class GraphDBClient:
    def __init__(self, base_url: str, repository: str, username: str = "", password: str = "",
                 timeout: float = 15):
        parsed = urllib.parse.urlsplit(base_url)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
            raise ValueError("GRAPHDB_URL must be an HTTP(S) server URL without credentials.")
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,99}", repository):
            raise ValueError("Geçersiz GraphDB repository adı.")
        self.endpoint = base_url.rstrip("/") + "/repositories/" + repository
        self.timeout = max(1, min(float(timeout), 60))
        self._auth = "Basic " + base64.b64encode(f"{username}:{password}".encode()).decode() if username else None

    @classmethod
    def from_env(cls):
        base, repo = os.environ.get("GRAPHDB_URL"), os.environ.get("GRAPHDB_REPOSITORY")
        if not base or not repo:
            return None
        return cls(base, repo, os.environ.get("GRAPHDB_USERNAME", ""),
                   os.environ.get("GRAPHDB_PASSWORD", ""))

    def _request(self, text: str, update: bool = False) -> dict:
        headers = {"Content-Type": "application/sparql-update" if update else "application/sparql-query",
                   "Accept": "application/sparql-results+json"}
        if self._auth:
            headers["Authorization"] = self._auth
        request = urllib.request.Request(self.endpoint + ("/statements" if update else ""),
                                         data=text.encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(request, timeout=self.timeout) as response:
            payload = response.read(32 * 1024 * 1024 + 1)
            if len(payload) > 32 * 1024 * 1024:
                raise ValueError("GraphDB response limit exceeded")
            return json.loads(payload) if payload.strip() else {"ok": True}

    def ping(self) -> bool:
        return self._request("ASK { }").get("boolean") is True

    def ingest(self, corpus: dict, relations: dict, chunk_size: int = 150) -> dict:
        nodes, edges, sources = records(corpus, relations)
        revision = hashlib.sha256(json.dumps([corpus, relations], sort_keys=True,
                                             ensure_ascii=False).encode()).hexdigest()
        source_graph = f"urn:ayat-atlasi:source:{revision}"
        work_graph = f"urn:ayat-atlasi:working:{revision}"
        grouped: dict[str, list[str]] = defaultdict(list)
        for node in nodes:
            kind = "Verse" if node["kind"] == "verse" else "HadithRecord"
            n = resource("node", node["id"])
            fields = [f"{n} a aa:{kind}", f"aa:reference {literal(node['id'])}",
                      f"aa:payload {literal(json.dumps(node, ensure_ascii=False))}"]
            for key in ["arabic", "translation", "title", "summary"]:
                if node.get(key):
                    fields.append(f"aa:{key} {literal(node[key])}")
            source_id = node.get("translationSourceId") or node.get("sourceId")
            if source_id:
                fields.append(f"prov:wasDerivedFrom {resource('source', source_id)}")
            if node["kind"] == "verse":
                fields.extend([f"aa:surah {int(node['surah'])}", f"aa:ayah {int(node['ayah'])}"])
            else:
                fields.extend([f"aa:collection {literal(node.get('collection', ''))}",
                               f"aa:number {literal(node.get('number', ''))}"])
            grouped[source_graph].append(" ; ".join(fields) + " .")
        for source in sources:
            if not source.get("id"):
                continue
            fields = [f"{resource('source', source['id'])} a prov:Entity",
                      f"rdfs:label {literal(source.get('title', ''))}",
                      f"aa:license {literal(source.get('license', ''))}",
                      f"aa:version {literal(source.get('version', ''))}",
                      f"aa:payload {literal(json.dumps(source, ensure_ascii=False))}"]
            if url := external_iri(source.get("url", "")):
                fields.append(f"rdfs:seeAlso {url}")
            for key in ("retrievedAt", "verification"):
                if source.get(key):
                    fields.append(f"aa:{key} {metadata_literal(source[key])}")
            grouped[source_graph].append(" ; ".join(fields) + " .")
        for edge in edges:
            graph = work_graph if edge["status"] == "candidate" else source_graph
            relation = resource("relation", edge["id"])
            fields = [f"{relation} a aa:RelationAssertion", f"aa:subject {resource('node', edge['from'])}",
                      f"aa:object {resource('node', edge['to'])}",
                      f"aa:status {literal(edge['status'])}",
                      f"aa:predicate <{NS}{urllib.parse.quote(edge.get('type', 'related'), safe='')}>",
                      f"rdfs:label {literal(edge.get('label', ''))}",
                      f"aa:locator {literal(edge['evidence'].get('locator', ''))}",
                      f"aa:evidenceSummary {literal(edge['evidence'].get('summary', ''))}",
                      f"aa:payload {literal(json.dumps(edge, ensure_ascii=False))}"]
            fields.extend(relation_metadata(edge))
            if edge["evidence"].get("sourceId"):
                fields.append(f"prov:wasDerivedFrom {resource('source', edge['evidence']['sourceId'])}")
            if url := external_iri(edge["evidence"].get("url", "")):
                fields.append(f"rdfs:seeAlso {url}")
            grouped[graph].append(" ; ".join(fields) + " .")
        chunk_size = max(1, min(int(chunk_size), 1000))
        for graph, triples in grouped.items():
            for start in range(0, len(triples), chunk_size):
                batch = "\n".join(triples[start:start + chunk_size])
                self._request(PREFIX + f"INSERT DATA {{ GRAPH <{graph}> {{\n{batch}\n}} }}", update=True)
        pointer = PREFIX + f"""
        DELETE {{ GRAPH <{META_GRAPH}> {{ <{DATASET}> ?p ?o }} }}
        INSERT {{ GRAPH <{META_GRAPH}> {{ <{DATASET}> aa:sourceGraph <{source_graph}> ;
          aa:workingGraph <{work_graph}> ; aa:revision {literal(revision)} }} }}
        WHERE {{ OPTIONAL {{ GRAPH <{META_GRAPH}> {{ <{DATASET}> ?p ?o }} }} }}
        """
        self._request(pointer, update=True)
        return {"storage": "graphdb", "revision": revision, "nodes": len(nodes),
                "relations": len(edges), "sourceGraph": source_graph, "workingGraph": work_graph}

    def _active(self) -> str:
        return f"GRAPH <{META_GRAPH}> {{ <{DATASET}> aa:sourceGraph ?sg ; aa:workingGraph ?wg . }}"

    def _payloads(self, query: str) -> list[dict]:
        result = self._request(PREFIX + query)
        return [json.loads(row["payload"]["value"]) for row in result.get("results", {}).get("bindings", [])]

    def node(self, node_id: str) -> dict | None:
        uri = resource("node", node_id)
        items = self._payloads(f"SELECT ?payload WHERE {{ {self._active()} GRAPH ?sg {{ {uri} aa:payload ?payload }} }} LIMIT 1")
        return items[0] if items else None

    def neighbors(self, node_id: str, include_candidates: bool = False, limit: int = 40,
                  mode: str = "all") -> dict:
        uri, center = resource("node", node_id), self.node(node_id)
        if not center:
            return {"center": None, "nodes": [], "edges": [], "truncated": False}
        limit = max(1, min(int(limit), 200))
        graph_filter = "?g = ?sg || ?g = ?wg" if include_candidates else "?g = ?sg"
        kind_filter = {"verses": "FILTER(?kind=aa:Verse)", "hadith": "FILTER(?kind=aa:HadithRecord)"}.get(mode, "")
        fetch_limit = min(1001, limit * 5 + 1)
        query = f"""SELECT ?payload ?nodePayload WHERE {{ {self._active()}
          GRAPH ?g {{ ?e a aa:RelationAssertion ; aa:subject ?from ; aa:object ?to ; aa:payload ?payload . }}
          FILTER(({graph_filter}) && (?from={uri} || ?to={uri}))
          BIND(IF(?from={uri}, ?to, ?from) AS ?neighbor)
          GRAPH ?sg {{ ?neighbor aa:payload ?nodePayload ; a ?kind . }}
          {kind_filter}
        }} LIMIT {fetch_limit}"""
        raw = self._request(PREFIX + query)
        rows = raw.get("results", {}).get("bindings", [])
        nodes, accepted, edge_ids = {node_id: center}, [], set()
        for row in rows:
            edge, node = json.loads(row["payload"]["value"]), json.loads(row["nodePayload"]["value"])
            target = edge["to"] if edge["from"] == node_id else edge["from"]
            if target not in nodes:
                if len(nodes) > limit:
                    continue
                nodes[target] = node
            if edge["id"] not in edge_ids:
                accepted.append(edge)
                edge_ids.add(edge["id"])
        return {"center": center, "nodes": list(nodes.values()), "edges": accepted,
                "truncated": len(rows) >= fetch_limit or len(rows) > len(accepted)}

    def search(self, query: str, limit: int = 20) -> list[dict]:
        query = query.strip()
        if not query:
            return []
        limit = max(1, min(int(limit), 100))
        term = literal(query.lower())
        # Raw case-insensitive substring; SQLite/client search adds transliteration.
        return self._payloads(f"""SELECT DISTINCT ?payload WHERE {{ {self._active()}
          GRAPH ?sg {{ ?n a ?kind ; aa:payload ?payload .
            FILTER(?kind IN (aa:Verse, aa:HadithRecord))
            ?n ?field ?text .
            FILTER(?field IN (aa:reference, aa:translation, aa:arabic, aa:title, aa:summary))
            FILTER(CONTAINS(LCASE(STR(?text)), {term}))
          }} }} LIMIT {limit}""")

    def projection(self, include_candidates: bool = False) -> dict:
        nodes = self._payloads(f"""SELECT ?payload WHERE {{ {self._active()}
          GRAPH ?sg {{ ?n a ?kind ; aa:payload ?payload . FILTER(?kind IN (aa:Verse,aa:HadithRecord)) }}
          }} LIMIT 10001""")
        filt = "?g=?sg || ?g=?wg" if include_candidates else "?g=?sg"
        edges = self._payloads(f"""SELECT ?payload WHERE {{ {self._active()}
          GRAPH ?g {{ ?e a aa:RelationAssertion ; aa:payload ?payload }} FILTER({filt})
          }} LIMIT 20001""")
        return {"nodes": nodes[:10000], "edges": edges[:20000],
                "truncated": len(nodes) > 10000 or len(edges) > 20000}

    def path(self, start: str, end: str, include_candidates: bool = False, max_depth: int = 6) -> dict:
        validate_node_id(start)
        validate_node_id(end)
        projection = self.projection(include_candidates)
        nodes = {n["id"]: n for n in projection["nodes"]}
        result = graph_path(nodes, projection["edges"], start, end, max(1, min(int(max_depth), 12)))
        result["projectionTruncated"] = projection["truncated"]
        return result

    def stats(self) -> dict:
        query = PREFIX + f"""SELECT ?kind (COUNT(DISTINCT ?n) AS ?count) WHERE {{
          {self._active()} GRAPH ?g {{ ?n a ?kind }} FILTER(?g=?sg || ?g=?wg)
          FILTER(?kind IN (aa:Verse,aa:HadithRecord,aa:RelationAssertion)) }} GROUP BY ?kind"""
        raw = self._request(query)
        counts = {r["kind"]["value"].removeprefix(NS): int(r["count"]["value"])
                  for r in raw.get("results", {}).get("bindings", [])}
        return {"storage": "graphdb", "verses": counts.get("Verse", 0),
                "hadiths": counts.get("HadithRecord", 0), "relations": counts.get("RelationAssertion", 0)}
