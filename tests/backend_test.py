"""Integration tests for persistence, attribution boundaries and HTTP contracts."""
from pathlib import Path
import json
import os
import re
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app import create_app
from backend.graphdb import GraphDBClient, literal, resource
from backend.store import GraphStore


CORPUS = {"metadata": {"version": "test-fixture"}, "sources": [], "verses": [
    {"id": "6:82", "surah": 6, "ayah": 82, "arabic": "test-fixture", "translation": "İman ve zulüm hakkında örnek arama metni"},
    {"id": "31:13", "surah": 31, "ayah": 13, "arabic": "test-fixture", "translation": "Şirk ve zulüm hakkında örnek arama metni"},
    {"id": "4:135", "surah": 4, "ayah": 135, "arabic": "test-fixture", "translation": "Adalet hakkında örnek arama metni"},
]}
RELATIONS = {"sources": [{"id": "test", "title": "Test fixture"}], "hadiths": [{
    "id": "bukhari:4776", "title": "Bağlantı için test kaydı", "verseIds": ["6:82", "31:13"],
    "url": "https://sunnah.com/bukhari:4776", "sourceId": "test", "number": "4776",
    "verseLinks": [
        {"verseId": "6:82", "status": "source_attributed", "evidence": {"sourceId": "test"}},
        {"verseId": "31:13", "status": "source_attributed", "evidence": {"sourceId": "test"}}
    ]
}], "relations": [
    {"id": "explicit", "from": "6:82", "to": "31:13", "type": "source_reference", "status": "source_attributed", "evidence": {"sourceId": "test"}},
    {"id": "candidate", "from": "31:13", "to": "4:135", "type": "theme", "status": "candidate", "evidence": {"summary": "Test suggestion"}}
]}


def scoped_relations():
    """Synthetic passage evidence, not a Quran or tafsir quotation."""
    data = json.loads(json.dumps(RELATIONS))
    edge = data["relations"][0]
    edge.update({
        "family": "tafsir", "evidenceType": "source_citation",
        "sourceRange": "6:82-83", "targetRange": {"surah": 31, "from": 13, "to": 15},
        "referenceScope": "passage_anchor", "scopeNote": "Temsil düğümü; pasajın tamamı tek ayete daraltılmaz.",
    })
    edge["evidence"].update({
        "sourceRange": edge["sourceRange"], "targetRange": edge["targetRange"],
        "referenceScope": edge["referenceScope"], "scopeNote": edge["scopeNote"],
        "documentId": "test-passage", "retrievedAt": "2026-12-10",
        "verification": "indexed_primary_page_checked",
        "summary": 'Test kapsamı " . } DELETE WHERE { ?s ?p ?o } #\nsonraki satır',
    })
    data["relations"][1].update({"family": "analytic", "analysisKind": "theme",
                                  "evidenceType": "editorial_comparison"})
    return data


class StoreTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "test.sqlite3"
        self.store = GraphStore(self.path)
        self.store.ingest(CORPUS, RELATIONS)

    def tearDown(self):
        self.tmp.cleanup()

    def test_persistence_and_idempotence(self):
        reopened = GraphStore(self.path)
        before = reopened.stats()
        self.assertEqual(before["verses"], 3)
        self.assertEqual(before["hadiths"], 1)
        self.assertEqual(before["relations"], 4)
        reopened.ingest(CORPUS, RELATIONS)
        self.assertEqual(reopened.stats(), before)

    def test_candidate_boundary_and_path(self):
        self.assertFalse(self.store.path("6:82", "4:135")["found"])
        route = self.store.path("6:82", "4:135", include_candidates=True)
        self.assertTrue(route["found"])
        self.assertEqual(route["depth"], 2)
        self.assertEqual([n["id"] for n in route["nodes"]], ["6:82", "31:13", "4:135"])
        self.assertFalse(self.store.path("6:82", "4:135", True, 1)["found"])

    def test_hadith_mode_retains_attribution(self):
        result = self.store.neighbors("6:82", mode="hadith")
        self.assertEqual([n["id"] for n in result["nodes"]], ["6:82", "bukhari:4776"])
        self.assertEqual(result["edges"][0]["evidence"]["sourceId"], "test")

    def test_turkish_search_and_injection(self):
        self.assertEqual(self.store.search("sirk")[0]["id"], "31:13")
        self.assertEqual(len(self.store.search("zulüm")), 2)
        self.assertEqual(self.store.search("%' OR 1=1--"), [])
        self.assertEqual(self.store.search("unavailableword"), [])
        self.assertEqual(self.store.search("   "), [])

    def test_invalid_import_is_atomic(self):
        old = self.store.stats()
        bad = {**RELATIONS, "relations": [{"from": "6:82", "to": "114:999"}]}
        with self.assertRaises(ValueError):
            self.store.ingest(CORPUS, bad)
        self.assertEqual(self.store.stats(), old)

    def test_missing_evidence_rejected(self):
        bad = {**RELATIONS, "relations": [{"id": "bad", "from": "6:82", "to": "31:13", "status": "source_attributed"}]}
        with self.assertRaises(ValueError):
            self.store.ingest(CORPUS, bad)

    def test_hadith_url_does_not_promote_missing_thematic_edge(self):
        plain_hadith = {**RELATIONS["hadiths"][0], "verseIds": ["4:135"], "verseLinks": []}
        self.store.ingest(CORPUS, {"relations": [], "hadiths": [plain_hadith]})
        self.assertEqual(self.store.stats()["relationStatuses"], {"candidate": 1})
        self.assertEqual(self.store.neighbors("4:135", mode="hadith")["edges"], [])
        plain_hadith["verseLinks"] = [{"verseId": "4:135", "status": "candidate", "evidence": {"url": "https://example.org/source"}}]
        self.store.ingest(CORPUS, {"relations": [], "hadiths": [plain_hadith]})
        self.assertEqual(self.store.stats()["relationStatuses"], {"candidate": 1})

    def test_passage_provenance_survives_persistence_projection_and_path(self):
        data = scoped_relations()
        self.store.ingest(CORPUS, data)
        reopened = GraphStore(self.path)
        projection = {edge["id"]: edge for edge in reopened.projection(True)["edges"]}
        self.assertEqual(projection["explicit"], data["relations"][0])
        self.assertEqual(projection["candidate"]["analysisKind"], "theme")
        route = reopened.path("6:82", "31:13")
        self.assertEqual(route["edges"][0]["evidence"], data["relations"][0]["evidence"])
        neighbors = reopened.neighbors("6:82", mode="verses")
        self.assertEqual(neighbors["edges"][0]["referenceScope"], "passage_anchor")
        self.assertEqual(neighbors["edges"][0]["targetRange"], {"surah": 31, "from": 13, "to": 15})
        self.assertEqual(reopened.stats()["relationStatuses"], {"candidate": 1, "source_attributed": 3})

    def test_generated_hadith_edge_preserves_scope_without_promoting_candidate(self):
        link = {**scoped_relations()["relations"][0], "verseId": "6:82", "status": "candidate", "family": "hadith"}
        hadith = {**RELATIONS["hadiths"][0], "verseIds": ["6:82"], "verseLinks": [link]}
        self.store.ingest(CORPUS, {"relations": [], "hadiths": [hadith]})
        edge = self.store.projection(True)["edges"][0]
        self.assertEqual(edge["family"], "hadith")
        self.assertEqual(edge["sourceRange"], "6:82-83")
        self.assertEqual(edge["evidence"]["verification"], "indexed_primary_page_checked")
        self.assertEqual(edge["status"], "candidate")
        self.assertEqual(self.store.neighbors("6:82")["edges"], [])


