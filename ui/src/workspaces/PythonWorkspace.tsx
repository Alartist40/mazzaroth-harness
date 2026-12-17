import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { ArchitecturalCrosshairs } from '../components/ArchitecturalFrame';
import { WorkspaceHeader } from '../components/WorkspaceHeader';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { awardStudyCard } from '../utils/cardRewards';
import { playClick, playSuccess } from '../utils/sfx';

interface PythonLesson {
  day: number;
  title: string;
  tier: 'Basics' | 'Data & Flow' | 'Functions & Modules' | 'Data Science & Pro';
  summary: string;
  explanation: string[];
  pitfall: string;
  code: string;
  exercise: string;
}

const PYTHON_30_DAYS: PythonLesson[] = [
  {
    day: 1, title: 'Introduction & Arithmetic', tier: 'Basics',
    summary: 'Python syntax, indentation, arithmetic operators, and core primitive data types.',
    explanation: [
      'Python executes line-by-line and uses indentation (4 spaces) instead of braces `{}` to define code blocks.',
      'Core numeric types: `int` (whole numbers like `7`), `float` (decimals like `3.14`), and `complex` (`1 + 2j`).',
      'Core operators: `+` add, `-` subtract, `*` multiply, `/` float division, `//` floor integer division, `%` modulo remainder, `**` exponent.',
    ],
    pitfall: '`5 / 2` returns `2.5` (float), whereas `5 // 2` returns `2` (floor int).',
    code: 'print("Add:", 2 + 3)\nprint("Power:", 3 ** 2)\nprint("Floor:", 7 // 2, "Mod:", 7 % 2)\nprint(type("Mazzaroth"), type(3.14))',
    exercise: 'Compute (1) 365 * 24, (2) 2 ** 10, and print type() of [1, 2], {"a": 1}, and (9.8, 3.14).',
  },
  {
    day: 2, title: 'Variables & Built-in Functions', tier: 'Basics',
    summary: 'Naming conventions (snake_case), variable assignment, casting, and built-in helpers.',
    explanation: [
      'Variables store references to values without needing explicit type declarations (`name = "David"`). Use `snake_case` for names and never start with a digit.',
      'Built-in functions: `len()` measures strings/lists, `type()` inspects the type, `int()` / `float()` / `str()` convert types, `min()` / `max()` / `sum()` aggregate numbers.',
    ],
    pitfall: 'Avoid overwriting built-in names like `list`, `str`, or `sum` as variable names.',
    code: 'first_name = "David"\ncountry = "Judah"\nradius = 30\narea = 3.14159 * radius ** 2\nprint(len(first_name), first_name.upper(), round(area, 2))',
    exercise: 'Declare radius = 30, compute both area_of_circle and circum_of_circle, and print them rounded to 2 decimals.',
  },
  {
    day: 3, title: 'Operators & Comparisons', tier: 'Basics',
    summary: 'Boolean logic (`True`/`False`), comparison operators, and chaining conditions.',
    explanation: [
      'Comparisons (`==`, `!=`, `<`, `<=`, `>`, `>=`) always return a `bool` (`True` or `False`).',
      'Combine conditions with `and` (both true), `or` (at least one true), and `not` (negates). Identity checks use `is` / `is not`; membership uses `in` / `not in`.',
    ],
    pitfall: '`=` assigns a variable; `==` compares two values for equality.',
    code: 'age = 16\nhas_compass = True\nprint("Can hike:", age >= 12 and has_compass)\nprint("M in Mazzaroth:", "M" in "Mazzaroth")',
    exercise: 'Write an expression checking if a number n is even (n % 2 == 0) AND between 10 and 50 inclusive.',
  },
  {
    day: 4, title: 'Strings & Formatting', tier: 'Basics',
    summary: 'Indexing, slicing `[start:stop:step]`, f-strings, and essential string methods.',
    explanation: [
      'Strings are immutable sequences of characters indexed from `0` (left) or `-1` (right). Slicing `s[0:4]` takes characters `0, 1, 2, 3`.',
      'Modern Python uses f-strings (`f"{book} {chapter}"`) for clean interpolation, plus `.strip()`, `.split()`, `.join()`, `.replace()`, and `.lower()`.',
    ],
    pitfall: 'Strings are immutable — `s.upper()` returns a NEW string and does not modify `s` in place.',
    code: 'book = "Psalms"\nchapter = 23\nverse = "  The Lord is my shepherd  "\nprint(f"{book} {chapter}:", verse.strip().replace("shepherd", "Shepherd"))',
    exercise: 'Split "Thirty Days Of Python" by spaces, reverse the word order, and join back with "-".',
  },
  {
    day: 5, title: 'Lists', tier: 'Basics',
    summary: 'Ordered mutable collections: indexing, slicing, appending, sorting, and unpacking.',
    explanation: [
      'Lists (`["Polaris", "Vega"]`) hold ordered items of any type and CAN be mutated in place.',
      'Key methods: `.append(x)`, `.insert(i, x)`, `.remove(x)`, `.pop()`, `.sort()`, and `sorted(lst)` (returns a new sorted list).',
    ],
    pitfall: '`lst.sort()` sorts in place and returns `None` — use `sorted(lst)` when you need a new list returned.',
    code: 'stars = ["Polaris", "Vega", "Sirius"]\nstars.append("Rigel")\nfirst, *rest = sorted(stars)\nprint("First:", first, "Rest:", rest)',
    exercise: 'Given ages = [19, 22, 19, 24, 20, 25, 26, 24], sort it and compute min, max, and average.',
  },
  {
    day: 6, title: 'Tuples', tier: 'Data & Flow',
    summary: 'Immutable ordered collections ideal for fixed records like `(lat, lon)` coordinates.',
    explanation: [
      'Tuples (`(31.7767, 35.2345)`) behave like read-only lists: faster, safer against accidental edits, and valid as dictionary keys.',
      'A single-element tuple requires a trailing comma: `single = ("Orion",)`.',
    ],
    pitfall: 'Writing `("Orion")` without a comma creates a plain string, not a 1-item tuple.',
    code: 'jerusalem = (31.7767, 35.2345)\nlat, lon = jerusalem\nprint(f"Jerusalem -> Lat={lat}, Lon={lon}")',
    exercise: 'Create two tuples (ot_books, nt_books), concatenate them with +, and slice the middle two items.',
  },
  {
    day: 7, title: 'Sets', tier: 'Data & Flow',
    summary: 'Unordered unique collections supporting mathematical union, intersection, and difference.',
    explanation: [
      'Sets (`{"Genesis", "Psalms"}`) automatically deduplicate elements and offer `O(1)` membership lookup (`x in my_set`).',
      'Set math: `A | B` (union), `A & B` (intersection), `A - B` (difference), `A ^ B` (symmetric difference).',
    ],
    pitfall: '`{}` creates an empty DICTIONARY, not a set. Always use `set()` for an empty set.',
    code: 'ot = {"Genesis", "Psalms", "Isaiah"}\nquoted = {"Psalms", "Isaiah", "Romans"}\nprint("Shared:", ot & quoted, "Unique OT:", ot - quoted)',
    exercise: 'Count how many unique words appear in: "I am a teacher and I love to inspire and teach people".',
  },
  {
    day: 8, title: 'Dictionaries', tier: 'Data & Flow',
    summary: 'Key-value hash maps for structured records, safe `.get()`, and `.items()` iteration.',
    explanation: [
      'Dictionaries store `key: value` pairs (`{"name": "Vega", "mag": 0.03}`). Keys must be immutable (strings, numbers, tuples).',
      'Use `d.get("key", default)` instead of `d["key"]` when a key might be missing so your script never crashes with `KeyError`.',
    ],
    pitfall: 'Direct indexing `d["missing"]` raises `KeyError`; `.get("missing")` safely returns `None`.',
    code: 'star = {"name": "Vega", "mag": 0.03, "const": "Lyra"}\nfor k, v in star.items():\n    print(f"{k}: {v}")',
    exercise: 'Build a dictionary of 3 planets with moons count, add a 4th planet, and print all keys.',
  },
  {
    day: 9, title: 'Conditionals', tier: 'Data & Flow',
    summary: 'Branching execution with `if`, `elif`, `else`, and concise ternary expressions.',
    explanation: [
      'Python evaluates conditions top-to-bottom and runs only the FIRST matching `if` or `elif` branch.',
      'Truthy/Falsy rule: `0`, `""`, `[]`, `{}`, and `None` evaluate to `False`; non-empty collections evaluate to `True`.',
    ],
    pitfall: 'Put the most specific condition first (e.g., check `>= 90` before `>= 70`).',
    code: 'temp_c = 4\nif temp_c < 0:\n    gear = "Winter Bivouac"\nelif temp_c < 10:\n    gear = "Thermal Layer"\nelse:\n    gear = "Standard Pack"\nprint("Recommended:", gear)',
    exercise: 'Write an `if/elif/else` grader mapping 0–100 scores to A (80+), B (70+), C (60+), D (50+), F (<50).',
  },
  {
    day: 10, title: 'Loops', tier: 'Data & Flow',
    summary: 'Iterating sequences with `for`, `while`, `range()`, `enumerate()`, `break`, and `continue`.',
    explanation: [
      '`for item in seq:` iterates cleanly over lists, strings, or `range(start, stop, step)`. Use `enumerate(seq)` whenever you need both index and item.',
      '`while condition:` repeats until the condition becomes `False` — always ensure the loop variable advances so it terminates.',
    ],
    pitfall: 'Modifying a list while iterating directly over it skips items; iterate over a slice `lst[:]` or build a new list.',
    code: 'total = 0\nfor n in range(1, 101):\n    total += n\nprint("Gauss sum 1..100:", total)',
    exercise: 'Print a 7-row "#" triangle and compute the separate sums of evens and odds from 0..100.',
  },
  {
    day: 11, title: 'Functions', tier: 'Functions & Modules',
    summary: 'Reusable logic with `def`, parameters, default values, `*args`, `**kwargs`, and `return`.',
    explanation: [
      'Functions encapsulate a single responsibility (`def name(arg=default):`). Always `return` a value if callers will reuse the result.',
      '`*args` collects arbitrary positional arguments as a tuple; `**kwargs` collects arbitrary keyword arguments as a dict.',
    ],
    pitfall: 'Never use a mutable default argument like `def add(x, items=[]):` — default to `items=None` instead.',
    code: 'def haversine_approx(dlat, dlon):\n    return round((dlat**2 + dlon**2)**0.5 * 111.0, 1)\nprint("Distance km:", haversine_approx(1.2, 0.8))',
    exercise: 'Write `celsius_to_fahrenheit(c)` and `is_prime(n)` and test both on 3 inputs.',
  },
  {
    day: 12, title: 'Modules', tier: 'Functions & Modules',
    summary: 'Organizing code across files and leveraging Python standard-library modules.',
    explanation: [
      'A module is simply any `.py` file. Import standard library batteries (`math`, `statistics`, `random`, `os`, `sys`, `json`) with `import mod` or `from mod import fn`.',
    ],
    pitfall: 'Never name your own file `random.py` or `math.py`, or it will shadow Python’s built-in module.',
    code: 'import math, statistics\nvals = [12, 18, 22, 25]\nprint("Mean:", statistics.mean(vals), "Stdev:", round(statistics.stdev(vals), 2))',
    exercise: 'Use `random` and `string` to write `generate_user_id(length=6)`.',
  },
  {
    day: 13, title: 'List Comprehension', tier: 'Functions & Modules',
    summary: 'Fast, readable one-line list transformations and filtering.',
    explanation: [
      'Syntax: `[expr for item in iterable if condition]`. List comprehensions are both shorter and faster than `.append()` loops.',
    ],
    pitfall: 'Keep comprehensions to 1–2 clauses; if it needs nested conditions, use a regular `for` loop for readability.',
    code: 'evens = [n for n in range(20) if n % 2 == 0]\nsquares = [(n, n**2) for n in range(1, 6)]\nprint(evens, squares)',
    exercise: 'Flatten `[[1, 2, 3], [4, 5], [6]]` into `[1, 2, 3, 4, 5, 6]` using a single comprehension.',
  },
  {
    day: 14, title: 'Higher-Order Functions', tier: 'Functions & Modules',
    summary: 'Functions as first-class objects: `map()`, `filter()`, `lambda`, closures, and decorators.',
    explanation: [
      'Functions can be passed into other functions (`map(fn, data)`, `filter(pred, data)`) or returned from wrapper functions (closures & `@decorators`).',
    ],
    pitfall: 'In Python 3, `map()` and `filter()` return lazy iterators — wrap in `list(...)` to inspect them.',
    code: 'nums = [1, 2, 3, 4, 5]\nsquares = list(map(lambda x: x * x, nums))\nbig = list(filter(lambda x: x > 10, squares))\nprint(squares, "->", big)',
    exercise: 'Use `filter()` and `map()` to uppercase only country names longer than 5 characters.',
  },
  {
    day: 15, title: 'Python Type & Runtime Errors', tier: 'Functions & Modules',
    summary: 'Reading Python tracebacks systematically: `SyntaxError`, `NameError`, `IndexError`, `KeyError`, `TypeError`.',
    explanation: [
      'Always read a traceback from the BOTTOM line up: the last line gives the exact exception type and reason; the line above it shows the exact line of code.',
    ],
    pitfall: 'Mixing `str` and `int` with `+` (`"Age: " + 10`) raises `TypeError` — use f-strings `f"Age: {10}"`.',
    code: 'pack = {"water_l": 4}\nprint("Water:", pack.get("water_l", 0))\nprint("Food:", pack.get("food_kcal", 0))',
    exercise: 'Identify why `int("12a")` raises `ValueError` and `nums[99]` raises `IndexError`.',
  },
  {
    day: 16, title: 'Python Date & Time', tier: 'Functions & Modules',
    summary: 'Working with `datetime`, `date`, `timedelta`, and `strftime` / `strptime` formatting.',
    explanation: [
      '`datetime.now()` captures the local timestamp; `timedelta(days=7)` adds/subtracts intervals safely across month/year boundaries.',
    ],
    pitfall: 'Always store UTC or ISO-8601 (`%Y-%m-%dT%H:%M:%S`) strings when syncing logs across devices.',
    code: 'from datetime import datetime, timedelta\nnow = datetime.now()\nprint("Now:", now.strftime("%Y-%m-%d %H:%M"))\nprint("+7d:", (now + timedelta(days=7)).strftime("%Y-%m-%d"))',
    exercise: 'Calculate the exact number of days between today and New Year’s Day.',
  },
  {
    day: 17, title: 'Exception Handling & Unpacking', tier: 'Functions & Modules',
    summary: 'Graceful error recovery with `try / except / else / finally` and `*` / `**` unpacking.',
    explanation: [
      'Wrap risky I/O or parsing in `try:` and catch specific exceptions (`except ValueError:`). Use `finally:` for cleanup that must always run.',
    ],
    pitfall: 'Never write bare `except:` — always catch the specific exception class so bugs aren’t silently hidden.',
    code: 'raw = "42"\ntry:\n    val = int(raw)\nexcept ValueError:\n    val = 0\nprint("Parsed:", val)',
    exercise: 'Write `safe_divide(a, b)` handling both `ZeroDivisionError` and `TypeError`.',
  },
  {
    day: 18, title: 'Regular Expressions', tier: 'Functions & Modules',
    summary: 'Pattern matching and extraction with `re.findall`, `re.search`, and `re.sub`.',
    explanation: [
      'Raw strings `r"..."` prevent backslash escaping bugs. Common tokens: `\\d` (digit), `\\w` (word char), `\\s` (whitespace), `+` (1 or more), `*` (0 or more).',
    ],
    pitfall: 'Always prefix regex patterns with `r"..."` (`r"\\d+"`) so Python does not interpret `\\d` as an escape.',
    code: 'import re\ntext = "Compare Genesis 1:1, Psalms 23:1, and John 3:16."\nrefs = re.findall(r"[A-Za-z]+\\s+\\d+:\\d+", text)\nprint("Refs:", refs)',
    exercise: 'Extract all numbers from a paragraph and compute their sum.',
  },
  {
    day: 19, title: 'File Handling (JSON / CSV / TXT)', tier: 'Data Science & Pro',
    summary: 'Safe file reading/writing with `with open(...)` and parsing structured `json` / `csv`.',
    explanation: [
      'Using `with open(path, "r", encoding="utf-8") as f:` guarantees the file descriptor closes automatically even if an exception occurs.',
      '`json.loads()` / `json.dumps()` convert between JSON text and Python dicts/lists.',
    ],
    pitfall: 'Always specify `encoding="utf-8"` when reading multilingual text (Japanese, Spanish, Hebrew).',
    code: 'import json\ndoc = {"id": "ps23", "verses": 6, "offline": True}\nraw = json.dumps(doc, indent=2)\nprint(json.loads(raw)["verses"])',
    exercise: 'Parse a JSON list of books and count how many belong to category `"egw"`.',
  },
  {
    day: 20, title: 'Package Managers & Pip', tier: 'Data Science & Pro',
    summary: 'Installing third-party packages, inspecting `sys.version`, and offline wheel caching.',
    explanation: [
      '`pip install pkg` downloads wheels from PyPI; for offline environments like Mazzaroth, `pip download` caches `.whl` archives locally.',
    ],
    pitfall: 'Keep production tools light — prefer Python’s standard library before adding heavy packages.',
    code: 'import sys\nprint("Python version:", sys.version.split()[0])',
    exercise: 'List 5 standard-library modules you can use offline with zero pip installs.',
  },
  {
    day: 21, title: 'Classes & Objects', tier: 'Data Science & Pro',
    summary: 'Object-oriented modeling with `class`, `__init__`, methods, and inheritance.',
    explanation: [
      'Classes bundle state (`self.name`) and behavior (`def distance_to(...)`) into reusable blueprints.',
    ],
    pitfall: 'Every instance method must take `self` as its first parameter.',
    code: 'class Landmark:\n    def __init__(self, name, lat, lon):\n        self.name, self.lat, self.lon = name, lat, lon\n    def label(self):\n        return f"{self.name} ({self.lat:.2f}, {self.lon:.2f})"\nprint(Landmark("Mount Sinai", 28.54, 33.97).label())',
    exercise: 'Build a `Statistics` class accepting a list of numbers with `.mean()`, `.median()`, and `.range()`.',
  },
  {
    day: 22, title: 'Web Scraping Concepts', tier: 'Data Science & Pro',
    summary: 'Understanding DOM structure, ethical rate limits, and normalizing scraped data to JSON.',
    explanation: [
      'Scrapers fetch HTML, target semantic tags (`<h1>`, `<article>`, `<p>`), clean whitespace, and save structured `ContentDocument` JSON for offline reading.',
    ],
    pitfall: 'Always respect site licenses and store provenance metadata (`source`, `retrieved_date`).',
    code: 'html = "<h1>Mazzaroth</h1><p>Sovereign Vault</p>"\nprint("Paragraphs:", html.count("<p>"))',
    exercise: 'Write a function extracting the inner text between `<h1>` and `</h1>`.',
  },
  {
    day: 23, title: 'Virtual Environments', tier: 'Data Science & Pro',
    summary: 'Isolating project dependencies cleanly with `python -m venv`.',
    explanation: [
      'Virtual environments prevent version conflicts between projects by keeping packages inside a local `.venv/` directory.',
    ],
    pitfall: 'Never commit `.venv/` into git — commit a minimal `requirements.txt` instead.',
    code: 'print("python -m venv .venv && source .venv/bin/activate")',
    exercise: 'Write a 3-line requirements.txt for an offline CSV analyzer.',
  },
  {
    day: 24, title: 'Statistics & NumPy Thinking', tier: 'Data Science & Pro',
    summary: 'Vectorized arrays, mean, variance, standard deviation, and min-max normalization.',
    explanation: [
      'Normalizing raw metrics to `[0.0 .. 1.0]` lets you compare values with different scales (e.g., verse length vs cross-reference count).',
    ],
    pitfall: 'Guard against division by zero when `max(xs) == min(xs)` during normalization.',
    code: 'xs = [10, 12, 15, 18, 25]\nlo, hi = min(xs), max(xs)\nnorm = [round((x - lo) / (hi - lo), 2) for x in xs]\nprint("Normalized:", norm)',
    exercise: 'Compute the variance and standard deviation of `[4, 8, 6, 5, 3, 2, 8, 9, 2, 5]`.',
  },
  {
    day: 25, title: 'Tabular Data & Pandas Thinking', tier: 'Data Science & Pro',
    summary: 'Filtering, grouping, and aggregating structured tables (columns & rows).',
    explanation: [
      'Whether using `pandas.DataFrame` or Python dicts, analytical workflows follow Split → Apply → Combine (group by category, compute count/mean).',
    ],
    pitfall: 'Always inspect missing (`None`/`NaN`) values before averaging a column.',
    code: 'books = [{"cat": "OT", "ch": 50}, {"cat": "OT", "ch": 150}, {"cat": "NT", "ch": 28}]\not_ch = sum(b["ch"] for b in books if b["cat"] == "OT")\nprint("OT chapters:", ot_ch)',
    exercise: 'Group a list of book dicts by `cat` and print total chapters per category.',
  },
  {
    day: 26, title: 'Web Backends & Local APIs', tier: 'Data Science & Pro',
    summary: 'HTTP methods (`GET`, `POST`), JSON serialization, and serving local-first apps.',
    explanation: [
      'Local backends (like Mazzaroth’s Rust Axum server) expose `/api/*` JSON routes on `127.0.0.1:8080` so the UI runs offline in any browser.',
    ],
    pitfall: 'Always validate and sanitize user inputs on the server before querying SQLite.',
    code: 'endpoint = {"route": "/api/search", "method": "GET", "params": ["q", "limit"]}\nprint(endpoint)',
    exercise: 'Design a JSON response object for an offline weather barometer endpoint.',
  },
  {
    day: 27, title: 'SQLite & Persistence', tier: 'Data Science & Pro',
    summary: 'Relational tables, FTS5 full-text search, and parameterized SQL queries.',
    explanation: [
      'SQLite stores an entire indexed database in a single portable `.db` file — ideal for offline hardware. Use `?` placeholders instead of f-strings to prevent SQL injection.',
    ],
    pitfall: 'NEVER interpolate user input directly into SQL strings (`f"WHERE id = {x}"`).',
    code: 'sql = "SELECT category, COUNT(*) AS n FROM documents GROUP BY category ORDER BY n DESC;"\nprint(sql)',
    exercise: 'Write a SQL query returning the top 5 categories by document count.',
  },
  {
    day: 28, title: 'API Design & Grounding', tier: 'Data Science & Pro',
    summary: 'Schema contracts, deterministic validation, and citation-grounded responses.',
    explanation: [
      'Good APIs return predictable status codes and explicit error messages when inputs are invalid or offline data is missing.',
    ],
    pitfall: 'Never silently return `200 OK` with empty data when a required parameter is missing.',
    code: 'def validate(doc):\n    return all(k in doc for k in ("id", "title", "structure"))\nprint("Valid:", validate({"id": "1", "title": "Test", "structure": []}))',
    exercise: 'Write a validator ensuring `chapters > 0` and `title.strip() != ""`.',
  },
  {
    day: 29, title: 'Building Offline ETL Pipelines', tier: 'Data Science & Pro',
    summary: 'Extract → Validate → Deduplicate → Index workflows for reliable datasets.',
    explanation: [
      'Idempotent pipelines hash each source file (SHA-256) so re-running ingestion skips unchanged files automatically.',
    ],
    pitfall: 'Always preserve raw source backups before transforming or normalizing data.',
    code: 'items = ["Genesis", "Exodus", "Genesis", "Leviticus"]\nseen = set()\ndeduped = [x for x in items if not (x in seen or seen.add(x))]\nprint(deduped)',
    exercise: 'Deduplicate a list of `(doc_id, title)` tuples while preserving original order.',
  },
  {
    day: 30, title: 'Capstone: Sovereign Data Tool', tier: 'Data Science & Pro',
    summary: 'Combine file parsing, statistics, and SQLite analytics inside Spectra Notebook!',
    explanation: [
      'You now have the full toolkit to ingest offline corpora, inspect distributions, query SQLite FTS5, and build custom visual blocks inside Spectra.',
    ],
    pitfall: 'Keep scripts modular: separate data loading, transformation, and display.',
    code: 'print("30 Days of Python Complete — Launch Spectra Notebook to query mazzaroth.db!")',
    exercise: 'Click "Test in Spectra Notebook →" and run a live query against your Mazzaroth vault!',
  },
];

