"""Integrity checks for small pilot ranking archives and separate editorial counts."""
import csv
import hashlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from verify_batch import verify, QUEUES, CHANNELS

ROOT = Path("work/hybrid-v6")


class BatchTests(unittest.TestCase):
    def test_corrupt_or_wrong_size_archive_fails(self):
        corpus = Path("data/corpus.json").read_bytes()
        with tempfile.TemporaryDirectory() as td:
            p = Path(td)/"batch.zip"
            with ZipFile(p,"w") as z:
                z.writestr("test.json", "{}")
            with self.assertRaisesRegex(ValueError,"digest"):
                verify(p,"wrong",["1:1"],corpus,{})
            with self.assertRaisesRegex(ValueError,"count"):
                verify(p,hashlib.sha256(p.read_bytes()).hexdigest(),["1:1","1:2"],corpus,{})

    def test_pilot_ranks(self):
        s = json.loads((ROOT/"checkpoint.json").read_bytes())
        for ref, original in zip(s["verifiedPilotRanks"], [s["candidateQueue"],s["prefetch"]],strict=True):
            raw = Path(ref["path"]).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),ref["rankSha256"])
            rows = list(csv.DictReader(io.StringIO(raw.decode()),delimiter="\t"))
            self.assertEqual(len(rows),ref["candidates"])
            self.assertEqual({r["query"] for r in rows},{q["query"] for q in original["queries"]})
            for q in original["queries"]:
                batch = [r for r in rows if r["query"]==q["query"]]
                for k in QUEUES:
                    self.assertEqual([r["target"] for r in batch if r["queue"]==k],q[k].split())
                for key in CHANNELS:
                    ranks = {int(r[key]) for r in batch}
                    self.assertEqual(len(ranks),len(batch))
                    self.assertTrue(set(range(1,31))<=ranks)
                for i,r in enumerate(batch,1):
                    self.assertEqual(int(r["position"]),i)
                    self.assertAlmostEqual(float(r["rrf"]),sum(1/(60+int(r[k])) for k in CHANNELS))

    def test_decision_counts_match_actual_directions(self):
        s = json.loads((ROOT/"checkpoint.json").read_bytes())
        resolved = {}
        for entry in s["decisionBatches"]:
            review = json.loads(Path(entry["path"]).read_bytes())
            for r in review["pairs"]:
                if r["decision"].startswith("hold_"):
                    continue
                # Historical reject_candidate is a finalized semantic-candidate rejection.
                # Preserve the immutable review record; normalize only for ledger counts.
                decision = {"reject_candidate": "reject_semantic"}.get(r["decision"], r["decision"])
                self.assertIn(decision,("retain_canonical","accept_for_pilot","reject_semantic"))
                for a,b in r["discoveryDirections"]:
                    self.assertNotIn((a,b),resolved)
                    resolved[a,b] = decision
        batches = [(s["candidateQueue"],s["completed"]),(s["prefetch"],s["prefetch"])]
        batches.extend((b,b) for b in s.get("additionalBatches",[]))
        for block,summary in batches:
            dirs={(r["query"],t) for r in block["queries"] for k in QUEUES for t in r[k].split()}
            ds=[resolved[p] for p in dirs if p in resolved]
            self.assertEqual(summary["reviewed"],len(ds))
            self.assertEqual(summary["pending"],len(dirs)-len(ds))
            self.assertEqual(summary["retained"],ds.count("retain_canonical"))
            self.assertEqual(summary["accepted"],len(ds)-ds.count("reject_semantic"))
            self.assertEqual(summary["rejected"],ds.count("reject_semantic"))
        self.assertEqual(s["totalsIncludingPrefetch"]["final_reviewed"],len(resolved))
        self.assertEqual(s["totalsIncludingPrefetch"]["retained"],sum(x=="retain_canonical" for x in resolved.values()))


if __name__=="__main__":
    unittest.main()
