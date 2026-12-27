# REST API reference

Base address: `https://aksarabali.org`. Every answer is JSON. Keep the slash before `?`. Reading needs no account. Documentation for people: https://aksarabali.org/developers/

## Convert

`GET /api/convert/?text=...` or `POST /api/convert/` with `{"text": "...", "to": "latin"}`. Leave `to` out for Latin to script. At most 5,000 characters. Prefer POST for script or long text, which avoids URL encoding.

    curl "https://aksarabali.org/api/convert/?text=bali"
    {"latin":"bali","balinese":"ᬩᬮᬶ"}

## Dictionary

`GET /api/dictionary/?q=...` searches Indonesian and Balinese together, best matches first.

| Parameter | Meaning |
|---|---|
| `q` | 2 to 100 characters, one word |
| `limit` | 1 to 100, 20 if left out |
| `which` | `kuno` for Old Balinese |

Answer: `query`, `count`, `source`, `results`. Each result has `indonesian`, then `andap`, `alus_singgih`, `alus_sor` and `mider`. Each of those is `{"latin", "script"}`, or `null` when the dictionary has no such form. Old Balinese results have `indonesian` and `old_balinese`.

The same Indonesian word can appear in several results with different forms. Read them all before choosing.

## Practice words

`GET /api/words/?difficulty=easy` (`easy`, `medium` or `hard`; leave it out for all). Each word has `latin`, `balinese`, `meaning`, `category` and `difficulty`.

## Articles

`GET /api/blog-posts/` lists articles; `?slug=...` returns one. English fields end in `_en`.

## Suggest a word

`POST /api/dictionary-suggestions/` with JSON. Works without a key; with one, the word is credited to the account.

| Field | Meaning |
|---|---|
| `kind` | `add` (default) or `quiz` |
| `indonesian` | required; the word or meaning |
| `andap`, `singgih`, `sor`, `mider` | at least one |
| `note` | source or context |
| `category`, `difficulty` | quiz words only |

Success is status 201. A maintainer reviews the word before it appears. Only send words the user has confirmed.

## With a key

Header: `Authorization: Bearer aksb_...`

- `GET /api/contributor/`: the account's own suggestions. `PATCH` with `{"id", ...}` edits one and `DELETE` with `{"id"}` withdraws one, both only until it is reviewed.
- `GET /api/progress/`: the account's learning progress.
- Maintainers: `GET /api/dictionary-suggestions/`, then `PUT` with `{"id", "status"}`, where `status` is `accepted`, `rejected` or `pending`. Add corrected word fields when accepting.

## Errors

An error has an `error` text, usually in Indonesian, and often a stable `code`.

| Status | Meaning |
|---|---|
| 400 | a field is missing or wrong; fix it, do not repeat the call |
| 401 | no key, a wrong key, or a key without this right |
| 404 | not found, or already reviewed |
| 413 | text over 5,000 characters |
| 429 | limit reached; wait before trying again |

Limits: 40 suggestions an hour per address; 300 MCP calls an hour per account. MCP reports its limit as a tool error, not as status 429. Cache dictionary answers instead of asking again.
