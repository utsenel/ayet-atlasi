"""Regression tests; no model download or network required."""
import unittest
import numpy as np
from run import role_key, order, rrf, dense, validate_checkpoint

class DiscoveryTests(unittest.TestCase):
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
