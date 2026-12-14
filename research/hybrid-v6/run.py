"""V6-H discovery phase. Creates resumable candidate queues, not accepted edges."""
import argparse, hashlib, json, os, re, unicodedata
from collections import defaultdict
from pathlib import Path
import numpy as np
import torch
from sklearn.feature_extraction.text import TfidfVectorizer
from sentence_transformers import SentenceTransformer, CrossEncoder
from huggingface_hub import HfApi
from source_refs import load_source_references, pending_queries

def sha(b): return hashlib.sha256(b).hexdigest()
def norm(s):
    s=unicodedata.normalize("NFKD",s)
    s="".join(c for c in s if unicodedata.category(c)[0]!="M" and c!="ـ")
    return re.sub(r"\s+"," ",s.translate(str.maketrans("ٱأإآى","ااااي"))).strip()
def role_key(p):
    # Missing roles are valid in the V5 schema, and must not create shared null-role candidates.
    predicate=p.get("predicate") or {}
    actor=p.get("actor") or {}
    return (predicate.get("id"),actor.get("id"))

def order(v,q): return [int(i) for i in np.argsort(-v,kind="stable") if int(i)!=q]
def rrf(orders,n):
    v=np.zeros(n)
    for o in orders:
        for k,i in enumerate(o,1): v[i]+=1/(60+k)
    return v
def windows(tok,s,limit):
    ids=tok.encode(s,add_special_tokens=False,truncation=False,verbose=False)
    return [s] if len(ids)<=limit else [tok.decode(ids[i:i+limit],skip_special_tokens=True) for i in range(0,len(ids),limit-64)]
def index(model,texts,key,cache,batch):
    p=cache/(key+".npz")
    if p.exists():
        with np.load(p,allow_pickle=False) as z:
            v,o=z["vectors"],z["owners"]
        if v.ndim==2 and len(v)==len(o) and np.array_equal(np.unique(o),np.arange(len(texts))) and np.isfinite(v).all(): return v,o
    chunks=[]; owners=[]
    for i,s in enumerate(texts):
        w=windows(model.tokenizer,s,448); chunks.extend(w); owners.extend([i]*len(w))
    v=model.encode(chunks,batch_size=batch,normalize_embeddings=True,show_progress_bar=True,convert_to_numpy=True).astype(np.float32)
    o=np.asarray(owners)
    assert np.isfinite(v).all()
    cache.mkdir(parents=True,exist_ok=True)
    t=p.with_suffix(".tmp.npz"); np.savez_compressed(t,vectors=v,owners=o)
    # Keep this cache bounded; never store model weights in it.
    if sum(x.stat().st_size for x in cache.glob("*.npz") if x!=t and x!=p)+t.stat().st_size <= 128*1024*1024:
        t.replace(p)
    else:
        t.unlink()
        print("Embedding cache limit reached; continuing without saving this index",flush=True)
    return v,o
def dense(ix,q,n):
    v,o=ix; s=(v[o==q]@v.T).max(axis=0)
    result=np.full(n,-np.inf); np.maximum.at(result,o,s)
    assert np.isfinite(result).all()
    return result
def save(p,d):
    p.parent.mkdir(parents=True,exist_ok=True)
    t=p.with_suffix(".tmp"); t.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding="utf-8"); t.replace(p)

