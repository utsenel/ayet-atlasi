"""Local optional API; the hosted PWA works independently of this process."""
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal
import json
import os
import secrets

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from .graphdb import GraphDBClient
from .store import GraphStore

PROJECT = Path(__file__).resolve().parent.parent


class GraphQuery(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operation: Literal["neighbors", "path", "search", "stats"]
    storage: Literal["sqlite", "graphdb"] = "sqlite"
    node_id: str = Field(default="", max_length=160)
    from_id: str = Field(default="", max_length=160)
    to_id: str = Field(default="", max_length=160)
    q: str = Field(default="", max_length=500)
    include_candidates: bool = False
    limit: int = Field(default=40, ge=1, le=200)
    max_depth: int = Field(default=6, ge=1, le=12)
    mode: Literal["all", "verses", "hadith"] = "all"


def create_app(db_path=None, auto_import=True):
    @asynccontextmanager
    async def lifespan(app):
        target = db_path or os.environ.get("AYAT_DB_PATH", str(PROJECT / "backend/.runtime/atlas.sqlite3"))
        app.state.store = GraphStore(target)
        app.state.graphdb = GraphDBClient.from_env()
        app.state.import_status = "existing" if app.state.store.stats()["verses"] else "empty"
        corpus_file = Path(os.environ.get("AYAT_CORPUS_PATH", str(PROJECT / "data/corpus.json")))
        relation_file = Path(os.environ.get("AYAT_RELATIONS_PATH", str(PROJECT / "data/relations.json")))
        if auto_import and app.state.import_status == "empty" and corpus_file.exists() and relation_file.exists():
            app.state.store.ingest(json.loads(corpus_file.read_text()), json.loads(relation_file.read_text()))
            app.state.import_status = "imported"
        yield

    app = FastAPI(title="Âyet Atlası Araştırma API", version="1.0.0", lifespan=lifespan,
                  description="Kaynaklı ayet ve hadis grafı. GraphDB yalnız yapılandırıldığında kullanılır.")
    origins = [o.strip() for o in os.environ.get("AYAT_CORS_ORIGINS", "http://127.0.0.1:8080,http://localhost:8080").split(",") if o.strip()]
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"],
                       allow_headers=["Authorization", "Content-Type"], allow_credentials=False)

    def authorize(authorization: str | None = Header(default=None)):
        expected = os.environ.get("AYAT_API_TOKEN")
        if expected:
            supplied = (authorization or "").removeprefix("Bearer ")
            if not secrets.compare_digest(expected, supplied):
                raise HTTPException(401, "Geçerli API erişim anahtarı gerekli.")

    def storage(name="sqlite"):
        if name == "sqlite":
            return app.state.store
        if app.state.graphdb is None:
            raise HTTPException(503, "GraphDB yapılandırılmadı. SQLite grafı kullanılabilir.")
        return app.state.graphdb

    def invoke(fn, *args, **kwargs):
        try:
            return fn(*args, **kwargs)
        except ValueError as error:
            raise HTTPException(422, str(error)) from error
        except (OSError, TimeoutError) as error:
            raise HTTPException(502, "Graf sunucusuna erişilemedi; kayıtlı kaynaklar değiştirilmedi.") from error

    @app.get("/health")
    def health(check_graphdb: bool = False):
        graphdb = {"configured": app.state.graphdb is not None, "reachable": None,
                   "checked": False}
        if check_graphdb and app.state.graphdb is not None:
            graphdb["checked"] = True
            try:
                graphdb["reachable"] = app.state.graphdb.ping()
            except Exception:
                graphdb["reachable"] = False
        return {"ok": True, "version": "1.0.0", "readOnlyApi": True,
                "sqlite": app.state.store.stats(), "graphdb": graphdb,
                "importStatus": app.state.import_status}

    @app.get("/api/research/search", dependencies=[Depends(authorize)])
    def search(q: str = Query(min_length=1, max_length=500), limit: int = Query(default=20, ge=1, le=100),
               storage_name: Literal["sqlite", "graphdb"] = "sqlite"):
        return {"query": q, "results": invoke(storage(storage_name).search, q, limit)}

    @app.get("/api/graph/neighbors/{node_id}", dependencies=[Depends(authorize)])
    def neighbors(node_id: str, include_candidates: bool = False, limit: int = Query(default=40, ge=1, le=200),
                  mode: Literal["all", "verses", "hadith"] = "all",
                  storage_name: Literal["sqlite", "graphdb"] = "sqlite"):
        return invoke(storage(storage_name).neighbors, node_id, include_candidates, limit, mode)

    @app.get("/api/graph/path", dependencies=[Depends(authorize)])
    def path(from_id: str, to_id: str, include_candidates: bool = False,
             max_depth: int = Query(default=6, ge=1, le=12),
             storage_name: Literal["sqlite", "graphdb"] = "sqlite"):
        return invoke(storage(storage_name).path, from_id, to_id, include_candidates, max_depth)

    @app.get("/api/graph/stats", dependencies=[Depends(authorize)])
    def stats(storage_name: Literal["sqlite", "graphdb"] = "sqlite"):
        return invoke(storage(storage_name).stats)

    @app.post("/api/graph/query", dependencies=[Depends(authorize)])
    def structured_query(query: GraphQuery):
        graph = storage(query.storage)
        if query.operation == "stats":
            return invoke(graph.stats)
        if query.operation == "search":
            return {"query": query.q, "results": invoke(graph.search, query.q, min(query.limit, 100))}
        if query.operation == "neighbors":
            return invoke(graph.neighbors, query.node_id, query.include_candidates, query.limit, query.mode)
        return invoke(graph.path, query.from_id, query.to_id, query.include_candidates, query.max_depth)

    return app


app = create_app()
