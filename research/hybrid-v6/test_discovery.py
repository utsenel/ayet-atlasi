"""Regression tests; no model download or network required."""
import unittest
import numpy as np
from run import role_key, order, rrf, dense, validate_checkpoint, windows

class DiscoveryTests(unittest.TestCase):
    def test_h01_long_text_windows_preserve_tail_and_overlap(self):
        class Tokenizer:
            def encode(self, text, **kw):
                self.assert_no_truncation = kw["truncation"] is False
                return [int(x) for x in text.split()]
            def decode(self, ids, **kw):
                return " ".join(map(str, ids))
        tok=Tokenizer()
        short="1 2 3"
        self.assertEqual(windows(tok,short,448),[short])
        text=" ".join(map(str,range(1200)))
        chunks=[list(map(int,x.split())) for x in windows(tok,text,448)]
        self.assertTrue(tok.assert_no_truncation)
        self.assertEqual(set().union(*map(set,chunks)),set(range(1200)))
        self.assertTrue(all(0<len(x)<=448 for x in chunks))
        self.assertTrue(all(len(set(a)&set(b))==min(64,len(b)) for a,b in zip(chunks,chunks[1:])))
        self.assertEqual(chunks[-1][-1],1199)
    def test_nullable_v5_roles(self):
        self.assertEqual(role_key({"predicate":{"id":"p"},"actor":None}),("p",None))
        self.assertEqual(role_key({"predicate":None}), (None,None))
        self.assertEqual(role_key({"predicate":{"id":"p"},"actor":{"id":"a"}}),("p","a"))
    def test_exact_segment_max(self):
        vectors=np.array([[1.,0.],[0.,1.],[0.,1.],[-1.,0.]])
        owners=np.array([0,0,1,2])
        np.testing.assert_allclose(dense((vectors,owners),0,3),[1.,1.,0.])
        self.assertEqual(order(np.array([1.,1.,0.]),0),[1,2])
    def test_rrf(self):
        scores=rrf([[1,2],[2,1]],3)
        self.assertAlmostEqual(scores[1],scores[2])
        self.assertEqual(scores[0],0.)
    def test_checkpoint_required_not_dropped(self):
        d={"fingerprint":"x","query":"1:1","targets_compared":2,"candidates":[{"target":"1:2","status":"candidate_only","queue":"required","rrf":0.1,"cross_encoder_score":-5.}]}
        validate_checkpoint(d,"x","1:1",3,["1:1","1:2","1:3"],{"1:2"})
        with self.assertRaises(AssertionError):
            validate_checkpoint(d,"x","1:1",3,["1:1","1:2","1:3"],{"1:2","1:3"})
        with self.assertRaises(AssertionError):
            validate_checkpoint(d,"different","1:1",3,["1:1","1:2","1:3"],{"1:2"})

if __name__=="__main__": unittest.main()