const TIER_DEEP_DIVE: Record<PythonLesson['tier'], { takeaways: string[]; syntaxExample: string; extraPractice: string[] }> = {
  Basics: {
    takeaways: [
      'Python is dynamically typed: variables bind to objects at runtime (`type(x)` reveals the underlying class).',
      'Indentation (4 spaces) defines scope — mixing tabs and spaces raises `IndentationError`.',
      'Built-in sequence indexing starts at `0` from the left and `-1` from the right; slicing `[start:stop:step]` excludes `stop`.',
      'Strings are immutable; methods like `.strip()`, `.split()`, `.replace()`, and `.lower()` always return a new string.',
    ],
    syntaxExample: '# Worked Example: Multi-step input & formatting\nraw = "  Mazzaroth Offline Suite  "\nclean = raw.strip().upper()\nwords = clean.split()\nprint(f"Words={len(words)} | First={words[0]} | Last={words[-1]}")\nprint("Joined:", "-".join(words))',
    extraPractice: [
      'Level 1: Print your name, country, and Python version check using `print()` and `len()`.',
      'Level 2: Slice `"30 Days Of Python"` to extract `"Days"`, reverse the full string with `[::-1]`, and count `"o"`.',
      'Level 3: Compute Euclidean distance between `(2, 3)` and `(10, 8)` using `((x2 - x1)**2 + (y2 - y1)**2) ** 0.5`.',
    ],
  },
  'Data & Flow': {
    takeaways: [
      'Choose the right container: `list` (ordered, mutable), `tuple` (ordered, immutable), `set` (unique, O(1) lookup), `dict` (key → value map).',
      'Always use `.get(key, default)` on dictionaries to prevent `KeyError` crashes on missing keys.',
      'List/dict comprehensions (`[x*x for x in nums if x % 2 == 0]`) replace verbose `for` loops cleanly.',
      '`break` exits a loop immediately; `continue` skips to the next iteration; `else:` on a loop runs only if `break` never fired.',
    ],
    syntaxExample: '# Worked Example: Frequency counter + comprehension\nverses = ["Psalms 23", "John 3", "Psalms 23", "Genesis 1", "John 3", "John 3"]\ncounts = {}\nfor v in verses:\n    counts[v] = counts.get(v, 0) + 1\ntop = sorted(counts.items(), key=lambda kv: kv[1], reverse=True)\nprint("Top citations:", top)',
    extraPractice: [
      'Level 1: Given two sets `A = {1, 2, 3, 4}` and `B = {3, 4, 5, 6}`, compute union, intersection, and symmetric difference.',
      'Level 2: Loop from `0` to `100` and compute separate sums of all even numbers and all odd numbers.',
      'Level 3: Invert a dictionary `{book: chapters}` into `{chapters: [books]}` using `.setdefault()`.',
    ],
  },
  'Functions & Modules': {
    takeaways: [
      'Functions isolate reusable logic (`def fn(arg, default=1):`); return values explicitly rather than mutating globals.',
      'Use `*args` for variable positional arguments and `**kwargs` for variable keyword options.',
      'Higher-order functions (`map`, `filter`, `sorted(..., key=...)`) and `lambda` expressions keep data pipelines concise.',
      'Wrap risky I/O or parsing in `try / except SpecificError as e:` instead of bare `except:`.',
    ],
    syntaxExample: '# Worked Example: Reusable validator + higher-order pipeline\ndef clean_records(rows, min_len=3):\n    valid = [r.strip().title() for r in rows if isinstance(r, str) and len(r.strip()) >= min_len]\n    return sorted(set(valid))\n\nprint(clean_records(["  genesis ", "ex", "EXODUS", "genesis"]))',
    extraPractice: [
      'Level 1: Write `is_prime(n)` returning `True` only if `n > 1` has no divisors other than `1` and itself.',
      'Level 2: Write a decorator `@timed` or wrapper function that logs the input and output of any function call.',
      'Level 3: Build a safe JSON parser helper `load_safe(text, fallback)` using `try / except json.JSONDecodeError`.',
    ],
  },
  'Data Science & Pro': {
    takeaways: [
      'Vectorized stats & clean pipelines avoid nested O(N²) scans when processing thousands of records.',
      'Always parameterize SQLite queries (`?` placeholders) — never interpolate user strings into SQL.',
      'Idempotent ETL pipelines hash content (SHA-256) so re-runs skip unchanged files without duplicating rows.',
      'Separate data loading, transformation, and presentation so modules remain testable offline.',
    ],
    syntaxExample: '# Worked Example: Offline ETL deduplication + summary stats\nrecords = [{"id": 1, "score": 88}, {"id": 2, "score": 94}, {"id": 1, "score": 88}, {"id": 3, "score": 76}]\nby_id = {r["id"]: r for r in records}\nscores = [r["score"] for r in by_id.values()]\navg = sum(scores) / len(scores)\nprint(f"Unique={len(by_id)} | Min={min(scores)} | Max={max(scores)} | Avg={avg:.1f}")',
    extraPractice: [
      'Level 1: Write a CSV/JSON normalizer that strips whitespace, lowercases keys, and drops empty rows.',
      'Level 2: Implement a parameterized SQLite query returning top 10 entries by word count.',
      'Level 3: Launch Spectra Notebook and run a live aggregation over `mazzaroth.db` documents.',
    ],
  },
};

