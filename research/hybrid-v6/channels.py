"""Multi-channel exact retrieval engine over all 6,236 Quran verses with 6 Anti-Noise layers.

Channels (all strictly leak-free; existing V5 edges are NEVER used as retrieval features):
  1. ar_char_tfidf   : Arabic normalized char n-gram (3-5) TF-IDF cosine (baseline)
  2. ar_morph_bm25   : QAC Content-ROOT + Content-LEMMA BM25 (stop-roots & function POS excluded)
  3. tr_bm25         : Turkish meal BM25 (auxiliary cross-lingual signal)
  4. dense_ar/tr     : Pluggable GPU (BAAI/bge-m3 via sentence-transformers) or CPU ONNX (fastembed)
                       encoded on same-surah context-enriched text
  5. ontology_struct : V3/V4 concepts/mentions IDF + QurAna pronoun/linguistic links + passage adjacency

Anti-Noise Candidate Selection:
  - Specialist-Channel Quota Union + RRF (prevents specialist #1-#4 hits from being diluted)
  - Multi-Signal Consensus Gate (flags single-signal flukes like 1:5 -> 88:25)
  - Adaptive Score Cutoff (floor + gap drop, bounded [min_k, max_k])
"""

from __future__ import annotations

import json
import math
import time
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Set, Tuple

import numpy as np

from lexical_numpy import CharTfidf
from normalize import VerseRecord, tokenize_turkish

try:
    from rank_bm25 import BM25Okapi
except ImportError:
    from lexical_numpy import BM25Okapi
try:
    from sklearn.feature_extraction.text import TfidfVectorizer
except ImportError:
    TfidfVectorizer = None


