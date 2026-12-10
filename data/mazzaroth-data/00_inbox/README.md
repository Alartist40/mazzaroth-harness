# 00_inbox — Download Staging

All downloads land here first.

For each file:

1. Confirm type and integrity (`file`, `unzip -t`, `zimdump info`, `pmtiles show`).
2. Generate `sha256sum file > file.sha256`.
3. Add a row to `../MANIFEST.csv`.
4. Move the verified file to the correct `01_raw_archives/` subfolder.
5. Remove duplicates/partial downloads.

Never point Mazzaroth at this folder.
