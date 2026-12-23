# Stock Analysis

A personal, sector-wise stock screener. It gives a first-pass view of whether a stock deserves a closer look.

**Rule:** a stock is *considered* when its ROE is greater than the industry ROE **and** above a 15% minimum ROE. The
industry ROE is the median of the *other* profitable stocks listed in its sector (the stock itself and loss-making
companies are left out), or your own override. It is rated **Strong** when ROCE also beats the industry ROCE,
**Moderate** when only ROE passes, and **Skip** otherwise. Comparison is strict, so a stock exactly at the cut-off fails.
A stock within 2 points of its ROE cut-off is marked **Near cut-off**, because a small data change could flip it.

Each sector also gets a **Peer set** grade (Good, Fair or Weak) from how many profitable stocks it has, how many
loss-making ones were left out, and how widely ROE varies. The minimum ROE, the borderline band and the peer-set
thresholds are constants at the top of `src/lib/screen.ts`.

**Profit consistency** (the last four years of annual net profit, as Yahoo supplies them) is a *separate flag* and never
changes the verdict: Consistent (profit grew in at least 2 of 3 year-on-year steps, no loss year), Recovering, Mixed, Weak,
or Insufficient data.

**Recent searches:** clicking the search box lists the searches you made in the last 7 days (up to 8, newest first);
choosing one runs it. A search is saved when you press Enter, pick it from the list or leave the box. They are kept only
in your browser (`localStorage`), never sent anywhere, and can be cleared from the list. The limits are constants in
`src/lib/recent.ts`.

**Navigation:** a sidebar down the left (a slide-in menu on phones) lists the **Overview**, **All stocks** (every stock in one
table, a company in two sectors once) and **Sectors**, each with a count. Under them are the sectors you pinned (three at most;
until you pin one, the three listed sectors with the most stocks), the three most recently built from Yahoo, and an "All sectors"
link, so the sidebar is the same length however many sectors are built. Its filter box looks through every sector. Pins are kept
in your browser only (`src/lib/pins.ts`). Each page has its own address after a `#` (`#/`, `#/all`, `#/sectors`,
`#/sector/IT`), so a page can be linked to and the back button works; the address logic is in `src/lib/route.ts`. A link to a
sector a visitor built for their visit only stops working after they leave, and says so.

**Sectors page:** the one page that lists every sector. Each row shows the stock count, a bar of how many stocks are Strong,
Moderate, Near cut-off (a Skip that missed the ROE cut-off by 2 points or less) and Skip, the median ROE, the share that pass
(Strong plus Moderate) and the peer-set grade; a row opens that sector and a pin button puts it in the sidebar. A search box,
Listed / Built from Yahoo chips, a peer-set filter and a sort narrow the table, and it pages 10, 25 or 50 rows at a time. The
bar is told apart by fill and hatching as well as colour, and has a text alternative. The search, filters and paging logic is in
`src/lib/sectorsPage.ts`.

**Search:** the box at the top of every page (press `/` to jump to it) finds sectors and stocks on the site by name or ticker as
you type, and opening a result goes to that sector or stock. It matches spelling, not meaning, and covers only what is on the
page. When no stock fits, it offers a Yahoo Finance lookup. The matching is in `src/lib/siteSearch.ts`. The separate search
with recent searches above the stock table only filters that table.

**Watchlist and notifications:** the star beside a stock (in the stock table, its details panel and each search result; in the search
box Shift+Enter does the same for the highlighted stock) watches it, up to 30 stocks. The bell in the header opens a panel of
notifications, and its "Manage" view lists the watched stocks. A notification goes away when you open it; one you never open stays
for 24 hours (7 days for a merger or acquisition headline). Both are kept in your browser only (`localStorage`), through one small
module, `src/lib/browserStore.ts`, so a different browser or device has its own. **No alerts are made yet:** the price, ROE/ROCE and
merger alerts are added in later steps, and the Manage view says "Not switched on yet" beside each. The rules are in
`src/lib/watchlist.ts` and `src/lib/notifications.ts`.