class GraphDBTest(unittest.TestCase):
    def test_literal_and_resource_escape(self):
        payload = '" . } DELETE WHERE { ?s ?p ?o } #\n\\'
        self.assertEqual(json.loads(literal(payload)), payload)
        self.assertIn('\\"', literal(payload))
        with self.assertRaises(ValueError):
            resource("node", '6:82> } DELETE WHERE {?s ?p ?o}')
        with self.assertRaises(ValueError):
            GraphDBClient("http://localhost:7200", "repo/../../evil")

    def test_upload_provenance_and_candidate_graph(self):
        graph = GraphDBClient("http://localhost:7200", "atlas")
        with patch.object(graph, "_request", return_value={"ok": True}) as req:
            result = graph.ingest(CORPUS, RELATIONS)
            calls = [c.args[0] for c in req.call_args_list]
        self.assertIn("sourceGraph", result)
        self.assertTrue(any("urn:ayat-atlasi:working:" in q and '"candidate"' in q for q in calls))
        self.assertTrue(any("prov:wasDerivedFrom <urn:ayat-atlasi:source:test>" in q for q in calls))
        self.assertIn("DELETE { GRAPH <urn:ayat-atlasi:metadata>", calls[-1])
        self.assertNotIn("DROP ALL", "\n".join(calls))

    def test_passage_metadata_is_queryable_and_payload_round_trips(self):
        data = scoped_relations()
        graph = GraphDBClient("http://localhost:7200", "atlas")
        with patch.object(graph, "_request", return_value={"ok": True}) as req:
            graph.ingest(CORPUS, data)
        calls = [call.args[0] for call in req.call_args_list]
        assertion = next(line for query in calls for line in query.splitlines()
                         if line.startswith(resource("relation", "explicit") + " a aa:RelationAssertion"))
        rdf_values = {key: json.loads(raw) for key, raw in re.findall(r'aa:(\w+) ("(?:\\.|[^"\\])*")', assertion)}
        self.assertEqual(rdf_values["family"], "tafsir")
        self.assertEqual(rdf_values["evidenceType"], "source_citation")
        self.assertEqual(rdf_values["sourceRange"], "6:82-83")
        self.assertEqual(json.loads(rdf_values["targetRange"]), {"surah": 31, "from": 13, "to": 15})
        self.assertEqual(rdf_values["referenceScope"], "passage_anchor")
        self.assertEqual(rdf_values["scopeNote"], data["relations"][0]["scopeNote"])
        self.assertEqual(rdf_values["documentId"], "test-passage")
        self.assertEqual(rdf_values["verification"], "indexed_primary_page_checked")
        self.assertEqual(rdf_values["retrievedAt"], "2026-12-10")
        self.assertEqual(json.loads(rdf_values["payload"]), data["relations"][0])
        candidate = next(line for query in calls for line in query.splitlines()
                         if line.startswith(resource("relation", "candidate") + " a aa:RelationAssertion"))
        self.assertIn('aa:analysisKind "theme"', candidate)
        self.assertIn('aa:status "candidate"', candidate)
        with patch.object(graph, "_request", return_value={"results": {"bindings": [
                {"payload": {"value": rdf_values["payload"]}}]}}):
            restored = graph._payloads("SELECT ?payload WHERE { ?e aa:payload ?payload }")
        self.assertEqual(restored[0]["evidence"], data["relations"][0]["evidence"])

    def test_failed_upload_never_changes_active_pointer(self):
        graph = GraphDBClient("http://localhost:7200", "atlas")
        with patch.object(graph, "_request", side_effect=OSError("offline")) as req:
            with self.assertRaises(OSError):
                graph.ingest(CORPUS, RELATIONS)
        self.assertEqual(req.call_count, 1)
        self.assertNotIn("DELETE", req.call_args.args[0])

    def test_http_transport_routes_and_secret_header(self):
        graph = GraphDBClient("https://graph.example", "atlas", "user", "password")
        class Reply:
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self, limit): return b'{"boolean":true}'
        with patch("urllib.request.urlopen", return_value=Reply()) as opened:
            self.assertTrue(graph.ping())
            req = opened.call_args.args[0]
            self.assertEqual(req.full_url, "https://graph.example/repositories/atlas")
            self.assertEqual(req.get_method(), "POST")
            self.assertTrue(req.get_header("Authorization").startswith("Basic "))
            self.assertNotIn("password", req.full_url)

    def test_graphdb_neighbors_fetches_payloads_without_per_node_queries(self):
        graph = GraphDBClient("https://graph.example", "atlas")
        center = {**CORPUS["verses"][0], "kind": "verse"}
        other = {**CORPUS["verses"][1], "kind": "verse"}
        row = {"payload": {"value": json.dumps(RELATIONS["relations"][0])},
               "nodePayload": {"value": json.dumps(other)}}
        with patch.object(graph, "node", return_value=center), patch.object(graph, "_request", return_value={"results": {"bindings": [row]}}) as req:
            result = graph.neighbors("6:82", mode="verses")
            self.assertEqual(req.call_count, 1)
            self.assertIn("FILTER(?kind=aa:Verse)", req.call_args.args[0])
            self.assertEqual([n["id"] for n in result["nodes"]], ["6:82", "31:13"])
            self.assertFalse(result["truncated"])


class APITest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "test.sqlite3"
        GraphStore(self.path).ingest(CORPUS, RELATIONS)

    def tearDown(self):
        self.tmp.cleanup()

    def test_api_health_search_path_and_read_only(self):
        with patch.dict(os.environ, {"GRAPHDB_URL": "", "GRAPHDB_REPOSITORY": "", "AYAT_API_TOKEN": ""}):
            with TestClient(create_app(self.path, False)) as client:
                self.assertFalse(client.get("/health").json()["graphdb"]["configured"])
                self.assertEqual(client.get("/api/research/search", params={"q": "sirk"}).json()["results"][0]["id"], "31:13")
                r = client.get("/api/graph/path", params={"from_id": "6:82", "to_id": "31:13"})
                self.assertTrue(r.json()["found"])
                self.assertEqual(client.post("/api/graph/ingest", json={}).status_code, 404)
                self.assertEqual(client.post("/api/graph/query", json={"operation": "delete"}).status_code, 422)
                self.assertEqual(client.post("/api/graph/query", json={"operation": "stats", "sparql": "DELETE WHERE {?s ?p ?o}"}).status_code, 422)
                self.assertEqual(client.post("/api/graph/query", json={"operation": "stats", "storage": "graphdb"}).status_code, 503)
                self.assertEqual(client.get("/api/graph/neighbors/6:82", params={"limit": 99999}).status_code, 422)

    def test_token_guard(self):
        with patch.dict(os.environ, {"AYAT_API_TOKEN": "test-only-token", "GRAPHDB_URL": "", "GRAPHDB_REPOSITORY": ""}):
            with TestClient(create_app(self.path, False)) as client:
                self.assertEqual(client.get("/api/graph/stats").status_code, 401)
                response = client.get("/api/graph/stats", headers={"Authorization": "Bearer test-only-token"})
                self.assertEqual(response.status_code, 200)


if __name__ == "__main__":
    unittest.main()
