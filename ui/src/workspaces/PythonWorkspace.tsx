import React, { useState } from 'react';
import { useSuite } from '../context/SuiteContext';
import { usePersistedState } from '../hooks/usePersistedState';
import { awardHabitsXp } from '../utils/habitsReward';
import { playClick, playSuccess } from '../utils/sfx';

interface PythonLesson {
  day: number;
  title: string;
  tier: 'Basics' | 'Data & Flow' | 'Functions & Modules' | 'Data Science & Pro';
  summary: string;
  code: string;
  exercise: string;
}

const PYTHON_30_DAYS: PythonLesson[] = [
  { day: 1, title: 'Introduction & Arithmetic', tier: 'Basics', summary: 'Python syntax, data types (int, float, str, list, dict) and basic math.', code: 'print(2 + 3)\nprint(3 ** 2)\nprint(type("Mazzaroth"))', exercise: 'Print your name, country, and the result of 365 * 24.' },
  { day: 2, title: 'Variables & Built-in Functions', tier: 'Basics', summary: 'Declaring variables, len(), type(), input(), and casting.', code: 'first_name = "David"\ncountry = "Judah"\nprint(len(first_name), first_name.upper())', exercise: 'Calculate the circumference of a circle with radius 30 using pi = 3.14159.' },
  { day: 3, title: 'Operators & Comparisons', tier: 'Basics', summary: 'Arithmetic, comparison, and logical (and, or, not) operators.', code: 'age = 16\ncan_lead = age >= 15 and True\nprint("Eligible:", can_lead)', exercise: 'Write an expression that checks if a number is even and divisible by 3.' },
  { day: 4, title: 'Strings & Formatting', tier: 'Basics', summary: 'Slicing, f-strings, split(), replace(), and escape sequences.', code: 'book = "Psalms"\nchapter = 23\nprint(f"Reading {book} chapter {chapter}")', exercise: 'Split "Thirty Days Of Python" into a list of words and reverse it.' },
  { day: 5, title: 'Lists', tier: 'Basics', summary: 'Ordered mutable collections, indexing, slicing, append(), sort().', code: 'stars = ["Polaris", "Vega", "Sirius"]\nstars.append("Rigel")\nprint(sorted(stars))', exercise: 'Find the min, max, and median age from [19, 22, 19, 24, 20, 25, 26].' },
  { day: 6, title: 'Tuples', tier: 'Data & Flow', summary: 'Immutable sequences ideal for fixed coordinates (lat, lon).', code: 'jerusalem = (31.7767, 35.2345)\nlat, lon = jerusalem\nprint(f"Lat={lat}, Lon={lon}")', exercise: 'Create a tuple of 4 biblical landmarks and unpack the first two.' },
  { day: 7, title: 'Sets', tier: 'Data & Flow', summary: 'Unique unordered elements, union, intersection, difference.', code: 'ot = {"Genesis", "Psalms"}\nnt = {"Matthew", "Psalms"}\nprint("Overlap:", ot & nt)', exercise: 'Count unique words in "love thy neighbor as thyself and love truth".' },
  { day: 8, title: 'Dictionaries', tier: 'Data & Flow', summary: 'Key-value maps, .get(), .items(), updating records.', code: 'star = {"name": "Vega", "mag": 0.03, "const": "Lyra"}\nprint(star.get("const"))', exercise: 'Build a dictionary for 3 planets with distance_au and moons.' },
  { day: 9, title: 'Conditionals', tier: 'Data & Flow', summary: 'if / elif / else branching and nested checks.', code: 'temp_c = 4\nif temp_c < 5:\n    print("Pack thermal layer")\nelse:\n    print("Standard pack")', exercise: 'Classify a score (0-100) into grades A, B, C, D, F.' },
  { day: 10, title: 'Loops', tier: 'Data & Flow', summary: 'for and while loops, range(), break, continue.', code: 'total = sum(range(1, 101))\nprint("1..100 sum:", total)', exercise: 'Print a 7-row triangle pattern using a for loop.' },
  { day: 11, title: 'Functions', tier: 'Functions & Modules', summary: 'def, parameters, return values, default arguments.', code: 'def haversine_km(dlat, dlon):\n    return round((dlat**2 + dlon**2)**0.5 * 111, 1)\nprint(haversine_km(1.2, 0.8))', exercise: 'Write convert_celsius_to_fahrenheit(c).' },
  { day: 12, title: 'Modules', tier: 'Functions & Modules', summary: 'Importing math, random, statistics, and custom modules.', code: 'import math, statistics\nvals = [12, 18, 22, 25]\nprint("Mean:", statistics.mean(vals), "Pi:", round(math.pi, 4))', exercise: 'Generate 6 random 6-char ID codes using random.' },
  { day: 13, title: 'List Comprehension', tier: 'Functions & Modules', summary: 'Concise inline list generation and filtering.', code: 'evens = [n for n in range(20) if n % 2 == 0]\nprint(evens)', exercise: 'Flatten [[1,2,3], [4,5], [6]] into a single list.' },
  { day: 14, title: 'Higher-Order Functions', tier: 'Functions & Modules', summary: 'map(), filter(), reduce(), closures, and decorators.', code: 'nums = [1, 2, 3, 4, 5]\nsquares = list(map(lambda x: x*x, nums))\nprint(squares)', exercise: 'Use filter() to keep strings longer than 6 characters.' },
  { day: 15, title: 'Python Type Errors', tier: 'Functions & Modules', summary: 'Reading tracebacks: SyntaxError, NameError, IndexError, KeyError.', code: 'data = {"water_l": 4}\nprint(data.get("food_kcal", 0))', exercise: 'Safely handle a missing dictionary key without raising KeyError.' },
  { day: 16, title: 'Python Date & Time', tier: 'Functions & Modules', summary: 'datetime, timedelta, strftime formatting.', code: 'from datetime import datetime\nprint(datetime.now().strftime("%Y-%m-%d %H:%M"))', exercise: 'Compute days remaining until the end of the year.' },
  { day: 17, title: 'Exception Handling', tier: 'Functions & Modules', summary: 'try / except / else / finally and unpacking *args.', code: 'try:\n    val = int("42")\nexcept ValueError:\n    val = 0\nprint("Parsed:", val)', exercise: 'Wrap division in try/except ZeroDivisionError.' },
  { day: 18, title: 'Regular Expressions', tier: 'Functions & Modules', summary: 're.findall, re.sub, extracting verse citations.', code: 'import re\ntxt = "Read Genesis 1:1 and John 3:16"\nprint(re.findall(r"[A-Za-z]+\\s+\\d+:\\d+", txt))', exercise: 'Find the most frequent word in a paragraph using regex.' },
  { day: 19, title: 'File Handling (JSON / CSV)', tier: 'Data Science & Pro', summary: 'Reading and writing structured JSON and CSV datasets.', code: 'import json\npayload = json.dumps({"app": "Mazzaroth", "offline": True})\nprint(payload)', exercise: 'Parse a JSON string and count items matching a category.' },
  { day: 20, title: 'Packages & Environments', tier: 'Data Science & Pro', summary: 'pip, wheels, standard library vs third-party packages.', code: 'import sys\nprint("Python:", sys.version.split()[0])', exercise: 'List core stdlib modules useful for offline data work.' },
  { day: 21, title: 'Classes & Objects', tier: 'Data Science & Pro', summary: '__init__, methods, inheritance, clean data modeling.', code: 'class Landmark:\n    def __init__(self, name, lat, lon):\n        self.name, self.lat, self.lon = name, lat, lon\nprint(Landmark("Sinai", 28.54, 33.97).name)', exercise: 'Create a Statistics class with mean, median, and range methods.' },
  { day: 22, title: 'Web Scraping Concepts', tier: 'Data Science & Pro', summary: 'HTML structure, ethical scraping, offline JSON archiving.', code: 'html = "<h1>Mazzaroth</h1><p>Offline</p>"\nprint("Tags:", html.count("<"))', exercise: 'Extract text between <h1> and </h1>.' },
  { day: 23, title: 'Virtual Environments', tier: 'Data Science & Pro', summary: 'venv isolation, reproducible dependencies.', code: 'print("python -m venv .venv && source .venv/bin/activate")', exercise: 'Document a minimal requirements.txt for offline analytics.' },
  { day: 24, title: 'Statistics & NumPy Thinking', tier: 'Data Science & Pro', summary: 'Arrays, mean, standard deviation, normalization.', code: 'xs = [10, 12, 15, 18, 25]\nmean = sum(xs)/len(xs)\nprint("Mean:", mean)', exercise: 'Normalize [10, 20, 30, 40] into [0.0 .. 1.0].' },
  { day: 25, title: 'Pandas DataFrames', tier: 'Data Science & Pro', summary: 'Tabular filtering, grouping, and aggregation.', code: 'rows = [{"book": "Psalms", "ch": 150}, {"book": "Isaiah", "ch": 66}]\nprint(sum(r["ch"] for r in rows))', exercise: 'Group records by category and compute average length.' },
  { day: 26, title: 'Web Backends (Flask / Axum)', tier: 'Data Science & Pro', summary: 'HTTP routes, JSON APIs, and local-first servers.', code: 'route = {"path": "/api/status", "method": "GET"}\nprint(route)', exercise: 'Design a JSON response schema for an offline search API.' },
  { day: 27, title: 'SQLite & Persistence', tier: 'Data Science & Pro', summary: 'Parameterized queries, FTS5 search, safe read-only analysis.', code: 'sql = "SELECT category, COUNT(*) FROM documents GROUP BY category;"\nprint(sql)', exercise: 'Write a SQL query counting documents per language.' },
  { day: 28, title: 'API Design & Grounding', tier: 'Data Science & Pro', summary: 'REST contracts, schema validation, error handling.', code: 'print({"status": "ok", "grounded": True})', exercise: 'Validate required fields in a JSON payload.' },
  { day: 29, title: 'Building Full Offline Pipelines', tier: 'Data Science & Pro', summary: 'ETL: extract -> validate -> deduplicate -> index.', code: 'items = ["a", "b", "a", "c"]\nprint("Deduped:", sorted(set(items)))', exercise: 'Deduplicate a list of records while preserving order.' },
  { day: 30, title: 'Capstone: Sovereign Data Tool', tier: 'Data Science & Pro', summary: 'Combine file parsing, stats, and SQLite inside Spectra!', code: 'print("30 Days of Python Complete — Ready for Spectra!")', exercise: 'Open Spectra Notebook and query your live mazzaroth.db!' },
];