class RetrievalChannels:
    def __init__(
        self,
        verses: Sequence[VerseRecord],
        repo_root: Path,
        cache_dir: Path,
        corpus_hash: str,
        dense_backend: str = "fastembed",  # "sentence_transformers" (GPU BGE-M3) | "fastembed" (CPU ONNX) | "none"
        dense_model_name: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        use_context_window: bool = True,
    ) -> None:
        self.verses = list(verses)
        self.n = len(self.verses)
        self.id_to_idx: Dict[str, int] = {v.verse_id: v.index for v in self.verses}
        self.repo_root = repo_root
        self.cache_dir = cache_dir
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.corpus_hash = corpus_hash
        self.dense_backend = dense_backend
        self.dense_model_name = dense_model_name
        self.use_context_window = use_context_window
        self.timings: Dict[str, float] = {}

        self._build_ar_char_tfidf()
        self._build_ar_morph_bm25()
        self._build_tr_bm25()
        self._build_ontology_struct()
        self.dense_ar: Optional[np.ndarray] = None
        self.dense_tr: Optional[np.ndarray] = None
        if self.dense_backend != "none":
            self._build_dense_embeddings()

    def _build_ar_char_tfidf(self) -> None:
        t0 = time.perf_counter()
        texts = [v.arabic_norm for v in self.verses]
        if TfidfVectorizer is None:
            self.ar_char_scores = CharTfidf(texts, ngram_range=(3, 5)).cosine_to_all
        else:
            mat = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True).fit_transform(texts)
            self.ar_char_scores = lambda idx: mat[idx].dot(mat.T).toarray().ravel()
        self.timings["index_ar_char_tfidf_s"] = round(time.perf_counter() - t0, 3)

    def _build_ar_morph_bm25(self) -> None:
        t0 = time.perf_counter()
        self.morph_docs: List[List[str]] = []
        for v in self.verses:
            # Anti-noise layer #2: use filtered content roots & content lemmas
            toks = [f"R:{r}" for r in v.content_roots] + [f"L:{l}" for l in v.content_lemmas]
            self.morph_docs.append(toks if toks else ["__empty__"])
        self.morph_bm25 = BM25Okapi(self.morph_docs)
        self.timings["index_ar_morph_bm25_s"] = round(time.perf_counter() - t0, 3)

    def _build_tr_bm25(self) -> None:
        t0 = time.perf_counter()
        self.tr_docs: List[List[str]] = []
        for v in self.verses:
            toks = tokenize_turkish(v.translation_tr)
            self.tr_docs.append(toks if toks else ["__empty__"])
        self.tr_bm25 = BM25Okapi(self.tr_docs)
        self.timings["index_tr_bm25_s"] = round(time.perf_counter() - t0, 3)

    def _build_ontology_struct(self) -> None:
        """Build leak-free structural/ontological index from V3/V4 concepts, mentions & linguistic links."""
        t0 = time.perf_counter()
        ont_path = self.repo_root / "data" / "ontology.json"
        self.verse_concepts: List[Set[str]] = [set() for _ in range(self.n)]
        concept_df: Dict[str, int] = defaultdict(int)
        if ont_path.exists():
            with ont_path.open("r", encoding="utf-8") as f:
                ont = json.load(f)
            for m in ont.get("mentions", []):
                vid = m.get("verseId")
                cid = m.get("conceptId")
                if vid in self.id_to_idx and cid:
                    self.verse_concepts[self.id_to_idx[vid]].add(cid)
            for c in ont.get("claims", []):
                vid = c.get("verseId")
                if vid not in self.id_to_idx:
                    continue
                idx = self.id_to_idx[vid]
                for field in ("subjectConceptId", "objectConceptId", "predicateId"):
                    val = c.get(field)
                    if val:
                        self.verse_concepts[idx].add(f"cl:{val}")
            for s in self.verse_concepts:
                for cid in s:
                    concept_df[cid] += 1
        self.concept_idf: Dict[str, float] = {
            cid: math.log((self.n + 1) / (df + 1)) + 1.0 for cid, df in concept_df.items()
        }
        self.concept_to_verses: Dict[str, List[int]] = defaultdict(list)
        self.verse_concept_weight: np.ndarray = np.zeros(self.n, dtype=np.float32)
        for idx, s in enumerate(self.verse_concepts):
            w_sum = 0.0
            for cid in s:
                self.concept_to_verses[cid].append(idx)
                w_sum += self.concept_idf.get(cid, 1.0)
            self.verse_concept_weight[idx] = w_sum

        self.ling_neighbors: Dict[int, Dict[int, float]] = defaultdict(dict)
        ll_path = self.repo_root / "data" / "linguistic-links.json"
        if ll_path.exists():
            with ll_path.open("r", encoding="utf-8") as f:
                ll = json.load(f)
            for rel in ll.get("relations", []):
                fv = rel.get("fromVerseId")
                tv = rel.get("toVerseId")
                if fv in self.id_to_idx and tv in self.id_to_idx and fv != tv:
                    fi, ti = self.id_to_idx[fv], self.id_to_idx[tv]
                    rtype = rel.get("type", "")
                    w = 2.0 if rtype == "pronoun_reference" else 0.75
                    self.ling_neighbors[fi][ti] = max(self.ling_neighbors[fi].get(ti, 0.0), w)
                    self.ling_neighbors[ti][fi] = max(self.ling_neighbors[ti].get(fi, 0.0), w)

        self.timings["index_ontology_struct_s"] = round(time.perf_counter() - t0, 3)

    def _build_dense_embeddings(self) -> None:
        t0 = time.perf_counter()
        safe_model = self.dense_model_name.replace("/", "__")
        ctx_tag = "ctx" if self.use_context_window else "raw"
        cache_file = self.cache_dir / f"dense_{self.dense_backend}_{safe_model}_{ctx_tag}_{self.corpus_hash[:12]}.npz"
        if cache_file.exists():
            data = np.load(cache_file)
            self.dense_ar = data["ar"]
            self.dense_tr = data["tr"]
            self.timings["index_dense_cache_hit_s"] = round(time.perf_counter() - t0, 3)
            return

        ar_texts = [v.context_ar if self.use_context_window else v.arabic_search_raw for v in self.verses]
        tr_texts = [v.context_tr if self.use_context_window else v.translation_tr for v in self.verses]

        if self.dense_backend == "sentence_transformers":
            import torch
            from sentence_transformers import SentenceTransformer

            device = "cuda" if torch.cuda.is_available() else "cpu"
            model_kwargs = {"torch_dtype": torch.float16} if device == "cuda" else {}
            model = SentenceTransformer(
                self.dense_model_name,
                device=device,
                trust_remote_code=False,
                model_kwargs=model_kwargs,
            )
            ar_vecs = model.encode(
                ar_texts, batch_size=64, normalize_embeddings=True, show_progress_bar=True
            ).astype(np.float32)
            tr_vecs = model.encode(
                tr_texts, batch_size=64, normalize_embeddings=True, show_progress_bar=True
            ).astype(np.float32)
        elif self.dense_backend == "fastembed":
            from fastembed import TextEmbedding

            model = TextEmbedding(model_name=self.dense_model_name, threads=4)
            ar_vecs = np.array(list(model.embed(ar_texts, batch_size=64)), dtype=np.float32)
            tr_vecs = np.array(list(model.embed(tr_texts, batch_size=64)), dtype=np.float32)
            ar_vecs /= np.linalg.norm(ar_vecs, axis=1, keepdims=True) + 1e-12
            tr_vecs /= np.linalg.norm(tr_vecs, axis=1, keepdims=True) + 1e-12
        else:
            raise ValueError(f"Unsupported dense_backend: {self.dense_backend}")

        np.savez_compressed(cache_file, ar=ar_vecs, tr=tr_vecs)
        self.dense_ar = ar_vecs
        self.dense_tr = tr_vecs
        self.timings["index_dense_encode_s"] = round(time.perf_counter() - t0, 3)

    def score_all_targets(self, query_idx: int) -> Dict[str, np.ndarray]:
        """Score ALL 6,236 verses for a given query verse (self masked to -inf)."""
        scores: Dict[str, np.ndarray] = {}

        s_char = np.asarray(self.ar_char_scores(query_idx)).astype(np.float32)
        s_char[query_idx] = -np.inf
        scores["ar_char_tfidf"] = s_char

        s_morph = np.asarray(self.morph_bm25.get_scores(self.morph_docs[query_idx]), dtype=np.float32)
        s_morph[query_idx] = -np.inf
        scores["ar_morph_bm25"] = s_morph

        s_tr = np.asarray(self.tr_bm25.get_scores(self.tr_docs[query_idx]), dtype=np.float32)
        s_tr[query_idx] = -np.inf
        scores["tr_bm25"] = s_tr

        if self.dense_ar is not None and self.dense_tr is not None:
            s_dar = (self.dense_ar @ self.dense_ar[query_idx]).astype(np.float32)
            s_dar[query_idx] = -np.inf
            scores["dense_ar"] = s_dar

            s_dtr = (self.dense_tr @ self.dense_tr[query_idx]).astype(np.float32)
            s_dtr[query_idx] = -np.inf
            scores["dense_tr"] = s_dtr

        s_ont = np.zeros(self.n, dtype=np.float32)
        q_concepts = self.verse_concepts[query_idx]
        if q_concepts:
            q_norm = float(self.verse_concept_weight[query_idx])
            inter_weights: Dict[int, float] = defaultdict(float)
            for cid in q_concepts:
                w = self.concept_idf.get(cid, 1.0)
                for j in self.concept_to_verses.get(cid, ()):
                    if j != query_idx:
                        inter_weights[j] += w
            for j, num in inter_weights.items():
                denom = q_norm + float(self.verse_concept_weight[j]) - num
                if denom > 0:
                    s_ont[j] += float(num / denom)

        for nb_idx, w in self.ling_neighbors.get(query_idx, {}).items():
            s_ont[nb_idx] += float(w)

        qv = self.verses[query_idx]
        for offset in (-2, -1, 1, 2):
            j = query_idx + offset
            if 0 <= j < self.n and self.verses[j].surah == qv.surah:
                s_ont[j] += 1.5 if abs(offset) == 1 else 0.6

        s_ont[query_idx] = -np.inf
        scores["ontology_struct"] = s_ont

        return scores


