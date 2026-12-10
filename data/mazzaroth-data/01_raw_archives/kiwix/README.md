# kiwix/ — Optional ZIM Placeholder

Intentionally empty. This data set does **not** ship ZIM archives: English
Wikipedia alone is ~52 GB, which defeats the JSON-first, under-1 GB goal.

Use this folder only if you later want offline ZIMs. Sources:

- Library: <https://library.kiwix.org>
- Downloads: <https://download.kiwix.org/zim/>

If you do add one, record it in `../../MANIFEST.csv` and query it natively with
`libzim`; do not import it into SQLite or the JSON tree.

For the default setup, use the curated `04_json/wikipedia/` articles instead.