export const PythonWorkspace: React.FC<{ onTestInSpectra?: (code: string) => void }> = ({ onTestInSpectra }) => {
  const { theme, lang } = useSuite();
  const isCream = theme === 'cream';
  const [dayNum, setDayNum] = useState(1);
  const [completedDays, setCompletedDays] = usePersistedState<number[]>('mazzaroth_pyxis_days', []);
  const [traceLine, setTraceLine] = useState<number>(0);
  const [sandboxCode, setSandboxCode] = useState<string>('x = 12\ny = 30\nprint(x + y)\nprint(len("Mazzaroth"))');
  const [sandboxOut, setSandboxOut] = useState<string>('');
  const runMiniPython = () => {
    playClick();
    const env: Record<string, any> = {};
    const logs: string[] = [];
    const evalExpr = (raw: string): any => {
      const s = raw.trim();
      if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
      if (s === 'True') return true;
      if (s === 'False') return false;
      if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
      if (s in env) return env[s];
      const lenM = s.match(/^len\((.+)\)$/);
      if (lenM) {
        const v = evalExpr(lenM[1]);
        return typeof v === 'string' || Array.isArray(v) ? v.length : 0;
      }
      if (/^[0-9+\-*/().\sA-Za-z_]+$/.test(s)) {
        const replaced = s.replace(/\b[A-Za-z_][A-Za-z0-9_]*\b/g, (id) => (id in env ? JSON.stringify(env[id]) : id));
        try { return Function(`"use strict"; return (${replaced});`)(); } catch { return s; }
      }
      return s;
    };
    for (const line of sandboxCode.split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const pm = t.match(/^print\((.+)\)$/);
      if (pm) {
        logs.push(pm[1].split(',').map((arg) => String(evalExpr(arg))).join(' '));
        continue;
      }
      const am = t.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
      if (am) {
        env[am[1]] = evalExpr(am[2]);
      }
    }
    setSandboxOut(logs.length ? logs.join('\n') : '(No print() output)');
  };
  const lesson = PYTHON_30_DAYS[dayNum - 1] || PYTHON_30_DAYS[0];
  const codeLines = lesson.code.split('\n');
  const tracedVars = codeLines.slice(0, traceLine + 1).reduce<Record<string, string>>((acc, ln) => {
    const m = ln.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (m) acc[m[1]] = m[2];
    return acc;
  }, {});
  const trPy = {
    en: { title: 'Logica · 30 Days of Python', test: 'Test in Spectra Notebook →', done: 'Completed' },
    ja: { title: 'Logica · 30日間Python講座', test: 'Spectraノートで実行 →', done: '完了' },
    es: { title: 'Logica · 30 Días de Python', test: 'Probar en Spectra →', done: 'Completado' },
    fr: { title: 'Logica · 30 Jours de Python', test: 'Tester dans Spectra →', done: 'Terminé' },
    pt: { title: 'Logica · 30 Dias de Python', test: 'Testar no Spectra →', done: 'Concluído' },
  }[lang] || { title: 'Logica · 30 Days of Python', test: 'Test in Spectra Notebook →', done: 'Completed' };

  const cardCls = 'relative border border-[var(--mz-border)] bg-[var(--mz-surface)] text-[var(--mz-ink)]';
  const btnCls = isCream
    ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
    : 'border-[var(--mz-border)] hover:bg-white/10';

  const markComplete = () => {
    if (!completedDays.includes(lesson.day)) {
      playSuccess();
      setCompletedDays((p) => [...p, lesson.day]);
      awardHabitsXp(25, 10, `Pyxis Day ${lesson.day}`);
      awardStudyCard('astronomy');
    }
  };

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <WorkspaceHeader
        tabs={[{ id: 'curriculum', label: `${trPy.title} · ${completedDays.length}/30 ${trPy.done}` }] as const}
        activeTab="curriculum"
        onSelect={() => {}}
        isCream={isCream}
        right={
          <div className="flex items-center gap-2">
            <a href="https://github.com/Asabeneh/30-Days-Of-Python" target="_blank" rel="noreferrer" className="font-mono text-[10px] underline opacity-70">
              Asabeneh/30-Days-Of-Python (MIT)
            </a>
            <button
              onClick={() => {
                playClick();
                try { localStorage.setItem('mazzaroth_spectra_seed_py', lesson.code); } catch {}
                onTestInSpectra?.(lesson.code);
              }}
              className="px-3.5 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-xs font-bold uppercase"
            >
              {trPy.test}
            </button>
          </div>
        }
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 overflow-hidden">
        <div className={`lg:col-span-4 border p-3 overflow-y-auto space-y-1.5 min-h-0 ${cardCls}`}>
          <ArchitecturalCrosshairs isDark={!isCream} arm={4} />
          {PYTHON_30_DAYS.map((l) => (
            <button
              key={l.day}
              onClick={() => { playClick(); setDayNum(l.day); }}
              className={`w-full px-3 py-2 border text-left flex items-center justify-between text-xs ${
                l.day === lesson.day
                  ? isCream ? 'bg-[#2B241C] text-[#EFE1C6] border-[#2B241C]' : 'bg-[#F0CC66] text-[#141218] border-[#F0CC66] font-bold'
                  : btnCls
              }`}
            >
              <span className="truncate">Day {l.day}: {l.title}</span>
              {completedDays.includes(l.day) && <span className="text-emerald-400 font-bold ml-2">✓</span>}
            </button>
          ))}
        </div>
        <div className={`lg:col-span-8 border p-5 overflow-y-auto space-y-4 min-h-0 ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase opacity-70">Day {lesson.day} · {lesson.tier}</span>
            <button onClick={markComplete} className={`px-3 py-1 border font-mono text-xs font-bold ${btnCls}`}>
              {completedDays.includes(lesson.day) ? '✓ Completed' : 'Complete (+25 XP)'}
            </button>
          </div>
          <h3 className="text-xl font-bold">{lesson.title}</h3>
          <p className="text-sm opacity-90 leading-relaxed">{lesson.summary}</p>
          <div className="space-y-2 border-t border-current/15 pt-3">
            <div className="font-mono text-[10px] uppercase opacity-65">Concept Guide</div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed opacity-90">
              {lesson.explanation.map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
            <div className="p-2.5 border border-amber-400/30 bg-amber-400/10 text-xs">
              <strong>Watch Out:</strong> {lesson.pitfall}
            </div>
            {(() => {
              const deep = TIER_DEEP_DIVE[lesson.tier];
              return (
                <div className="space-y-2.5 pt-2 border-t border-current/15">
                  <div className="font-mono text-[10px] uppercase opacity-65">Deep Dive &amp; Core Patterns ({lesson.tier})</div>
                  <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed opacity-85">
                    {deep.takeaways.map((tk, i) => <li key={i}>{tk}</li>)}
                  </ul>
                  <div className="font-mono text-[10px] uppercase opacity-65 pt-1">Worked Example</div>
                  <pre className="p-2.5 border border-current/20 bg-black/25 font-mono text-[11px] overflow-x-auto leading-relaxed">
                    {deep.syntaxExample}
                  </pre>
                  <div className="font-mono text-[10px] uppercase opacity-65 pt-1">Multi-Level Practice (30-Days-Of-Python Style)</div>
                  <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed opacity-85">
                    {deep.extraPractice.map((ex, i) => <li key={i}>{ex}</li>)}
                  </ul>
                </div>
              );
            })()}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase opacity-65">Interactive Code Tracer (Line {Math.min(traceLine + 1, codeLines.length)} / {codeLines.length})</div>
              <div className="flex gap-1.5 font-mono text-[10px]">
                <button onClick={() => { playClick(); setTraceLine(0); }} className={`px-2 py-0.5 border ${btnCls}`}>RESET</button>
                <button onClick={() => { playClick(); setTraceLine((t) => (t + 1) % codeLines.length); }} className="px-2.5 py-0.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-bold">STEP →</button>
              </div>
            </div>
            <div className="p-2.5 border border-current/20 bg-black/25 font-mono text-xs overflow-x-auto space-y-0.5">
              {codeLines.map((ln, idx) => (
                <div
                  key={idx}
                  onClick={() => setTraceLine(idx)}
                  className={`px-2 py-0.5 cursor-pointer flex gap-3 ${
                    idx === traceLine ? 'bg-[#F0CC66]/20 border-l-2 border-[#F0CC66] font-bold' : 'opacity-80'
                  }`}
                >
                  <span className="opacity-45 select-none w-4 text-right">{idx + 1}</span>
                  <span>{ln}</span>
                </div>
              ))}
            </div>
            {Object.keys(tracedVars).length > 0 && (
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                <span className="opacity-65 self-center">LIVE VARIABLES:</span>
                {Object.entries(tracedVars).map(([k, v]) => (
                  <span key={k} className="px-2 py-0.5 border border-[#4ECDC4]/45 bg-[#4ECDC4]/10 text-[#4ECDC4]">
                    {k} = <strong>{v}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="p-3.5 border border-current/20 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase text-[#F0CC66] font-bold">Practice Challenge &amp; Live Mini-Runner</div>
              <button onClick={runMiniPython} className="px-2.5 py-0.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-[10px] font-bold uppercase">
                RUN CODE ▶
              </button>
            </div>
            <div className="text-xs leading-relaxed">{lesson.exercise}</div>
            <textarea
              value={sandboxCode}
              onChange={(e) => setSandboxCode(e.target.value)}
              rows={3}
              className="w-full p-2 border border-current/25 bg-black/25 font-mono text-xs focus:outline-none focus:border-[#4ECDC4]"
            />
            {sandboxOut && (
              <pre className="p-2 border border-[#4ECDC4]/35 bg-[#4ECDC4]/10 font-mono text-xs text-[#4ECDC4] whitespace-pre-wrap">
                {sandboxOut}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PythonWorkspace;