def rrf_fuse(
    channel_scores: Dict[str, np.ndarray],
    channel_weights: Optional[Dict[str, float]] = None,
    k: int = 60,
    top_n_per_channel: Optional[int] = None,
) -> Tuple[np.ndarray, Dict[str, np.ndarray]]:
    """Reciprocal Rank Fusion across channels."""
    n = len(next(iter(channel_scores.values())))
    fused = np.zeros(n, dtype=np.float32)
    ranks_by_channel: Dict[str, np.ndarray] = {}
    weights = channel_weights or {ch: 1.0 for ch in channel_scores}

    for ch, sc in channel_scores.items():
        w = weights.get(ch, 1.0)
        order = np.argsort(-sc, kind="mergesort")
        ranks = np.empty(n, dtype=np.int32)
        ranks[order] = np.arange(1, n + 1, dtype=np.int32)
        ranks_by_channel[ch] = ranks
        if w <= 0:
            continue

        if top_n_per_channel is not None:
            active = order[:top_n_per_channel]
            valid = active[sc[active] > 0] if ch in ("ar_char_tfidf", "ar_morph_bm25", "tr_bm25", "ontology_struct") else active[np.isfinite(sc[active])]
            fused[valid] += w / (k + ranks[valid])
        else:
            valid = np.where(np.isfinite(sc) & (sc > -1e9))[0]
            if ch in ("ar_char_tfidf", "ar_morph_bm25", "tr_bm25", "ontology_struct"):
                valid = valid[sc[valid] > 0]
            fused[valid] += w / (k + ranks[valid])

    return fused, ranks_by_channel