export const PythonWorkspace: React.FC<{ onTestInSpectra?: (code: string) => void }> = ({ onTestInSpectra }) => {
  const { theme } = useSuite();
  const isCream = theme === 'cream';
  const [dayNum, setDayNum] = useState(1);
  const [completedDays, setCompletedDays] = usePersistedState<number[]>('mazzaroth_pyxis_days', []);
  const lesson = PYTHON_30_DAYS[dayNum - 1] || PYTHON_30_DAYS[0];

  const cardCls = isCream
    ? 'bg-[#EFE1C6]/85 border-[#2B241C]/25 text-[#221C16]'
    : 'bg-[#18161E]/85 border-[#EBE4D6]/20 text-[#F2ECE1]';
  const btnCls = isCream
    ? 'border-[#2B241C]/35 hover:bg-[#2B241C]/10'
    : 'border-[#EBE4D6]/25 hover:bg-white/10';

  const markComplete = () => {
    if (!completedDays.includes(lesson.day)) {
      playSuccess();
      setCompletedDays((p) => [...p, lesson.day]);
      awardHabitsXp(25, 10, `Pyxis Day ${lesson.day}`);
    }
  };

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider">Pyxis · 30 Days of Python</h2>
          <p className="text-[11px] opacity-70">
            Curriculum adapted with gratitude from{' '}
            <a href="https://github.com/Asabeneh/30-Days-Of-Python" target="_blank" rel="noreferrer" className="underline">
              Asabeneh/30-Days-Of-Python
            </a>{' '}
            (MIT) · {completedDays.length}/30 Completed
          </p>
        </div>
        <button
          onClick={() => {
            playClick();
            try { localStorage.setItem('mazzaroth_spectra_seed_py', lesson.code); } catch {}
            onTestInSpectra?.(lesson.code);
          }}
          className="px-3.5 py-1.5 border border-[#4ECDC4] bg-[#4ECDC4]/15 text-[#4ECDC4] font-mono text-xs font-bold uppercase"
        >
          Test in Spectra Notebook →
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 overflow-hidden">
        <div className={`lg:col-span-4 border p-3 overflow-y-auto space-y-1.5 min-h-0 ${cardCls}`}>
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
          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase opacity-65">Example Code</div>
            <pre className="p-3 border border-current/20 bg-black/25 font-mono text-xs overflow-x-auto">{lesson.code}</pre>
          </div>
          <div className="p-3.5 border border-current/20 space-y-1">
            <div className="font-mono text-[10px] uppercase text-[#F0CC66] font-bold">Practice Challenge</div>
            <div className="text-xs leading-relaxed">{lesson.exercise}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PythonWorkspace;
