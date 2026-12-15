"""H01 observational audit; no changes to inference or prior coverage."""
import json
from pathlib import Path
from transformers import AutoTokenizer
from run import norm, windows
vs=json.loads(Path("data/corpus.json").read_bytes())["verses"]
assert len(vs)==6236
ar=[norm(v["arabic"]) for v in vs]
base=ar[0]
ar=[s[len(base):].strip() if v["surah"]!=1 and v["ayah"]==1 and s.startswith(base+" ") else s for s,v in zip(ar,vs)]
tr=[v["translation"].replace("İ","i").replace("I","ı").lower() for v in vs]
report=[]
for name,revision,limit,channels in [
    ("BAAI/bge-m3","5617a9f61b028005a4858fdac845db406aefb181",448,[("ar",ar),("tr",tr)]),
    ("BAAI/bge-reranker-v2-m3","953dc6f6f85a1b2dbfca4c34a2796e7dde08d41e",220,[("ar",ar)])]:
    tok=AutoTokenizer.from_pretrained(name,revision=revision,trust_remote_code=False)
    for lang,texts in channels:
        failures=[]; long_count=0; max_tokens=0; max_window=0
        for v,s in zip(vs,texts):
            ids=tok.encode(s,add_special_tokens=False,truncation=False,verbose=False)
            max_tokens=max(max_tokens,len(ids))
            expected=[ids] if len(ids)<=limit else [ids[i:i+limit] for i in range(0,len(ids),limit-64)]
            long_count+=len(expected)>1
            actual=[tok.encode(w,add_special_tokens=False,truncation=False,verbose=False) for w in windows(tok,s,limit)]
            max_window=max(max_window,max(map(len,actual)))
            if actual!=expected or any(len(x)>limit for x in actual):
                failures.append(v["id"])
        specials=tok.num_special_tokens_to_add(pair=limit==220)
        report.append(dict(model=name,revision=revision,language=lang,verses=len(vs),longVerses=long_count,maxTokens=max_tokens,maxRetokenizedWindow=max_window,windowLimit=limit,specialTokens=specials,within512=(max_window*(2 if limit==220 else 1)+specials<=512),roundTripMismatches=len(failures),mismatchExamples=failures[:20]))
print("H01_REAL_TOKENIZER_AUDIT "+json.dumps(report,ensure_ascii=False),flush=True)
assert all(x["roundTripMismatches"]==0 and x["within512"] for x in report),"H01 audit found decode/re-encode or length discrepancies; discovery remains candidate-only"
