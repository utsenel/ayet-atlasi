"""Fail-closed preflight of non-active V5 draft; not a V5 compiler substitute."""
import json
import unittest
from pathlib import Path

class DraftChecks(unittest.TestCase):
    def test_draft_uses_real_arabic_and_existing_canonical_endpoint(self):
        corpus=json.loads(Path("data/corpus.json").read_text(encoding="utf-8"))
        graph=json.loads(Path("data/meaning-graph.json").read_text(encoding="utf-8"))
        draft=json.loads(Path("work/hybrid-v6/surah-001/draft-6-45-seed.json").read_text(encoding="utf-8"))
        vs={v["id"]:v["arabic"] for v in corpus["verses"]}
        ps={p["id"]:p for p in graph["propositions"]}
        self.assertEqual(len(vs),6236)
        new=draft["propositions"][0]
        self.assertNotIn(new["id"],ps)
        self.assertIn(new["patternAr"],vs[new["verseId"]])
        self.assertTrue(set(new["contextVerseIds"])<=set(vs))
        rel=draft["relations"][0]
        old=ps[rel["from"]]
        self.assertEqual(old["verseId"],"1:2")
        self.assertIn(old["evidence"]["text"],vs[old["verseId"]])
        self.assertEqual(rel["to"],new["id"])
        self.assertIn(rel["familyId"],old["familyIds"])
        self.assertIn(rel["familyId"],new["familyIds"])
        self.assertEqual(rel["evidenceStatus"],"editorial_reasoned")
        self.assertNotEqual(old["verseId"],new["verseId"])
        # The checked-in snapshot predates the canonical edge. After npm test
        # the rebuilt graph must have exactly the reconciled edge, never our draft.
        ledger=json.loads(Path("work/hybrid-v6/checkpoint.json").read_text(encoding="utf-8"))
        audit=ledger["snapshotReconciliation"]
        self.assertTrue(audit["draftBlockedByCanonicalPair"])
        self.assertEqual(ledger["pendingDraft"]["status"],
                         "superseded_blocked_by_existing_canonical_pair_do_not_stage")
        edges=[r for r in graph["relations"] if {r["fromVerseId"],r["toVerseId"]}=={"1:2","6:45"}]
        if graph["metadata"]["contentHash"]==audit["checkedInContentHash"]:
            self.assertEqual(edges,[])
        else:
            expected=next(r for r in audit["canonicalRelations"] if r["pair"]==["1:2","6:45"])
            self.assertEqual(len(edges),1)
            self.assertEqual([edges[0]["fromVerseId"],edges[0]["toVerseId"]],expected["pair"])
            for key in ("id","from","to","type"):
                self.assertEqual(edges[0][key],expected[key])
        self.assertFalse(any(r["id"]==rel["id"] for r in graph["relations"]))


class CheckpointLedgerChecks(unittest.TestCase):
    """The durable pilot ledger must never silently lose a candidate or promote a note."""
    @classmethod
    def setUpClass(cls):
        root=Path("work/hybrid-v6")
        cls.state=json.loads((root/"checkpoint.json").read_text(encoding="utf-8"))
        cls.verses={v["id"]:v["arabic"] for v in json.loads(Path("data/corpus.json").read_text(encoding="utf-8"))["verses"]}

    def test_discovery_queues_match_corpus_and_totals(self):
        s=self.state
        self.assertEqual(len(self.verses),6236)
        seen=set()
        batches = [(s["candidateQueue"],s["completed"]),(s["prefetch"],s["prefetch"])]
        batches.extend((b,b) for b in s.get("additionalBatches",[]))
        for block,summary in batches:
            total=0
            for query in block["queries"]:
                q=query["query"]
                self.assertIn(q,self.verses)
                self.assertNotIn(q,seen)
                seen.add(q)
                targets=[t for k in ("required","priority","deferred") for t in query[k].split()]
                self.assertNotIn(q,targets)
                self.assertEqual(len(targets),len(set(targets)))
                self.assertTrue(set(targets)<=self.verses.keys())
                total+=len(targets)
            self.assertEqual(total,summary["candidates"])
            self.assertEqual(len(block["queries"]),summary["verses_scanned"])
            self.assertEqual(summary["comparisons"],summary["verses_scanned"]*(len(self.verses)-1))
        totals=s["totalsIncludingPrefetch"]
        self.assertEqual(totals["verses_scanned"],len(seen))
        self.assertEqual(totals["comparisons"],len(seen)*(len(self.verses)-1))
        self.assertEqual(totals["candidates"],sum(b["candidates"] for _,b in batches))
        for field in ("accepted","rejected","pending","retained"):
            self.assertEqual(totals[field],sum(b[field] for _,b in batches))
        self.assertEqual(totals["accepted"]+totals["rejected"]+totals["pending"],totals["candidates"])
        self.assertEqual(totals["final_reviewed"],totals["accepted"]+totals["rejected"])

    def test_first_and_second_pass_pair_evidence_and_uniqueness(self):
        s=self.state
        pair=lambda a,b:tuple(sorted((a,b)))
        original={pair(q["query"],t) for q in s["candidateQueue"]["queries"] for k in ("required","priority","deferred") for t in q[k].split()}
        first=set()
        for note in s["first_pass"]["notes"]:
            a,b=note["from"],note["to"]
            k=pair(a,b)
            self.assertIn(k,original)
            self.assertNotIn(k,first)
            first.add(k)
            self.assertEqual(len(note["ar"]),2)
            for vid,span in zip((a,b),note["ar"]):
                self.assertTrue(span)
                self.assertIn(span,self.verses[vid])
            for context in note.get("contextArabic",[]):
                self.assertEqual(context["ar"],self.verses[context["id"]])
        second=set()
        for note in s["second_pass"]["notes"]:
            k=pair(*note["pair"])
            self.assertIn(k,first)
            self.assertNotIn(k,second)
            self.assertTrue(note["review"].strip())
            second.add(k)
        self.assertEqual(len(first),s["first_pass"]["coverage"]["unique_pair_notes"])
        self.assertLessEqual(len(second),len(first))
        self.assertLessEqual(s["first_pass"]["coverage"]["final_decisions"],len(second))

    def test_required_overlay_never_loses_original_targets(self):
        s=self.state
        q={a["query"]:a for a in s["candidateQueue"]["queries"]}
        required={(a["query"],t) for a in q.values() for t in a["required"].split()}
        for item in s["sourceOverlay"]["requiredAdditions"]:
            a,b=item["query"],item["target"]
            self.assertIn(b,[t for k in ("required","priority","deferred") for t in q[a][k].split()])
            required.add((a,b))
        self.assertEqual(len(required),s["sourceOverlay"]["effectiveFatihaRequired"])
        self.assertEqual(len({tuple(sorted(p)) for p in required}),s["first_pass"]["coverage"]["required_unique_pairs"])

if __name__=="__main__": unittest.main()
