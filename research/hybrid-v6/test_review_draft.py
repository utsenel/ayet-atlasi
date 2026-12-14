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
        self.assertFalse(any({r["fromVerseId"],r["toVerseId"]}=={"1:2","6:45"} for r in graph["relations"]),
                         "Previously integrated pair; reconcile before staging this draft")
        self.assertFalse(any(r["id"]==rel["id"] for r in graph["relations"]))

if __name__=="__main__": unittest.main()
