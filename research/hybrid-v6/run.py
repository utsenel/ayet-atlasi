"""V6-H Hybrid Quran Retrieval & Part A Discovery CLI (GPU/CPU, SQLite-checkpointed, resumable).

Implements all 6 Anti-Noise layers:
  1. Same-surah passage context window for dense & cross-encoder
  2. QAC content-root & content-POS filter (stop-roots excluded)
  3. Specialist-channel quota union + RRF (prevents specialist dilution)
  4. Multi-Signal Consensus Gate (requires >=2 supporting signals for priority)
  5. Adaptive Rerank Cutoff (floor + margin drop, bounded [min_k, max_k])
  6. Protected Source Anchors separated from independent retrieval metrics

Profiles:
  --profile colab-gpu : BAAI/bge-m3 + BAAI/bge-reranker-v2-m3 via sentence-transformers (CUDA FP16)
  --profile local-cpu : fastembed ONNX MiniLM + BAAI/bge-reranker-v2-m3-int8 (4-CPU local testing)
"""

from __future__ import annotations

import argparse
import glob
import json
import sqlite3
import time
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Set, Tuple

import numpy as np

from channels import (
    RetrievalChannels,
    adaptive_rerank_cutoff,
    count_supporting_signals,
    rrf_fuse,
    specialist_quota_union,
)
from export_queue import export_surah_queue
from normalize import VerseRecord, load_corpus


def repo_root_from_script() -> Path:
    return Path(__file__).resolve().parents[2]


