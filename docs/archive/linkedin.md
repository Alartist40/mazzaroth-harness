No cloud. No API keys. No internet. Just one Rust binary, a local LLM, and the stars.

I've been building Mazzaroth: a sovereign, fully offline knowledge vault that turns your library into an instrument you explore, not a folder you search.

Four systems, one viewport:

The Galaxy
Your database rendered as a spiral galaxy with five arms. Every document is a star, every recorded relationship a line of light. Drag to orbit, scroll to zoom, click any point of light and the full document opens in the reading deck.

The Constellations
A live planetarium that computes your actual sky right now, with zero network calls. It reads your system clock, converts it to a Julian Date, solves Greenwich Mean Sidereal Time, then runs spherical trigonometry to place 115 navigational stars and 32 constellations at their true altitude and azimuth for your exact coordinates. Change city, and the entire sky swings overhead. Pure math: no ephemeris files, no APIs, no Wolfram.

The Librarian
A local AI that answers only from the books in your vault. Every question is retrieved through a full-text search index, grounded in real passages, and streamed back with clickable citations. Ask it something outside the library and it tells you it doesn't have that. That refusal is the feature, not a bug.

The Map
Offline vector cartography served byte-by-byte from single files using HTTP Range requests, so a 1.6 gigabyte map never gets loaded into memory. Plus a hexagonal data-map that turns any dataset into a living heatmap, with 62 downloadable country packs and a builder to chart your own data.

Four sovereign themes, a spotlight search, and a render loop that sleeps when you look away. Everything runs on a Raspberry Pi. Default bind is localhost. Zero cloud dependencies in every code path: no tile CDN, no embedding API, no telemetry, no fonts pulled from the internet.

One binary. Your data. Your machine. Your sky.

I'm building this in the open. Questions, feedback, and honest criticism welcome.
