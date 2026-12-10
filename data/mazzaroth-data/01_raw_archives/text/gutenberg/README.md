# text/gutenberg/ — Curated Public-Domain Books

Source: <https://www.gutenberg.org>

Layout suggestion:

```
gutenberg/
├── en/
│   ├── fiction/
│   ├── history/
│   └── science/
└── af/  de/  fr/  ...
```

Download pattern:

```bash
wget "https://www.gutenberg.org/ebooks/<id>.txt.utf-8"
wget "https://www.gutenberg.org/ebooks/<id>.epub.noimages"
```

Use curated ID lists and a download delay; do not hammer the site. Keep the raw
Gutenberg header/footer here; strip only in derived text. Public domain in the
US — verify local jurisdiction.