def init_db(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS runs (
            run_id TEXT PRIMARY KEY,
            surah INTEGER NOT NULL,
            corpus_hash TEXT NOT NULL,
            dense_model TEXT NOT NULL,
            reranker_model TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS verse_scans (
            surah INTEGER NOT NULL,
            query_verse_id TEXT NOT NULL,
            targets_scanned INTEGER NOT NULL,
            pool_size INTEGER NOT NULL,
            status TEXT NOT NULL,
            corpus_hash TEXT NOT NULL,
            PRIMARY KEY (surah, query_verse_id)
        );

        CREATE TABLE IF NOT EXISTS candidates (
            surah INTEGER NOT NULL,
            query_verse_id TEXT NOT NULL,
            target_verse_id TEXT NOT NULL,
            rrf_rank INTEGER NOT NULL,
            rrf_score REAL NOT NULL,
            rerank_score REAL,
            rerank_rank INTEGER,
            is_protected_anchor INTEGER NOT NULL DEFAULT 0,
            anchor_sources TEXT NOT NULL DEFAULT '[]',
            support_count INTEGER NOT NULL DEFAULT 0,
            support_signals_json TEXT NOT NULL DEFAULT '[]',
            channel_ranks_json TEXT NOT NULL,
            channel_scores_json TEXT NOT NULL,
            shared_roots_json TEXT NOT NULL,
            review_queue_tier TEXT NOT NULL DEFAULT 'tier3_deferred',
            PRIMARY KEY (surah, query_verse_id, target_verse_id)
        );
        """
    )
    # Lightweight schema migration if older state.sqlite3 exists
    cols = {r[1] for r in conn.execute("PRAGMA table_info(candidates)").fetchall()}
    if "support_count" not in cols:
        conn.execute("ALTER TABLE candidates ADD COLUMN support_count INTEGER NOT NULL DEFAULT 0")
    if "support_signals_json" not in cols:
        conn.execute("ALTER TABLE candidates ADD COLUMN support_signals_json TEXT NOT NULL DEFAULT '[]'")
    conn.commit()
    return conn


def load_reference_edges_and_anchors(
    repo_root: Path, surah: int
) -> Tuple[Set[Tuple[str, str]], Dict[Tuple[str, str], List[str]]]:
    """Load historical V5 meaning edges and verified tafsir anchors for a surah."""
    prefix = f"{surah}:"
    props: Dict[str, dict] = {}
    rels: List[dict] = []
    for sf in sorted(glob.glob(str(repo_root / "data" / "meaning-seeds" / "*.json"))):
        with open(sf, "r", encoding="utf-8") as f:
            d = json.load(f)
        for p in d.get("propositions", []):
            props[p["id"]] = p
        for r in d.get("relations", []):
            rels.append(r)

    v5_directed: Set[Tuple[str, str]] = set()
    anchors: Dict[Tuple[str, str], List[str]] = defaultdict(list)

    for r in rels:
        fp = props.get(r["from"])
        tp = props.get(r["to"])
        if not fp or not tp:
            continue
        fv, tv = fp["verseId"], tp["verseId"]
        if fv == tv:
            continue
        if fv.startswith(prefix):
            v5_directed.add((fv, tv))
            anchors[(fv, tv)].append(f"v5_edge:{r['type']}:{r['id']}")
        if tv.startswith(prefix):
            v5_directed.add((tv, fv))
            anchors[(tv, fv)].append(f"v5_edge_rev:{r['type']}:{r['id']}")

    dr_path = repo_root / "data" / "diyanet-relations-v2.json"
    if dr_path.exists():
        with dr_path.open("r", encoding="utf-8") as f:
            dr = json.load(f)
        for rel in dr.get("relations", []):
            fv, tv = rel.get("from", ""), rel.get("to", "")
            if fv == tv:
                continue
            if fv.startswith(prefix):
                anchors[(fv, tv)].append(f"diyanet_v2:{rel.get('id', '')}")
            if tv.startswith(prefix):
                anchors[(tv, fv)].append(f"diyanet_v2:{rel.get('id', '')}")

    ti_path = repo_root / "data" / "tafsir-insights-v4.json"
    if ti_path.exists():
        with ti_path.open("r", encoding="utf-8") as f:
            ti = json.load(f)
        for ins in ti.get("insights", []):
            fvs = ins.get("from", {}).get("verseIds", [])
            tvs = ins.get("to", {}).get("verseIds", [])
            for fv in fvs:
                for tv in tvs:
                    if fv == tv:
                        continue
                    if fv.startswith(prefix):
                        anchors[(fv, tv)].append(f"tafsir_v4:{ins.get('id', '')}")
                    if tv.startswith(prefix):
                        anchors[(tv, fv)].append(f"tafsir_v4:{ins.get('id', '')}")

    return v5_directed, anchors


def eval_ranked_lists(
    ranked_by_query: Dict[str, List[str]],
    positives: Set[Tuple[str, str]],
    ks: Sequence[int] = (20, 50, 100, 200),
) -> Dict[str, object]:
    total_dir = len(positives)
    undir_pos = {tuple(sorted(p)) for p in positives}
    total_undir = len(undir_pos)

    out: Dict[str, object] = {
        "reference_directed_count": total_dir,
        "reference_undirected_count": total_undir,
        "by_k": {},
    }
    rr_sum = 0.0
    for qv, tv in positives:
        lst = ranked_by_query.get(qv, [])
        try:
            rr_sum += 1.0 / (lst.index(tv) + 1)
        except ValueError:
            pass
    out["mrr"] = round(rr_sum / total_dir, 4) if total_dir else 0.0

    for k in ks:
        dir_hits = 0
        undir_hits = set()
        budget = 0
        for qv, lst in ranked_by_query.items():
            topk = lst[:k]
            budget += len(topk)
            topk_set = set(topk)
            for tv in topk_set:
                if (qv, tv) in positives:
                    dir_hits += 1
                    undir_hits.add(tuple(sorted((qv, tv))))
        out["by_k"][str(k)] = {
            "budget": budget,
            "directed_hits": dir_hits,
            "directed_recall": round(dir_hits / total_dir, 4) if total_dir else 0.0,
            "undirected_hits": len(undir_hits),
            "undirected_recall": round(len(undir_hits) / total_undir, 4) if total_undir else 0.0,
        }
    return out


class RerankerWrapper:
    """Unified wrapper for GPU (sentence-transformers CrossEncoder) or CPU ONNX (fastembed)."""

    def __init__(self, backend: str, model_name: str) -> None:
        self.backend = backend
        self.model_name = model_name
        if backend == "sentence_transformers":
            import torch
            from sentence_transformers import CrossEncoder

            device = "cuda" if torch.cuda.is_available() else "cpu"
            automodel_args = {"torch_dtype": torch.float16} if device == "cuda" else {}
            self.model = CrossEncoder(
                model_name,
                device=device,
                trust_remote_code=False,
                automodel_args=automodel_args,
            )
        elif backend == "fastembed":
            from fastembed.rerank.cross_encoder import TextCrossEncoder

            self.model = TextCrossEncoder(model_name=model_name, threads=4)
        else:
            raise ValueError(f"Unsupported reranker backend: {backend}")

    def score(self, query_text: str, doc_texts: List[str]) -> List[float]:
        if not doc_texts:
            return []
        if self.backend == "sentence_transformers":
            pairs = [(query_text, d) for d in doc_texts]
            scores = self.model.predict(pairs, batch_size=32, show_progress_bar=False)
            return [float(s) for s in scores]
        return [float(s) for s in self.model.rerank(query_text, doc_texts)]


def resolve_profile(profile: str) -> Tuple[str, str, str, str]:
    if profile == "colab-gpu":
        return (
            "sentence_transformers",
            "BAAI/bge-m3",
            "sentence_transformers",
            "BAAI/bge-reranker-v2-m3",
        )
    if profile == "local-cpu":
        return (
            "fastembed",
            "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
            "fastembed",
            "BAAI/bge-reranker-v2-m3-int8",
        )
    if profile == "lexical-only":
        return ("none", "disabled", "none", "disabled")
    raise ValueError(f"Unknown profile: {profile}")


def run_range(
    surah_start: int,
    surah_end: int,
    profile: str = "local-cpu",
    pool_k: int = 120,
    rerank_k: int = 80,
    min_priority_k: int = 5,
    max_priority_k: int = 25,
    min_support: int = 2,
    cache_dir: Optional[Path] = None,
    out_dir: Optional[Path] = None,
    enable_rerank: bool = True,
    resume: bool = True,
) -> List[dict]:
    root = repo_root_from_script()
    c_dir = cache_dir or (root / "research" / "hybrid-v6" / ".cache")
    o_dir = out_dir or (root / "work" / "hybrid-v6" / "queues")
    db_path = c_dir / "state.sqlite3"

    dense_backend, dense_model, rerank_backend, reranker_model = resolve_profile(profile)
    if not enable_rerank:
        rerank_backend = "none"

    verses, corpus_hash = load_corpus(root)
    channels = RetrievalChannels(
        verses=verses,
        repo_root=root,
        cache_dir=c_dir,
        corpus_hash=corpus_hash,
        dense_backend=dense_backend,
        dense_model_name=dense_model,
        use_context_window=True,
    )

    reranker: Optional[RerankerWrapper] = None
    if rerank_backend != "none":
        reranker = RerankerWrapper(rerank_backend, reranker_model)

    conn = init_db(db_path)

    # Downweight weak MiniLM dense_ar in local-cpu; full weight for BGE-M3 in colab-gpu
    is_bge_m3 = "bge-m3" in dense_model.lower()
    channel_weights = {
        "ar_char_tfidf": 1.0,
        "ar_morph_bm25": 1.35,
        "tr_bm25": 0.85,
        "dense_ar": 1.35 if is_bge_m3 else 0.35,
        "dense_tr": 1.0 if is_bge_m3 else 0.65,
        "ontology_struct": 1.25,
    }
    specialist_quotas = {
        "ontology_struct": 25,
        "ar_morph_bm25": 40,
        "dense_ar": 35 if is_bge_m3 else 15,
        "dense_tr": 20,
        "ar_char_tfidf": 20,
    }

    summaries: List[dict] = []

    for surah in range(surah_start, surah_end + 1):
        surah_verses = [v for v in verses if v.surah == surah]
        if not surah_verses:
            continue

        # Check if entire surah is already reranked when resuming
        if resume:
            done_cnt = conn.execute(
                "SELECT COUNT(*) FROM verse_scans WHERE surah = ? AND corpus_hash = ? AND status = ?",
                (surah, corpus_hash, "reranked" if reranker else "discovered"),
            ).fetchone()[0]
            if done_cnt == len(surah_verses):
                q_path = export_surah_queue(
                    conn, surah, verses, corpus_hash, o_dir, dense_model, reranker_model if reranker else "disabled"
                )
                print(f"[Surah {surah:03d}] Resumed (already complete: {done_cnt}/{len(surah_verses)}) -> {q_path}")
                summaries.append({"surah": surah, "resumed": True, "queue_path": str(q_path)})
                continue

        v5_positives, protected_anchors = load_reference_edges_and_anchors(root, surah)

        run_id = f"surah-{surah:03d}-{corpus_hash[:8]}"
        conn.execute(
            """
            INSERT OR REPLACE INTO runs(run_id, surah, corpus_hash, dense_model, reranker_model, created_at)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            """,
            (run_id, surah, corpus_hash, dense_model, reranker_model if reranker else "disabled"),
        )
        conn.commit()

        t_surah = time.perf_counter()
        ranked_quota_pool: Dict[str, List[str]] = {}
        ranked_rrf: Dict[str, List[str]] = {}
        ranked_rerank: Dict[str, List[str]] = {}
        total_comparisons = 0

        for qv in surah_verses:
            existing = conn.execute(
                "SELECT status FROM verse_scans WHERE surah = ? AND query_verse_id = ? AND corpus_hash = ?",
                (surah, qv.verse_id, corpus_hash),
            ).fetchone()
            target_status = "reranked" if reranker else "discovered"
            if resume and existing and existing[0] == target_status:
                total_comparisons += len(verses) - 1
                continue

            ch_scores = channels.score_all_targets(qv.index)
            finite_count = int(np.sum(np.isfinite(ch_scores["ar_char_tfidf"])))
            assert finite_count == len(verses) - 1
            total_comparisons += finite_count

            fused, ranks_by_ch = rrf_fuse(ch_scores, channel_weights=channel_weights, k=60, top_n_per_channel=250)
            fused[qv.index] = -np.inf

            # Anti-noise layer #3: Specialist-channel quota union + RRF
            indep_pool_indices = specialist_quota_union(
                qv.index, ch_scores, fused, quotas=specialist_quotas, rrf_quota=60, max_pool=pool_k
            )
            ranked_quota_pool[qv.verse_id] = [verses[i].verse_id for i in indep_pool_indices]
            rrf_order = np.argsort(-fused, kind="mergesort")[:200]
            ranked_rrf[qv.verse_id] = [verses[i].verse_id for i in rrf_order if i != qv.index]

            # Append protected anchors without polluting independent pool metrics
            full_pool = list(indep_pool_indices)
            pool_set = set(full_pool)
            for (a_q, a_t) in protected_anchors:
                if a_q == qv.verse_id:
                    ti = channels.id_to_idx.get(a_t)
                    if ti is not None and ti != qv.index and ti not in pool_set:
                        full_pool.append(ti)
                        pool_set.add(ti)

            q_content_roots = set(qv.content_roots)
            support_map: Dict[str, Tuple[int, List[str]]] = {}

            for rank_pos, ti in enumerate(full_pool, start=1):
                tv = verses[ti]
                ch_r = {ch: int(ranks_by_ch[ch][ti]) for ch in ranks_by_ch}
                ch_s = {ch: round(float(ch_scores[ch][ti]), 5) for ch in ch_scores}
                shared_cr = sorted(q_content_roots.intersection(tv.content_roots))
                sup_cnt, sup_sigs = count_supporting_signals(ti, ranks_by_ch, ch_scores, shared_cr)
                support_map[tv.verse_id] = (sup_cnt, sup_sigs)
                anc_list = protected_anchors.get((qv.verse_id, tv.verse_id), [])

                tier = "tier1_protected" if anc_list else (
                    "tier2_priority" if (rank_pos <= max_priority_k and sup_cnt >= min_support) else "tier3_deferred"
                )
                conn.execute(
                    """
                    INSERT OR REPLACE INTO candidates(
                        surah, query_verse_id, target_verse_id, rrf_rank, rrf_score,
                        is_protected_anchor, anchor_sources, support_count, support_signals_json,
                        channel_ranks_json, channel_scores_json, shared_roots_json, review_queue_tier
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        surah,
                        qv.verse_id,
                        tv.verse_id,
                        rank_pos,
                        float(fused[ti]),
                        1 if anc_list else 0,
                        json.dumps(anc_list, ensure_ascii=False),
                        sup_cnt,
                        json.dumps(sup_sigs),
                        json.dumps(ch_r),
                        json.dumps(ch_s),
                        json.dumps(shared_cr),
                        tier,
                    ),
                )

            # Rerank independent top rerank_k using context-enriched text
            if reranker is not None:
                indep_vids = [verses[i].verse_id for i in indep_pool_indices[:rerank_k]]
                q_text = f"{qv.context_ar}\n{qv.context_tr}"
                d_texts = [
                    f"{verses[channels.id_to_idx[tid]].context_ar}\n{verses[channels.id_to_idx[tid]].context_tr}"
                    for tid in indep_vids
                ]
                ce_scores = reranker.score(q_text, d_texts)
                paired = sorted(zip(indep_vids, ce_scores), key=lambda x: -x[1])
                ranked_rerank[qv.verse_id] = [tid for tid, _ in paired] + [
                    verses[i].verse_id for i in indep_pool_indices[rerank_k:]
                ]

                # Anti-noise layer #4 & #5: Multi-signal gate + Adaptive cutoff
                scored_for_cutoff = [
                    (tid, sc, support_map.get(tid, (0, []))[0]) for tid, sc in paired
                ]
                promoted_set = adaptive_rerank_cutoff(
                    scored_for_cutoff,
                    min_k=min_priority_k,
                    max_k=max_priority_k,
                    min_support=min_support,
                )

                for r_pos, (tid, r_sc) in enumerate(paired, start=1):
                    conn.execute(
                        """
                        UPDATE candidates
                        SET rerank_score = ?, rerank_rank = ?,
                            review_queue_tier = CASE
                                WHEN is_protected_anchor = 1 THEN 'tier1_protected'
                                WHEN ? = 1 THEN 'tier2_priority'
                                ELSE 'tier3_deferred'
                            END
                        WHERE surah = ? AND query_verse_id = ? AND target_verse_id = ?
                        """,
                        (float(r_sc), r_pos, 1 if tid in promoted_set else 0, surah, qv.verse_id, tid),
                    )

            conn.execute(
                """
                INSERT OR REPLACE INTO verse_scans(surah, query_verse_id, targets_scanned, pool_size, status, corpus_hash)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (surah, qv.verse_id, finite_count, len(full_pool), target_status, corpus_hash),
            )
            conn.commit()

        elapsed = round(time.perf_counter() - t_surah, 2)
        q_path = export_surah_queue(
            conn, surah, verses, corpus_hash, o_dir, dense_model, reranker_model if reranker else "disabled"
        )

        bench = {}
        if v5_positives and ranked_quota_pool:
            bench["quota_union_pool"] = eval_ranked_lists(ranked_quota_pool, v5_positives, (20, 50, 100, 120))
            bench["rrf_only"] = eval_ranked_lists(ranked_rrf, v5_positives, (20, 50, 100, 120))
            if ranked_rerank:
                bench["reranked_pool"] = eval_ranked_lists(ranked_rerank, v5_positives, (20, 50, 80, 120))

        summary = {
            "surah": surah,
            "verses": len(surah_verses),
            "comparisons": total_comparisons,
            "elapsed_s": elapsed,
            "queue_path": str(q_path),
            "benchmark": bench,
        }
        summaries.append(summary)
        print(f"[Surah {surah:03d}] {len(surah_verses)} verses | {total_comparisons:,} comparisons | {elapsed}s -> {q_path}")
        if bench:
            for m_name, b in bench.items():
                b20 = b["by_k"]["20"]
                b100 = b["by_k"]["100"]
                b120 = b["by_k"]["120"]
                tot = b["reference_directed_count"]
                print(
                    f"   {m_name:18s} | MRR={b['mrr']:.3f} | R@20={b20['directed_hits']}/{tot} ({b20['directed_recall']*100:5.1f}%) | "
                    f"R@100={b100['directed_hits']}/{tot} ({b100['directed_recall']*100:5.1f}%) | "
                    f"R@120={b120['directed_hits']}/{tot} ({b120['directed_recall']*100:5.1f}%)"
                )

    conn.close()
    return summaries


def main() -> None:
    parser = argparse.ArgumentParser(description="V6-H Part A Discovery & Review-Queue Generator")
    parser.add_argument("--surah-start", type=int, default=1)
    parser.add_argument("--surah-end", type=int, default=1)
    parser.add_argument("--profile", choices=["colab-gpu", "local-cpu", "lexical-only"], default="local-cpu")
    parser.add_argument("--pool-k", type=int, default=120)
    parser.add_argument("--rerank-k", type=int, default=80)
    parser.add_argument("--min-priority-k", type=int, default=5)
    parser.add_argument("--max-priority-k", type=int, default=25)
    parser.add_argument("--min-support", type=int, default=2)
    parser.add_argument("--cache-dir", type=Path, default=None)
    parser.add_argument("--out-dir", type=Path, default=None)
    parser.add_argument("--no-rerank", action="store_true")
    parser.add_argument("--no-resume", action="store_true")
    args = parser.parse_args()

    run_range(
        surah_start=args.surah_start,
        surah_end=args.surah_end,
        profile=args.profile,
        pool_k=args.pool_k,
        rerank_k=args.rerank_k,
        min_priority_k=args.min_priority_k,
        max_priority_k=args.max_priority_k,
        min_support=args.min_support,
        cache_dir=args.cache_dir,
        out_dir=args.out_dir,
        enable_rerank=not args.no_rerank,
        resume=not args.no_resume,
    )


if __name__ == "__main__":
    main()
