"""Tests for the safeguards around the weekly refresh. Run: python -m unittest discover -s scripts -p "test_refresh_market_data.py"."""
import unittest

import check_data
import refresh_market_data as r


def stock(sym, price=100.0, hi=120.0, lo=80.0, cap=1000):
    return {"symbol": sym, "name": sym, "price": price, "high52": hi, "low52": lo, "marketCap": cap, "pe": 20.0}


def dataset(*stocks):
    return {"sectors": [{"name": "A", "stocks": list(stocks)}]}


class BigMove(unittest.TestCase):
    def test_small_moves_pass(self):
        self.assertFalse(r.is_big_move(100, 110))
        self.assertFalse(r.is_big_move(100, 80))

    def test_big_moves_either_way_are_caught(self):
        self.assertTrue(r.is_big_move(1782.0, 950.5))  # roughly halved: a split or a bad value
        self.assertTrue(r.is_big_move(100, 130))

    def test_exactly_the_limit_passes(self):
        self.assertFalse(r.is_big_move(100, 125))

    def test_no_old_price_is_not_a_move(self):
        self.assertFalse(r.is_big_move(0, 50))


class EnoughRefreshed(unittest.TestCase):
    def test_threshold(self):
        self.assertTrue(r.enough_refreshed(50, 62))
        self.assertFalse(r.enough_refreshed(1, 62))  # the old rule passed with a single ticker
        self.assertTrue(r.enough_refreshed(8, 10))
        self.assertFalse(r.enough_refreshed(7, 10))

    def test_empty_list_is_not_safe(self):
        self.assertFalse(r.enough_refreshed(0, 0))


class Accept(unittest.TestCase):
    def test_parses_and_uppercases(self):
        self.assertEqual(r.parse_accept("tcs, infy", {"TCS", "INFY", "ITC"}), {"TCS", "INFY"})

    def test_empty_is_nothing(self):
        self.assertEqual(r.parse_accept("", {"TCS"}), set())

    def test_unknown_symbol_is_an_error(self):
        with self.assertRaises(SystemExit):
            r.parse_accept("TCS,NOPE", {"TCS"})


class Shape(unittest.TestCase):
    def test_good_file(self):
        self.assertEqual(check_data.check_shape(dataset(stock("A"), stock("B"))), [])

    def test_empty_file(self):
        self.assertEqual(check_data.check_shape({"sectors": []}), ["the file holds no stocks"])

    def test_duplicate_symbol(self):
        self.assertTrue(any("twice" in p for p in check_data.check_shape(dataset(stock("A"), stock("A")))))

    def test_bad_numbers(self):
        p = check_data.check_shape(dataset(stock("A", price=0), stock("B", cap=None)))
        self.assertTrue(any("A: price" in x for x in p))
        self.assertTrue(any("B: marketCap" in x for x in p))

    def test_price_outside_range(self):
        p = check_data.check_shape(dataset(stock("A", price=200.0, hi=120.0)))
        self.assertTrue(any("52-week range" in x for x in p))


class Against(unittest.TestCase):
    def test_no_change_passes(self):
        d = dataset(stock("A"))
        self.assertEqual(check_data.check_against(d, d, set()), [])

    def test_lost_and_added_stocks(self):
        p = check_data.check_against(dataset(stock("A")), dataset(stock("B")), set())
        self.assertIn("A: removed from the file", p)
        self.assertIn("B: added to the file by the refresh", p)

    def test_big_jump_fails_unless_accepted(self):
        old, new = dataset(stock("A", price=100)), dataset(stock("A", price=50, hi=120, lo=40))
        self.assertTrue(check_data.check_against(old, new, set()))
        self.assertEqual(check_data.check_against(old, new, {"A"}), [])


if __name__ == "__main__":
    unittest.main()
