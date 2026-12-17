-- The shared database holds these tables: figures that visitors enter when Yahoo Finance has none, a cache of what
-- Yahoo returned for each company (preview_cache), and the sectors visitors built (shared_sectors), both at the end of this file.
-- The site creates this itself the first time it needs it (src/lib/figures.ts, ensureSchema), so running this by hand is optional.
-- Rows are only ever added. To remove a bad entry, delete its row.

create table if not exists entered_figures (
  id          bigserial primary key,
  ticker      text not null,                                          -- e.g. HDFCBANK.NS
  field       text not null check (field in ('roe', 'roce')),
  value       double precision not null,                              -- a fraction: 18.5% is stored as 0.185
  client_hash text not null,                                          -- salted hash of the caller's IP, only used for the hourly limit
  entered_at  timestamptz not null default now()
);

create index if not exists entered_figures_lookup on entered_figures (ticker, field, entered_at desc);
create index if not exists entered_figures_client on entered_figures (client_hash, entered_at desc);

-- What Yahoo returned for a ticker, kept for a week so a company or sector is not fetched again for every visitor.
-- Written only by the server (src/lib/previewCache.ts). Safe to empty at any time: the next request fetches it again.
create table if not exists preview_cache (
  ticker     text primary key,
  payload    jsonb not null,
  fetched_at timestamptz not null default now()
);

-- Sectors built from Yahoo that every visitor sees (src/lib/sharedSectors.ts). The payload is the whole built sector, as
-- the server built it from Yahoo's answers. At most 40 rows. To take a sector off the site, delete its row.
create table if not exists shared_sectors (
  yahoo_name text primary key,                                          -- exactly as Yahoo spells it, e.g. Banks—Regional
  payload    jsonb not null,
  built_at   timestamptz not null default now()
);

-- Accounts (src/lib/auth.ts). One row per person who signed in with Google, found by Google's own id for them.
-- sessions holds only the SHA-256 hash of the cookie token, never the token itself. Expired sessions are removed at the next sign-in.
create table if not exists users (
  id            text primary key,
  google_sub    text not null unique,
  email         text not null,
  name          text,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id    text not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists sessions_user on sessions (user_id);

-- Stocks a signed-in person added to their own dashboard (src/lib/myStocks.ts). Private: every read and write is scoped to the
-- account. Only the ticker and the sector it sits in are kept; the figures are read again from preview_cache each time.
-- At most 25 rows per account. Deleting an account deletes its rows.
create table if not exists user_stocks (
  user_id  text not null references users(id) on delete cascade,
  ticker   text not null,
  sector   text not null,                                               -- a listed sector's name, or a shared sector's name
  added_at timestamptz not null default now(),
  primary key (user_id, ticker)
);