**Sector page:** a sector's page has no charts. Four cards state the sector in words (stocks in it, the ROE benchmark, the ROCE benchmark
and how much to trust the peer set), with the benchmark workings and overrides folded under them. The stocks follow as one table in
groups (Strong, Moderate, Near cut-off, Skip, Not rated), each group headed by its count and what it means. Chips filter by group, a
menu filters by profit trend, another sorts inside the groups, and the table pages 25 rows at a time. Each row shows the ROE, how many
points it is above or short of the cut-off, the ROCE, three arrows for the latest year-on-year profit moves and the verdict, with a
watch star; a row opens the stock. The rules are in `src/lib/sectorPage.ts`.

**Overview:** a stat strip totals all sectors, then the sector builder, then every sector as a collapsible row: closed it shows
the sector's name and stock count; open it shows the sector benchmark (ROE cut-off, industry ROCE, peer-set grade), the screen
result (Strong, Moderate, Skip in a ring) and profit consistency (a segmented bar). The counting logic is in
`src/lib/overview.ts`.

**Sector pages** show headline numbers for the sector, the screen-result ring and consistency bar, the ROE vs ROCE chart, and a
collapsible panel with the benchmark workings and your overrides. The stock table sits below with its filters.

**Look and feel:** the site follows the website design board (US-22): warm paper as the page, ink text, one blue for links and
actions, DM Sans for text and Space Grotesk for headlines and big numbers. All colours are CSS tokens at the top of
`src/app/globals.css`, in a light theme and a dark theme derived from the same palette, checked for WCAG AA contrast. Verdicts
never rely on colour: Strong is a filled ink pill, Moderate an outlined pill, Near cut-off a dashed pill and Skip a pale pill, each
with its own shape (`Badges.tsx`, `GroupMark.tsx`). Both fonts are self-hosted through `@fontsource-variable`, so the page makes no
font requests to other sites. The logo is a fixed-colour blue tile (`LogoMark` in `Sidebar.tsx`, also the tab icon in `src/app/icon.svg`).
A sector page opens with a banner: a small picture, the breadcrumb, the name and a one-line description (`SectorBanner.tsx`,
`lib/sectorBanner.ts`). The sign-in page is a two-panel layout: an ink panel with the big logo and the three listed sectors with the most Strong
picks (worked out from the data at build time, `lib/signInHighlights.ts`), and a card with Continue with Google or Continue as a guest. The redesign ships in pull requests: the theme and shell on every page (merged), this logo and banner update,
then the Overview, then All stocks.

