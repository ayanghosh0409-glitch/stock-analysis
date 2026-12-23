#!/usr/bin/env python3
"""Weekly market-data refresh for data/stocks.json.

Updates only what moves daily: price, 52-week high/low, market cap and P/E.
Fundamentals (revenue, profit, ROE, ROCE, 5-year history) are NOT touched here;
they change when companies report results and are refreshed separately.

Market cap and P/E are rescaled by the price change (shares and earnings are
unchanged until the next results), so they stay on the same basis as the
fundamentals already in the file. Every symbol is handled on its own: if
anything fails, the old values are kept and the failure is listed in the report.

Safeguards, because a push to main goes live on the site without anyone looking:
- A price that moved more than 25% since the last refresh (a split, a demerger or a bad value) is HELD: the old values are
  kept and the stock is listed in the report. After checking it is real, pass its symbol with --accept to let it through.
- If fewer than 80% of the stocks could be refreshed, nothing is written and the job fails, so a half-working Yahoo
  never puts a mostly stale file live.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "stocks.json"
REPORT = ROOT / "data" / "refresh-report.md"

# Yahoo tickers to try, in order, where the default (<SYMBOL>.NS, or .BO for BSE codes) is wrong.
OVERRIDES: dict[str, list[str]] = {
    "LTM": ["LTM.NS", "LTIM.NS"],
    "504093": ["PANAENERG.BO"],  # Panasonic Energy India
    "504176": ["HIGHENE.BO"],  # High Energy Batteries (India)
}
MOVE_FLAG = 0.25  # hold back weekly price moves bigger than this until someone accepts them
MIN_REFRESHED = 0.8  # fail the job (and write nothing) if fewer than this share of the stocks refreshed
STALE_DAYS = 7  # skip a ticker whose last price is older than this


def candidates(symbol: str) -> list[str]:
    if symbol in OVERRIDES:
        return OVERRIDES[symbol]
    return [f"{symbol}.BO"] if symbol.isdigit() else [f"{symbol}.NS"]


def is_big_move(old: float, new: float, limit: float = MOVE_FLAG) -> bool:
    """True when the price moved by more than `limit` either way, e.g. after a split or a bad value."""
    if not old or old <= 0:
        return False
    return abs(new / old - 1) > limit


def enough_refreshed(updated: int, total: int, minimum: float = MIN_REFRESHED) -> bool:
    """True when enough stocks refreshed for the new file to be safe to publish."""
    return total > 0 and updated / total >= minimum


def parse_accept(raw: str, known: set[str]) -> set[str]:
    """The symbols someone has checked and wants let through. An unknown symbol is an error, so a typo cannot pass silently."""
    wanted = {x.strip().upper() for x in raw.replace(";", ",").split(",") if x.strip()}
    unknown = wanted - {k.upper() for k in known}
    if unknown:
        raise SystemExit(f"--accept names symbols that are not on the list: {', '.join(sorted(unknown))}")
    return wanted


def fetch(tickers: list[str]) -> dict[str, "pd.DataFrame"]:
    import yfinance as yf  # imported here so the checks above can be tested without the network libraries

    raw = yf.download(
        tickers, period="1y", interval="1d", auto_adjust=False,
        group_by="ticker", threads=True, progress=False,
    )
    out: dict[str, pd.DataFrame] = {}
    for t in tickers:
        try:
            df = raw[t] if len(tickers) > 1 else raw
            df = df.dropna(subset=["Close"])
            if len(df):
                out[t] = df
        except (KeyError, TypeError):
            pass
    return out


def main(argv: list[str] | None = None) -> int:
    args = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    args.add_argument("--accept", default="", help="comma-separated symbols whose big price move has been checked and may be written")
    opts = args.parse_args(argv)
    data = json.loads(DATA.read_text(encoding="utf-8"))
    stocks = [s for sec in data["sectors"] for s in sec["stocks"]]
    accepted = parse_accept(opts.accept, {s["symbol"] for s in stocks})
    wanted = sorted({t for s in stocks for t in candidates(s["symbol"])})
    frames = fetch(wanted)

    today = dt.date.today()
    updated, failed, held, accepted_moves = [], [], [], []
    for s in stocks:
        sym = s["symbol"]
        df = next((frames[t] for t in candidates(sym) if t in frames), None)
        if df is None:
            failed.append((sym, "no data returned"))
            continue
        last_day = df.index[-1].date()
        if (today - last_day).days > STALE_DAYS:
            failed.append((sym, f"last price is from {last_day}"))
            continue
        price = round(float(df["Close"].iloc[-1]), 2)
        hi, lo = round(float(df["High"].max()), 2), round(float(df["Low"].min()), 2)
        if not (price > 0 and hi >= price * 0.999 and lo <= price * 1.001):
            failed.append((sym, f"implausible values price={price} hi={hi} lo={lo}"))
            continue
        old = float(s["price"])
        ratio = price / old if old else 1.0
        if is_big_move(old, price):
            if sym.upper() not in accepted:
                held.append((sym, old, price))
                continue
            accepted_moves.append((sym, old, price))
        s["price"], s["high52"], s["low52"] = price, hi, lo
        s["marketCap"] = round(s["marketCap"] * ratio)
        if s.get("pe") is not None:
            s["pe"] = round(s["pe"] * ratio, 1)
        updated.append(sym)

    safe = enough_refreshed(len(updated), len(stocks))
    if safe:
        # asOf stays as the day of the last refresh for older readers; the page shows pricesAsOf.
        data["asOf"] = data["pricesAsOf"] = today.isoformat()
        DATA.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    pct = int(MOVE_FLAG * 100)
    lines = [f"# Market data refresh {today}", "",
             f"Updated {len(updated)} of {len(stocks)} stocks.", ""]
    if not safe:
        lines += [f"## NOT PUBLISHED: only {len(updated)} of {len(stocks)} stocks refreshed (at least {int(MIN_REFRESHED*100)}% needed)",
                  "", "data/stocks.json was left as it was. Check Yahoo Finance and the failures below, then run the job again.", ""]
    if failed:
        lines += ["## Kept previous values (failed)", ""] + [f"- {a}: {b}" for a, b in failed] + [""]
    if held:
        lines += [f"## Held back: moved more than {pct}% since the last refresh (check, then re-run with --accept SYMBOL)", ""]
        lines += [f"- {a}: {o} -> {n}" for a, o, n in held] + [""]
    if accepted_moves:
        lines += [f"## Moved more than {pct}% and accepted by hand", ""]
        lines += [f"- {a}: {o} -> {n}" for a, o, n in accepted_moves] + [""]
    REPORT.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    # Fail when too few stocks refreshed, so the commit step never runs on a half-working Yahoo.
    return 0 if safe else 1


if __name__ == "__main__":
    sys.exit(main())
