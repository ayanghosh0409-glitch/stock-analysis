#!/usr/bin/env python3
"""Check data/stocks.json before a bot commit is allowed to go live.

A push to main redeploys the site at once, so this runs between the refresh and the commit and stops a bad file.
It checks the file on its own (shape, plausible numbers, no duplicates) and, with --against, against the version
already on main (no stock lost or added, no price or market cap that jumped without being accepted).

    python scripts/check_data.py --against HEAD [--accept SYMBOL,SYMBOL]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "stocks.json"
MAX_MOVE = 0.25  # the same limit the refresh job holds back at


def stocks_of(data: dict) -> list[dict]:
    return [s for sec in data.get("sectors", []) for s in sec.get("stocks", [])]


def check_shape(data: dict) -> list[str]:
    """Problems in the file taken on its own."""
    problems: list[str] = []
    stocks = stocks_of(data)
    if not stocks:
        return ["the file holds no stocks"]
    seen: set[str] = set()
    for s in stocks:
        sym = s.get("symbol")
        if not isinstance(sym, str) or not sym:
            problems.append(f"a stock has no symbol: {s.get('name')!r}")
            continue
        if sym in seen:
            problems.append(f"{sym}: listed twice")
        seen.add(sym)
        for key in ("price", "high52", "low52", "marketCap"):
            v = s.get(key)
            if not isinstance(v, (int, float)) or isinstance(v, bool) or not v > 0:
                problems.append(f"{sym}: {key} is {v!r}, not a positive number")
        price, hi, lo = s.get("price"), s.get("high52"), s.get("low52")
        if all(isinstance(x, (int, float)) and x > 0 for x in (price, hi, lo)):
            if hi < price * 0.999 or lo > price * 1.001:
                problems.append(f"{sym}: price {price} is outside its 52-week range {lo} to {hi}")
        pe = s.get("pe")
        if pe is not None and (not isinstance(pe, (int, float)) or isinstance(pe, bool)):
            problems.append(f"{sym}: pe is {pe!r}")
    return problems


def check_against(old: dict, new: dict, accepted: set[str]) -> list[str]:
    """Problems in the change from the version already live."""
    problems: list[str] = []
    before = {s["symbol"]: s for s in stocks_of(old) if "symbol" in s}
    after = {s["symbol"]: s for s in stocks_of(new) if "symbol" in s}
    for sym in sorted(set(before) - set(after)):
        problems.append(f"{sym}: removed from the file")
    for sym in sorted(set(after) - set(before)):
        problems.append(f"{sym}: added to the file by the refresh")
    for sym in sorted(set(before) & set(after)):
        if sym.upper() in accepted:
            continue
        for key in ("price", "marketCap"):
            a, b = before[sym].get(key), after[sym].get(key)
            if isinstance(a, (int, float)) and isinstance(b, (int, float)) and a > 0 and abs(b / a - 1) > MAX_MOVE:
                problems.append(f"{sym}: {key} moved {a} -> {b}, more than {int(MAX_MOVE * 100)}%")
    return problems


def committed_version(ref: str) -> dict:
    text = subprocess.run(["git", "show", f"{ref}:data/stocks.json"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return json.loads(text)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--against", help="a git ref whose data/stocks.json to compare with, e.g. HEAD")
    ap.add_argument("--accept", default="", help="comma-separated symbols whose big move has been checked")
    opts = ap.parse_args(argv)
    accepted = {x.strip().upper() for x in opts.accept.split(",") if x.strip()}
    new = json.loads(DATA.read_text(encoding="utf-8"))
    problems = check_shape(new)
    if opts.against:
        problems += check_against(committed_version(opts.against), new, accepted)
    if problems:
        print("data/stocks.json failed its checks and will not be committed:")
        print("\n".join(f"- {p}" for p in problems))
        return 1
    print(f"data/stocks.json passed its checks ({len(stocks_of(new))} stocks).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
