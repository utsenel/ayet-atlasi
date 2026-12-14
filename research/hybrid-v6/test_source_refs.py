import copy, json, tempfile, unittest
from pathlib import Path
from source_refs import load_source_references, pending_queries

class SourceTests(unittest.TestCase):
    def setUp(self):
        self.raw=Path("research/hybrid-v6/source-references.json").read_bytes()
        self.ids={"1:1","1:3","2:163","55:1","55:2","59:22","59:23","59:24"}
    def test_real_registry_is_bidirectional_for_discovery_only(self):
        a,e=load_source_references(self.raw,self.ids)
        self.assertEqual(a["1:1"],{"1:3","2:163","55:1","59:22"})
        self.assertEqual(a["55:1"],{"1:1"})
        self.assertEqual(a["1:3"],{"1:1"})
        self.assertEqual(e["1:1","1:3"][0]["sourceVerse"],"1:3")
        self.assertEqual(e["1:1","55:1"][0]["sourceVerse"],"55:1")
        self.assertNotIn("55:2",a["1:1"])
        self.assertEqual(a["59:22"],{"1:1"})
        self.assertEqual(e["1:1","59:22"][0]["sourceVerse"],"59:22")
        self.assertNotIn("59:23",a["1:1"])
        self.assertNotIn("59:24",a["1:1"])
    def test_reject_unknown_or_unread_reference(self):
        for field,value in [("sourceVerse","9:999"),("access","portal_shell_only"),("url","https://example.com/"),("targetVerse","2:163")]:
            d=json.loads(self.raw); d["references"][0][field]=value
            with self.assertRaises(ValueError): load_source_references(json.dumps(d),self.ids)
    def test_resume_preflight_validates_and_skips(self):
        with tempfile.TemporaryDirectory() as folder:
            path=lambda q:Path(folder)/str(q)
            path(1).write_text('{"id":1}')
            visited=[]
            def validate(q,d):
                self.assertEqual(q,d["id"]); visited.append(q)
            self.assertEqual(pending_queries([1,2],path,validate),[2])
            self.assertEqual(visited,[1])
            path(2).write_text('{"id":2}')
            self.assertEqual(pending_queries([1,2],path,validate),[])
            path(2).write_text('{"id":99}')
            with self.assertRaises(AssertionError): pending_queries([1,2],path,validate)

if __name__=="__main__": unittest.main()
