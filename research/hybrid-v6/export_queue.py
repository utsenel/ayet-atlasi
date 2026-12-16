"""Export clean, Antigravity-ready Part B Review Queues (surah-NNN.queue.json) from SQLite state.

Each exported queue contains:
  - Coverage verification (targets_scanned == 6235 per verse, corpus SHA-256, model provenance)
  - Per-verse original Arabic, Turkish translation, and same-surah passage context
  - Tier 1 (Protected Source Anchors) and Tier 2 (Multi-Signal Adaptive Priority Candidates)
  - Tier 3 deferred count (kept safely in SQLite for Pass 2, not bloating the Part B JSON)
  - Ready-to-fill Savci-Hakem decision schema (Kabul | Analitik | Ret | Beklemede)
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Dict, List, Sequence

from normalize import VerseRecord


def export_surah_queue(
    conn: sqlite3.Connection,
    surah: int,
    verses: Sequence[VerseRecord],
    corpus_hash: str,
    out_dir: Path,
    dense_model: str,
    reranker_model: str,
) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    by_id: Dict[str, VerseRecord] = {v.verse_id: v for v in verses}
    surah_verses = [v for v in verses if v.surah == surah]

    scans = {
        row[0]: {"targets_scanned": row[1], "pool_size": row[2], "status": row[3]}
        for row in conn.execute(
            "SELECT query_verse_id, targets_scanned, pool_size, status FROM verse_scans WHERE surah = ?",
            (surah,),
        ).fetchall()
    }

    verse_entries: List[dict] = []
    total_tier1 = 0
    total_tier2 = 0
    total_tier3 = 0
    total_comparisons = 0

    for qv in surah_verses:
        sc_meta = scans.get(qv.verse_id, {"targets_scanned": 0, "pool_size": 0, "status": "pending"})
        total_comparisons += int(sc_meta["targets_scanned"])

        rows = conn.execute(
            """
            SELECT target_verse_id, rrf_rank, rrf_score, rerank_score, rerank_rank,
                   is_protected_anchor, anchor_sources, support_count, support_signals_json,
                   channel_ranks_json, shared_roots_json, review_queue_tier
            FROM candidates
            WHERE surah = ? AND query_verse_id = ?
            ORDER BY
                CASE review_queue_tier
                    WHEN 'tier1_protected' THEN 1
                    WHEN 'tier2_priority' THEN 2
                    ELSE 3
                END,
                COALESCE(rerank_rank, 9999),
                rrf_rank
            """,
            (surah, qv.verse_id),
        ).fetchall()

        tier1: List[dict] = []
        tier2: List[dict] = []
        t3_count = 0

        for r in rows:
            (
                tv_id,
                rrf_rank,
                rrf_score,
                ce_score,
                ce_rank,
                is_anc,
                anc_json,
                sup_cnt,
                sup_sig_json,
                ch_r_json,
                sr_json,
                tier,
            ) = r
            if tier == "tier3_deferred":
                t3_count += 1
                continue

            tv = by_id[tv_id]
            item = {
                "targetVerseId": tv_id,
                "targetArabic": tv.arabic_original,
                "targetTranslationTr": tv.translation_tr,
                "targetContextAr": tv.context_ar,
                "sharedContentRoots": json.loads(sr_json),
                "supportCount": sup_cnt,
                "supportSignals": json.loads(sup_sig_json),
                "rrfRank": rrf_rank,
                "rerankRank": ce_rank,
                "rerankScore": round(ce_score, 4) if ce_score is not None else None,
                "isProtectedAnchor": bool(is_anc),
                "anchorSources": json.loads(anc_json),
                "channelRanks": json.loads(ch_r_json),
                "partBDecision": None,  # To be filled by Antigravity Savci-Hakem: Kabul | Analitik | Ret | Beklemede
            }
            if tier == "tier1_protected":
                tier1.append(item)
            else:
                tier2.append(item)

        total_tier1 += len(tier1)
        total_tier2 += len(tier2)
        total_tier3 += t3_count

        verse_entries.append(
            {
                "verseId": qv.verse_id,
                "arabic": qv.arabic_original,
                "translationTr": qv.translation_tr,
                "contextAr": qv.context_ar,
                "contentRoots": list(qv.content_roots),
                "targetsScanned": sc_meta["targets_scanned"],
                "scanStatus": sc_meta["status"],
                "tier1Protected": tier1,
                "tier2Priority": tier2,
                "tier3DeferredCount": t3_count,
            }
        )

    payload = {
        "schemaVersion": "v6h-queue-1.0",
        "surah": surah,
        "verseCount": len(surah_verses),
        "corpusSha256": corpus_hash,
        "totalDirectedComparisons": total_comparisons,
        "expectedDirectedComparisons": len(surah_verses) * (len(verses) - 1),
        "models": {
            "dense": dense_model,
            "reranker": reranker_model,
        },
        "antiNoiseLayers": [
            "same_surah_context_window",
            "qac_content_root_stop_filter",
            "specialist_channel_quota_union",
            "multi_signal_consensus_gate",
            "adaptive_rerank_cutoff",
            "protected_source_anchor_separation",
        ],
        "counts": {
            "tier1Protected": total_tier1,
            "tier2Priority": total_tier2,
            "tier3Deferred": total_tier3,
        },
        "verses": verse_entries,
    }

    out_path = out_dir / f"surah-{surah:03d}.queue.json"
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    return out_path
