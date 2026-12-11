"""Explicit local ingestion CLI. No remote HTTP ingestion endpoint is exposed."""
import argparse
import json
import os
from pathlib import Path

from .graphdb import GraphDBClient
from .store import GraphStore


def main():
    project = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Âyet Atlası kaynak grafını aktar")
    parser.add_argument("--corpus", type=Path, default=project / "data/corpus.json")
    parser.add_argument("--relations", type=Path, default=project / "data/relations.json")
    parser.add_argument("--storage", choices=["sqlite", "graphdb"], default="sqlite")
    parser.add_argument("--db", type=Path, default=Path(os.environ.get("AYAT_DB_PATH", str(project / "backend/.runtime/atlas.sqlite3"))))
    args = parser.parse_args()
    corpus, relations = json.loads(args.corpus.read_text()), json.loads(args.relations.read_text())
    if args.storage == "graphdb":
        store = GraphDBClient.from_env()
        if store is None:
            parser.error("GRAPHDB_URL ve GRAPHDB_REPOSITORY gerekli.")
    else:
        store = GraphStore(args.db)
    result = store.ingest(corpus, relations)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