def validate_checkpoint(d,fp,qid,n,ids,required):
    assert d["fingerprint"]==fp and d["query"]==qid and d["targets_compared"]==n-1
    rows=d["candidates"]; targets=[r["target"] for r in rows]
    assert len(targets)==len(set(targets)) and qid not in targets and set(targets)<=set(ids)
    assert all(r["status"]=="candidate_only" and r["queue"] in {"required","priority","deferred"} for r in rows)
    assert {r["target"] for r in rows if r["queue"]=="required"}==required
    assert all(np.isfinite(r["rrf"]) and np.isfinite(r["cross_encoder_score"]) for r in rows)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--surah",type=int,required=True); p.add_argument("--start",type=int,default=1); p.add_argument("--end",type=int)
    p.add_argument("--batch",type=int,default=8); p.add_argument("--cache",type=Path,default=Path(".hybrid-cache")); p.add_argument("--out",type=Path,default=Path("hybrid-results"))
    p.add_argument("--embedding-revision"); p.add_argument("--reranker-revision")
    a=p.parse_args()
    if not 1<=a.surah<=114 or a.start<1 or a.batch<1: p.error("invalid range")
    torch.set_num_threads(min(4,os.cpu_count() or 1))
    raw=Path("data/corpus.json").read_bytes(); graphraw=Path("data/meaning-graph.json").read_bytes()
    vs=json.loads(raw)["verses"]; g=json.loads(graphraw); ids=[v["id"] for v in vs]; lookup={v:i for i,v in enumerate(ids)}; n=len(ids)
    assert n==6236 and len(lookup)==n and len({v["surah"] for v in vs})==114
    qs=[i for i,v in enumerate(vs) if v["surah"]==a.surah and v["ayah"]>=a.start and (a.end is None or v["ayah"]<=a.end)]
    assert qs
    ar=[norm(v["arabic"]) for v in vs]; basmala=ar[lookup["1:1"]]
    for i,v in enumerate(vs):
        if v["surah"]!=1 and v["ayah"]==1 and ar[i].startswith(basmala+" "): ar[i]=ar[i][len(basmala):].strip()
    tr=[v["translation"].replace("İ","i").replace("I","ı").lower() for v in vs]
    assert all(ar) and all(tr)
    known=defaultdict(set); sources=defaultdict(set); roles=defaultdict(set); verse_roles=defaultdict(set)
    for r in g["relations"]:
        x,y=r["fromVerseId"],r["toVerseId"]; known[x].add(y); known[y].add(x)
        if r.get("evidenceStatus")=="source_attributed": sources[x].add(y); sources[y].add(x)
    for x in g["propositions"]:
        key=role_key(x)
        if all(key): roles[key].add(x["verseId"]); verse_roles[x["verseId"]].add(key)
    source_raw=Path(__file__).with_name("source-references.json").read_bytes()
    source_links,source_evidence=load_source_references(source_raw,ids)
    def known_ids(qid): return {v for v in known[qid] if v in lookup and v!=qid}
    def required_ids(qid): return known_ids(qid)|source_links[qid]
    api=HfApi(); eid="BAAI/bge-m3"; rid="BAAI/bge-reranker-v2-m3"
    er=a.embedding_revision or api.model_info(eid).sha; rr=a.reranker_revision or api.model_info(rid).sha
    config={"corpus":sha(raw),"graph":sha(graphraw),"embedding":eid,"embedding_revision":er,"reranker":rid,"reranker_revision":rr,"normalization":"v6h-ar-tr-v1","script":sha(Path(__file__).read_bytes()),"source_registry":sha(source_raw),"source_helper":sha(Path(__file__).with_name("source_refs.py").read_bytes())}
    fp=sha(json.dumps(config,sort_keys=True).encode())
    folder=a.out/f"surah-{a.surah:03d}"/fp[:16]
    path_for=lambda q:folder/(ids[q].replace(":","-")+".json")
    todo=pending_queries(qs,path_for,lambda q,d:validate_checkpoint(d,fp,ids[q],n,ids,required_ids(ids[q])))
    if not todo:
        print("All checkpoints verified; no model initialization",flush=True); return
    A=TfidfVectorizer(analyzer="char_wb",ngram_range=(2,5),min_df=2,sublinear_tf=True).fit_transform(ar)
    T=TfidfVectorizer(analyzer="char_wb",ngram_range=(3,5),min_df=2,sublinear_tf=True).fit_transform(tr)
    model=SentenceTransformer(eid,revision=er,device="cpu",trust_remote_code=False); model.max_seq_length=512
    key=sha(json.dumps([config["corpus"],er,config["normalization"],config["script"]]).encode())
    ai=index(model,ar,key+"-ar",a.cache,a.batch); ti=index(model,tr,key+"-tr",a.cache,a.batch)
    del model
    rerank=CrossEncoder(rid,revision=rr,device="cpu",max_length=512,trust_remote_code=False)
    for q in todo:
        qid=ids[q]; path=path_for(q)
        scores=[(A[q]@A.T).toarray().ravel(),(T[q]@T.T).toarray().ravel(),dense(ai,q,n),dense(ti,q,n)]
        orders=[order(s,q) for s in scores]; f=rrf(orders,n); hybrid=order(f,q)
        pure=set(hybrid[:100]); pure.update(i for o in orders for i in o[:30])
        known_positive={lookup[v] for v in known_ids(qid)}
        required={lookup[v] for v in required_ids(qid)}
        role={lookup[v] for k in verse_roles[qid] for v in roles[k] if v in lookup and v!=qid}
        pool=sorted(pure|required|role,key=lambda i:(-f[i],i)); cross={}
        qw=windows(rerank.tokenizer,ar[q],220)
        for j in range(0,len(pool),16):
            pairs=[]; target=[]
            for i in pool[j:j+16]:
                for x in qw:
                    for y in windows(rerank.tokenizer,ar[i],220): pairs.append((x,y)); target.append(i)
            vals=np.asarray(rerank.predict(pairs,batch_size=a.batch,show_progress_bar=False)).reshape(-1)
            assert len(vals)==len(target) and np.isfinite(vals).all()
            for i,v in zip(target,vals): cross[i]=max(cross.get(i,-np.inf),float(v))
        ranked=sorted(pool,key=lambda i:(-cross[i],-f[i],i))
        priority=set(ranked[:30])|set(hybrid[:20])
        maps=[{i:k for k,i in enumerate(o,1)} for o in orders]
        rows=[{"target":ids[i],"status":"candidate_only","queue":"required" if i in required else "priority" if i in priority else "deferred","known_graph":i in known_positive,"known_source_attributed":ids[i] in sources[qid],"explicit_source_candidate":ids[i] in source_links[qid],"source_references":source_evidence[qid,ids[i]],"role_candidate":i in role,"pure_retrieval":i in pure,"rrf":float(f[i]),"ranks":dict(zip(["ar_lex","tr_lex","ar_dense","tr_dense"],[m[i] for m in maps])),"cross_encoder_score":cross[i],"target_ar":vs[i]["arabic"],"target_tr":vs[i]["translation"]} for i in ranked]
        metrics={}
        for k in (20,50,100,200):
            metrics[str(k)]={"lexical_hits":len(set(order(rrf(orders[:2],n),q)[:k])&known_positive),"dense_hits":len(set(order(rrf(orders[2:],n),q)[:k])&known_positive),"hybrid_hits":len(set(hybrid[:k])&known_positive)}
        save(path,{"query":qid,"query_ar":vs[q]["arabic"],"query_tr":vs[q]["translation"],"fingerprint":fp,"config":config,"targets_compared":n-1,"known_positive_count":len(known_positive),"required_count":len(required),"known_recall_counts":metrics,"candidates":rows,"limitations":["Discovery only; no LLM or tafsir validation.","Known graph is incomplete and not independent ground truth.","Proposition embedding and systematic tafsir cross-reference extraction pending; curated registry is candidate-only.","Cross-encoder only prioritizes; no accepted edges."]})
        print(qid,"targets",n-1,"candidates",len(rows),flush=True)
    print("Completed discovery:",len(qs),"queries,",len(qs)*(n-1),"comparisons",flush=True)
if __name__=="__main__": main()