Screening aid only, not investment advice.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm test         # unit tests for the screening logic
```

## Data

- `data/stocks.json` holds 62 stocks across IT, Auto, Auto Components, Auto Batteries, Pharma and FMCG. **The source is Yahoo
  Finance**, the same as the company lookup, and ROE, ROCE and profit are worked out by the same code (`src/lib/yahoo.ts`).
  Two stocks are still on their earlier Screener.in figures, and say so in their data notes: Nestlé India (Yahoo has no ROCE and
  only three years of profit for it) and Gold Star Power (held back on purpose, see below).
- Revenue and profit are trailing twelve months, in ₹ crore. ROE and ROCE are fractions, worked out from the latest annual
  statements, so they can differ from Screener's by around 10%. Yahoo gives four annual years where Screener gave five.
- The industry benchmark is built from the stocks listed here, so it is only as good as the peer set. Check the Peer set
  grade for each sector (Auto Batteries is thin and has loss-making companies).

**Re-sourcing from Yahoo.** The workflow **Re-source stocks from Yahoo** (`.github/workflows/resource-yahoo.yml`, script
`scripts/resource-yahoo.ts`) fetches every listed stock for real and prints a before/after report in its run summary: ROE and ROCE
old and new, which verdicts change, which figures moved by more than 5 points, and which hand-written notes need a look. Run
by hand with **apply** ticked, it also writes the new figures into `data/stocks.json`. A stock keeps its old figures, and is
listed in the report, when Yahoo lacks a figure the screen needs, or when it is in `HOLD_BACK` in `src/lib/resource.ts` (remove
the entry to let Yahoo's figures in on the next run). Notes that only described the old Screener page were removed; the rest
are kept. `scripts/refresh_market_data.py` still refreshes price, 52-week range, market cap and P/E weekly.

## Look up a company that is not on the list

The Overview has a **Look up a company not on the list** card under the build-a-sector box (wireframe boards 16 and 18); its Look up button takes you to the search box. Search for a name that matches none of the listed stocks and the page offers to look it up on Yahoo Finance (NSE and BSE). Pick the company and the page shows a **preview**: its ROE, ROCE, profit trend and the screen's verdict against a sector you choose (the one Yahoo's industry maps to is suggested). The preview never changes the list or any sector's benchmark (the only thing that can be saved is a missing figure, see below).

- Two small server routes do the work, `/api/lookup` (search) and `/api/stock` (figures), through the open-source `yahoo-finance2` package. They validate their input, are limited per caller and send cache headers, so repeated lookups do not hit Yahoo again.
- Yahoo does not publish ROCE, and its own ROE is a trailing figure, so both are worked out from its annual statements (`src/lib/yahoo.ts`). They can differ from Screener.in's by around 10%, and Yahoo returns four years of annual profit where the list holds five. The preview says so, and lists which of the needed figures Yahoo did and did not supply.
- Banks and lenders usually have no ROCE from Yahoo, so they get no verdict.
- The workflow **Live check: Yahoo lookup** runs the real fetch for a spread of companies and prints a report in its run summary. It is the only place the real Yahoo calls are exercised, because the build environment cannot reach Yahoo.

## Accounts and sign-in

Anyone can open the site as a **guest** and look at everything. Building a sector, entering a figure and watching a stock need an account, and the only way to get one is **Continue with Google** (no passwords are stored). The header shows "Sign in" for a guest and the person's initial and name for someone signed in, with a small menu and Sign out. `/sign-in` explains what an account is for and is where a cancelled or failed sign-in lands. The guest prompts follow the wireframes (boards 16 to 24); the account menu has only Sign out for now, because the watchlist and "Sectors I built" pages arrive with the per-account watchlist.

| Who | Can |
| --- | --- |
| Guest | Browse every page, search, look up a company that is not on the list, see built sectors |
| Signed in | All of the above, plus build a sector (kept for everyone), enter a missing ROE or ROCE figure, and watch stocks (the star and the bell) |

How it works (all in `src/lib/oidc.ts`, `src/lib/auth.ts`, `src/lib/authServer.ts` and `src/app/api/auth/`):

- **Own sign-in, no library.** It is the standard OpenID Connect "authorization code" flow with PKCE, a `state` and a `nonce`. The ID token is read straight from Google's token endpoint over HTTPS with the client secret, and its issuer, audience, expiry, nonce and verified email are checked. A one-time cookie (`sa_oauth`, signed with `AUTH_SECRET`, ten minutes, only for `/api/auth`) ties a sign-in attempt to the browser that started it.
- **Sessions.** A random token in an `HttpOnly`, `SameSite=Lax` cookie (`sa_session`, 30 days, `Secure` on https). The database keeps only its SHA-256 hash, so a copy of the database cannot be used to sign in. Sign out deletes the row, so a copied cookie stops working at once. Accounts are matched on Google's id for the person, not on email.
- **The server is the real check.** `POST /api/sectors` and `POST /api/figures` answer a guest with `401 {"reason":"sign-in"}` before they read anything else. Hiding a button is only a courtesy. Reading (`GET`s, `/api/lookup`, `/api/stock`, `/api/sector`) stays open, so looking up a company works for guests.
- **Fails closed.** If Google sign-in is not set up, nobody can sign in, so those actions stay switched off and the page says sign-in is not set up. It never lets a guest through.
- **Return to where you were.** After signing in you land on the page you left, including a `#/sector/IT` page. The return address must be a path inside the site (`src/lib/returnTo.ts`); anything that could leave it is replaced with `/`.
- **Pages stay static.** Who is signed in is asked from `GET /api/auth/session` when the page opens, so the pages are still built once and shared.

**Setup (once, before the first sign-in works).**