def specialist_quota_union(
    query_idx: int,
    channel_scores: Dict[str, np.ndarray],
    rrf_scores: np.ndarray,
    quotas: Optional[Dict[str, int]] = None,
    rrf_quota: int = 60,
    max_pool: int = 120,
) -> List[int]:
    """Build candidate pool via guaranteed specialist quotas + RRF fill (prevents specialist dilution)."""
    default_quotas = {
        "ontology_struct": 25,
        "ar_morph_bm25": 40,
        "dense_ar": 30,
        "dense_tr": 20,
        "ar_char_tfidf": 20,
    }
    q_map = quotas or default_quotas
    pool: List[int] = []
    seen: Set[int] = {query_idx}

    # 1. Specialist quotas first (only positive-scoring items for sparse channels)
    for ch, limit in q_map.items():
        if ch not in channel_scores or limit <= 0:
            continue
        sc = channel_scores[ch]
        order = np.argsort(-sc, kind="mergesort")
        added = 0
        for idx in order:
            ii = int(idx)
            if ii in seen:
                continue
            if not np.isfinite(sc[ii]):
                continue
            if ch in ("ar_char_tfidf", "ar_morph_bm25", "tr_bm25", "ontology_struct") and sc[ii] <= 0:
                break
            pool.append(ii)
            seen.add(ii)
            added += 1
            if added >= limit:
                break

    # 2. Fill remaining slots up to max_pool with top RRF (never evicting specialist hits)
    rrf_order = np.argsort(-rrf_scores, kind="mergesort")
    added_rrf = 0
    for idx in rrf_order:
        if len(pool) >= max_pool or added_rrf >= rrf_quota:
            break
        ii = int(idx)
        if ii in seen or not np.isfinite(rrf_scores[ii]) or rrf_scores[ii] <= 0:
            continue
        pool.append(ii)
        seen.add(ii)
        added_rrf += 1

    # Preserve all items in pool (<= max_pool) and order by best RRF score for clean tie-breaking
    pool.sort(key=lambda ii: -float(rrf_scores[ii]))
    return pool


def count_supporting_signals(
    target_idx: int,
    channel_ranks: Dict[str, np.ndarray],
    channel_scores: Dict[str, np.ndarray],
    shared_content_roots: Sequence[str],
) -> Tuple[int, List[str]]:
    """Anti-noise layer #3: Multi-Signal Consensus Gate.

    Counts independent supporting signals so a single-model fluke cannot dominate priority queue.
    """
    signals: List[str] = []
    if len(shared_content_roots) >= 1 and channel_ranks.get("ar_morph_bm25") is not None:
        if int(channel_ranks["ar_morph_bm25"][target_idx]) <= 150:
            signals.append("content_morph")
    if "ar_char_tfidf" in channel_ranks and int(channel_ranks["ar_char_tfidf"][target_idx]) <= 100 and float(channel_scores["ar_char_tfidf"][target_idx]) > 0.08:
        signals.append("ar_char")
    if "ontology_struct" in channel_ranks and int(channel_ranks["ontology_struct"][target_idx]) <= 50 and float(channel_scores["ontology_struct"][target_idx]) > 0.15:
        signals.append("ontology_struct")
    if "dense_ar" in channel_ranks and int(channel_ranks["dense_ar"][target_idx]) <= 80:
        signals.append("dense_ar")
    if "dense_tr" in channel_ranks and int(channel_ranks["dense_tr"][target_idx]) <= 80:
        signals.append("dense_tr")
    if "tr_bm25" in channel_ranks and int(channel_ranks["tr_bm25"][target_idx]) <= 80 and float(channel_scores["tr_bm25"][target_idx]) > 0:
        signals.append("tr_bm25")
    return len(signals), signals


def adaptive_rerank_cutoff(
    scored_items: Sequence[Tuple[str, float, int]],  # (target_vid, ce_score, support_count)
    min_k: int = 5,
    max_k: int = 25,
    min_support: int = 2,
    score_floor: float = -3.0,
    max_drop_from_top: float = 5.0,
) -> Set[str]:
    """Anti-noise layer #4: Adaptive cutoff with multi-signal gate + floor + relative margin.

    Returns the set of target_verse_ids promoted to tier2_priority.
    """
    if not scored_items:
        return set()
    # Filter to multi-signal-supported items first
    supported = [(vid, sc, sup) for (vid, sc, sup) in scored_items if sup >= min_support]
    if not supported:
        # Fallback: take top min_k by score if verse is ultra-short with few signals
        return {vid for vid, _, _ in scored_items[:min_k]}

    top_sc = supported[0][1]
    selected: List[str] = []
    for vid, sc, _ in supported:
        if len(selected) >= max_k:
            break
        if len(selected) >= min_k:
            if sc < score_floor:
                break
            if (top_sc - sc) > max_drop_from_top:
                break
        selected.append(vid)
    return set(selected)
