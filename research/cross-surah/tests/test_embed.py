"""python3 -m unittest discover research/cross-surah/tests (needs no model file)"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import load_verses  # noqa: E402
from embed import OPENING, own_words, plain_arabic, texts  # noqa: E402


class TextTest(unittest.TestCase):
    def test_everyday_spelling(self):
        verses = load_verses()
        for verse, words in (("2:3", "ويقيمون الصلاة"), ("2:2", "ذلك الكتاب"), ("2:5", "أولئك على هدى"), ("2:275", "الربا"), ("40:39", "الآخرة")):
            self.assertIn(words, plain_arabic(verses[verse]["arabic"]))

    def test_opening_basmala_is_left_out_except_where_it_is_the_verse(self):
        verses = load_verses()
        self.assertTrue(plain_arabic(verses["4:1"]["arabic"]).startswith(OPENING))
        self.assertTrue(own_words(verses["4:1"]).startswith("يا أيها الناس"))
        self.assertEqual(own_words(verses["1:1"]), OPENING.strip())
        self.assertIn(OPENING.strip(), own_words(verses["27:30"]))

    def test_every_verse_has_text_and_no_sign_is_left(self):
        for name, rows in texts().items():
            self.assertTrue(all(r.strip() for r in rows), name)
        self.assertFalse([t for t in texts()["arabic"] if any(not ("\u0621" <= c <= "\u064a" or c == " ") for c in t)])


if __name__ == "__main__":
    unittest.main()