1. In Google Cloud Console: APIs and Services, OAuth consent screen (External, add yourself as a test user while it is in testing), then Credentials, Create credentials, OAuth client ID, type **Web application**.
2. Under **Authorised redirect URIs** add exactly `https://stock-analysis-lemon-five.vercel.app/api/auth/callback` (your live address) and, for local work, `http://localhost:3000/api/auth/callback`. Preview deployments have changing addresses, so they cannot sign in; test sign-in locally or on the live site.
3. In Vercel, Settings, Environment Variables, add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `AUTH_SECRET` (any random string of 32 or more characters, for example from `openssl rand -base64 32`). Optionally `AUTH_URL` (the site's own address, no trailing slash) if the address the browser sees differs from the one registered with Google. Redeploy.
4. A database is needed too (the same `DATABASE_URL` as the shared sectors). The `users` and `sessions` tables are created on first use (`db/schema.sql`).

`AUTH_TEST_OIDC` points sign-in at a stand-in for Google for end-to-end tests. It is ignored on Vercel's production site, so it cannot weaken the live one.

**Until the per-account watchlist lands,** stars and notifications still live in the browser (as before), shown only while signed in. Anyone sharing a browser profile shares those stars.

## Add a stock to your own dashboard

A signed-in person can add a company from the lookup preview to their own dashboard and sector, to analyse it beside the listed stocks. An added stock is **private to the account** and is never part of a sector's benchmark, so nobody else's numbers move and neither do the Overview or the Sectors page. It shows on its sector's page and on All stocks, tagged "Added by you", ranked like any other stock. Adding does not star it.

- **Where it goes.** The preview works out the placement from Yahoo's industry and sector (`src/lib/placement.ts`): one matching sector (the listed one first, else a sector someone built), several (the person chooses, the listed one is suggested), or none. With none, the card asks to add a sector built from Yahoo's ten largest companies in it. That sector is shared with everyone, the stock stays private, and the site holds at most 40 shared sectors (if full, the stock goes into an existing sector instead).
- **Limits.** 25 added stocks per account. A company the site already lists is not added again.
- **Remove.** The "⋯" menu on its row (a bottom sheet on a phone) removes it, with a 10 second Undo.
- **Guests.** The Add button stays; pressing it opens the sign-in prompt, and after signing in the person is back at the same card to press Add.
- **Storage and checks** (`src/lib/myStocks.ts`, `src/lib/myStocksServer.ts`, `src/app/api/my-stocks/`). The `user_stocks` table keeps only the ticker and sector (`db/schema.sql`); figures are read again from the Yahoo cache, so nothing the browser sends becomes a figure. `GET`, `POST` and `DELETE /api/my-stocks` answer a guest with `401 {"reason":"sign-in"}`, are limited per caller, and only ever touch the signed-in account's rows. A full account or a company already on the list answers `409`.
- **Needs** the same database and sign-in setup as accounts above. Preview deployments cannot sign in, so try it locally or on the live site.

## Build a sector from Yahoo Finance

Signed-in people can type a sector or industry (banks, pharma, real estate) into the box at the top of the page (guests see a Sign in button there instead). The site checks the name against
Yahoo's own list, offers a choice if several match or the nearest names if none does, then fetches the ten largest NSE
companies in it by market cap and screens them with the same rules as the listed sectors. The new sector appears as a tab, and
is then kept for every visitor (see below). If it could not be kept, it stays for that visit only and "Remove this sector" takes it away.

- **No Yahoo call to find a sector.** `data/yahoo-taxonomy.json` holds Yahoo's 11 sectors and 145 industries, spelled exactly as
  Yahoo's screener expects (with a long dash: `Banks—Regional`). Yahoo answers an unknown name with zero stocks, not an error, so
  the check cannot be left to Yahoo. `src/lib/sectorMatch.ts` does the matching.
- **Top ten lists** live in `data/sector-lists.json`, written by the "Refresh sector lists" workflow every Monday
  (`scripts/refresh-sector-lists.ts`). Sectors and industries with no NSE stocks are left out, and 60-odd industries hold fewer
  than ten stocks because Yahoo has fewer. Run the workflow by hand with "apply" ticked to refresh it on demand.
- **Each company's figures** come from `/api/stock`, the same route the company lookup uses. With a database set up, what Yahoo
  returned is kept in the `preview_cache` table for a week and served from there, so a second visitor costs Yahoo nothing.
- **Banks, lenders and insurers** are judged on ROE alone (ROCE means little for them), so their best result is Moderate.
- **Shared with everyone.** Once a visitor's build finishes, the browser asks `POST /api/sectors` with only the Yahoo name. The
  server builds its own copy from the Yahoo cache (and from Yahoo for anything missing), never from figures a browser sent, and keeps
  it in the `shared_sectors` table. Every visitor's page loads those sectors from `GET /api/sectors`. Rules: the name must be one of
  the stored lists; at most 40 shared sectors; 6 saves a minute per caller; nothing is saved if Yahoo did not answer for some
  companies (a company Yahoo can never give, such as a dollar reporter, is just left out); a copy older than a week is rebuilt when
  someone builds it again. Without a database the sector stays for that visit only. To take one off the site, delete its row.

## Figures visitors enter (shared database)

When Yahoo Finance has no ROE or ROCE for a company (banks usually have no ROCE), the preview shows a box beside the missing figure (for signed-in people; a guest sees "Sign in to add a figure"). Whatever a signed-in visitor types is saved in a shared Postgres database and shown to everyone who previews that company, marked "entered by visitors" and unverified.

Rules that keep an open form safe (all in `src/lib/figures.ts`, covered by tests that run the real SQL on an in-process Postgres):

- Only ROE and ROCE can be entered, between -100% and 200%.
- An entered figure only fills a gap. If Yahoo has the figure, Yahoo's wins.
- The figure shown is the median of the last 5 entries, so one wrong or hostile value cannot decide it.
- Entries are only added, never overwritten, so a bad one can be found and deleted (`db/schema.sql`).
- One caller can add 20 entries an hour (counted in the database from a salted hash of the IP; the IP itself is not stored).

**Setup.** The site works without a database: until one is connected, the box simply does not appear. To switch it on, add a Postgres database to the Vercel project (Storage tab, Neon or Supabase, connect it to all environments). The integration sets `DATABASE_URL` or `POSTGRES_URL` (a prefix such as `STORAGE_POSTGRES_URL` is fine too), which is all the site needs; the table is created on first use. Optionally set `FIGURES_SALT` to any random string so the stored hashes cannot be matched to an IP by guessing.

## Sector news

Each sector tab shows a **Latest news** panel: headlines from the last 7 days, each tagged with the sector's stocks it names
(click a tag to open the stock). `.github/workflows/refresh-news.yml` runs every morning (IST), runs
`scripts/refresh_news.py` (standard library only), and commits `data/news.json`; a push redeploys the site. The website only
reads that file, so a failed fetch never breaks the page: the previous headlines stay, marked as earlier.

- Source: Google News RSS searches. The search terms per sector are in `data/news-queries.json` (edit freely); the job also
  searches the six largest companies of each sector.
- Tagging uses the names in `data/stock-aliases.json` (whole-word, case-insensitive). Add an entry there when you add a stock;
  a test fails if one is missing or if two stocks share a name.
- It shows headlines only. A tag means the company is named, not that the news is good or bad for it. The headlines are collected
  automatically and not reviewed.
- Run the job's tests with `python -m unittest discover -s scripts -p "test_*.py"`.

## Weekly refresh

`.github/workflows/refresh-market-data.yml` runs every Monday at 07:00 IST (and on demand from the Actions tab). It runs
`scripts/refresh_market_data.py`, which uses `yfinance` to update price and 52-week high/low, rescales market cap and P/E by
the price change, writes `data/refresh-report.md`, and commits. A push redeploys the site.

If a ticker fails, its previous values are kept and listed in the report. `yfinance` is unofficial and can break.

Because a push to `main` goes live at once, the job has three safeguards:

- **Big moves are held.** A price that moved more than 25% since the last refresh (a split, a demerger or a bad value) is not
  written. The stock keeps its old values and is listed under "Held back" in `data/refresh-report.md`. Once you have checked
  the move is real, run the workflow by hand from the Actions tab and put the symbol in **accept** (for example `TECHM`).
- **Too few refreshed means nothing is published.** If fewer than 80% of the stocks refreshed, the job writes nothing and fails.
- **A check before the commit.** `scripts/check_data.py` runs between the refresh and the commit. It stops the commit if a
  stock is missing, duplicated or added, a number is not positive, a price is outside its 52-week range, or a price or
  market cap jumped more than 25% without being accepted.

The tests for these are `scripts/test_refresh_market_data.py`; the workflow runs them first.

The page shows two dates: **prices as of** (`pricesAsOf`, set by this job) and **fundamentals as of** (`fundamentalsAsOf`,
set when the figures are re-sourced from Yahoo by the "Re-source stocks from Yahoo" workflow). `asOf` is kept for older readers.

Fundamentals are **not** refreshed by this job. Update them after results (Aug, Nov, Feb, May quarterly; May–June annual).

## Deploy

Import the repo in Vercel (free tier). No environment variables are needed.
