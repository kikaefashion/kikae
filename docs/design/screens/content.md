# Screen spec — Content (Fashion news, Help & legal)

F11 + F12 scope. All routes are public (guests allowed) and live outside the tabs, using the
**reading** template (max 720) for news/legal and the **list/settings** template for help. Every
route sets a unique `DocumentTitle`.

## Routes

| Route          | Title                                    |
| -------------- | ---------------------------------------- |
| `/news`        | Fashion news \| Kikae                    |
| `/news/[id]`   | {article title} \| Kikae                 |
| `/help`        | Help & support \| Kikae                  |
| `/legal/[doc]` | Terms \| Kikae / Privacy policy \| Kikae |

`/news/[id]` validates `id` as numeric — a malformed id shows not-found with **no request**.
`/legal/[doc]` allows only `doc ∈ {terms, privacy}`; any other value is not-found.

## Fashion news

- **List** (`/news`): newest first, only `status === "published"` **and** `published_at` not in the
  future (a second client-side check). Card = 16:9 image (the `img-banner` ratio via `expo-image`,
  skeleton + error fallback), title (max 3 lines), excerpt (API `excerpt`, else first ~140 chars of
  content as plain text), author + relative date.
- **Data:** dedicated list endpoint `GET /customer/v2/browse/fashion-news` (paginated server-side,
  default 20 — see note). "Load more" pages through it, accumulating and de-duplicating by id.
  The **LIST schema does not declare `content`** (article-only), so the list state stays light.
- **Article** (`/news/[id]`): hero image, h1 title, author + date, then content as plain-text
  paragraphs (split on blank lines; single line breaks preserved). Content is admin-authored but
  untrusted: rendered as plain text, **never HTML**, no clickable links. Reading width 720, ~65 char
  line length, 200% text, a Share button (reuse the runway share helper with `/news/<id>` links), a
  back button that falls back to `/news`. Article fetched once on open (`GET …/fashion-news/{id}`).
  Not-found and unpublished → one neutral "Article unavailable" state.
- **States:** skeletons matching the layout, empty ("No news yet"), error with Retry, offline with
  cached data. Query key `['news']`.

> Backend note: the fashion-news list endpoint paginates (`per_page`, default 20) and returns full
> `content` per item (no field selection). The home payload pins `fashion_news_limit: 0`, so the
> list does not reuse the home cache today.

## Help

FAQ as an `Accordion` list (one open at a time; `aria-expanded`; question is the button). Static
content from `src/features/content/faq-data.ts` (no endpoint). "Contact support" actions built only
from validated schemes (`mailto:`, `tel:`, `https://wa.me/…`) via built-in `Linking`, falling back
to copying the address with a toast. **No contact form** (the old app had none).

## Legal

A `LegalDocument` component (headings, paragraphs, lists, optional "Last updated" date) rendering
content from ONE data file (`src/features/content/legal/terms.ts` / `privacy.ts`), copied verbatim
from the old app's text, with a `LEGAL REVIEW REQUIRED` comment. No date was present in the old
text. Public website URLs recorded in `backlog.md`.

## Entry points

- Profile placeholder: simple link list (My orders, Settings, Fashion news, Help & support).
- Settings: a "Legal" section (Terms, Privacy).
- Registration: terms/privacy links point at `/legal/terms` and `/legal/privacy`.
