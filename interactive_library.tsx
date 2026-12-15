import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Upload,
  ChevronLeft,
  ChevronRight,
  X,
  FolderPlus,
  Search,
  Bookmark,
  LampDesk,
  ArrowLeft,
  Plus
} from 'lucide-react';

// ============================================================================
// TYPES & LIBRARY MODELS
// ============================================================================

export interface BookItem {
  id: string;
  aisleId: string;
  shelfIndex: 0 | 1;
  title: string;
  author: string;
  year: string;
  category: string;
  spineColor: string;
  spineTextColor: string;
  coverBg: string;
  coverAccent: string;
  thickness: number;
  height: number;
  tiltDeg?: number;
  synopsis: string;
  pages: string[];
  bookmarkedPage?: number;
}

export interface Aisle {
  id: string;
  name: string;
  categories: string[];
}

// ============================================================================
// CURATED LIBRARY AISLES & BOOKS
// ============================================================================

const INITIAL_AISLES: Aisle[] = [
  {
    id: 'aisle-1',
    name: 'Educational',
    categories: ['All', 'Computer Science', 'Design Theory', 'Mathematics'],
  },
  {
    id: 'aisle-2',
    name: 'Casual Reads',
    categories: ['All', 'Essays', 'Fiction', 'Photography'],
  },
  {
    id: 'aisle-3',
    name: 'Field & Nature',
    categories: ['All', 'Natural History', 'Engineering'],
  },
];

const INITIAL_BOOKS: BookItem[] = [
  {
    id: 'bk-1',
    aisleId: 'aisle-1',
    shelfIndex: 0,
    title: 'AI Ethics Essay',
    author: 'N. K. Alverez',
    year: '2024',
    category: 'Computer Science',
    spineColor: '#D97248',
    spineTextColor: '#FFFDF8',
    coverBg: '#E6D9C3',
    coverAccent: '#234A78',
    thickness: 44,
    height: 184,
    synopsis: 'On human agency, quiet computing, and transparent tools.',
    pages: [
      'Chapter I — The Quiet Machine\n\nTechnology succeeds best when it recedes into the background of human attention. Rather than demanding constant vigilance, a well-crafted tool respects the rhythm of thought.',
      'When we design intelligence into everyday instruments, the ethical question is not merely what the system can compute, but what silence and autonomy it preserves for the reader.',
      'Chapter II — Transparent Ledgers\n\nEvery automated decision leaves a trace. In open libraries and personal tools, provenance should remain visible at a glance—much like a library stamp inside a front cover.',
      'True legibility means a student can inspect the underlying assumptions, trace every citation back to primary sources, and close the book without feeling surveilled.',
      'Chapter III — Craft Over Noise\n\nA bookshelf does not flash notifications. It waits patiently until you reach out and pull a spine from the row.',
      'By borrowing the tactile calm of physical paper, digital workspaces can become sanctuaries for deep, unhurried study.',
    ],
  },
  {
    id: 'bk-2',
    aisleId: 'aisle-1',
    shelfIndex: 0,
    title: 'React Architecture',
    author: 'E. Lindqvist',
    year: '2025',
    category: 'Computer Science',
    spineColor: '#3E6B73',
    spineTextColor: '#F7F3EA',
    coverBg: '#274852',
    coverAccent: '#E2B459',
    thickness: 48,
    height: 192,
    synopsis: 'Component composition, calm state trees, and tactile interfaces.',
    pages: [
      'Part I — State as Data\n\nInterfaces become predictable the moment visual output is treated as a pure projection of minimal state.',
      'Avoid duplicating derived values across sibling components; compute summaries on the fly so every view remains synchronized.',
      'Part II — Composable Boundaries\n\nSmall, self-contained modules age gracefully. When each unit owns a single responsibility, refactoring feels like rearranging books on a shelf.',
      'End of excerpt — upload any text or PDF file to read full chapters.',
    ],
  },
  {
    id: 'bk-3',
    aisleId: 'aisle-1',
    shelfIndex: 0,
    title: 'Grid & Proportion',
    author: 'M. Vignelli',
    year: '2021',
    category: 'Design Theory',
    spineColor: '#DCA84E',
    spineTextColor: '#2B2118',
    coverBg: '#F4EFE4',
    coverAccent: '#C85232',
    thickness: 38,
    height: 178,
    tiltDeg: -3,
    synopsis: 'Typographic discipline, baseline rhythm, and generous margins.',
    pages: [
      'I. The Discipline of the Grid\n\nA typographic grid is not a cage; it is a quiet scaffold that grants freedom within harmony.',
      'Margins give the eye room to rest before entering the next column of prose.',
      'II. Hierarchy & Contrast\n\nContrast in scale, weight, and spacing guides attention without shouting.',
      'When three sizes suffice, introducing a fourth only weakens the structure.',
    ],
  },
  {
    id: 'bk-4',
    aisleId: 'aisle-1',
    shelfIndex: 0,
    title: 'Topology Notes',
    author: 'H. Poincaré',
    year: '2022',
    category: 'Mathematics',
    spineColor: '#2E4352',
    spineTextColor: '#EFE9DC',
    coverBg: '#D8CFC0',
    coverAccent: '#2E4352',
    thickness: 46,
    height: 188,
    synopsis: 'Continuous deformations, manifolds, and geometric invariants.',
    pages: [
      'Section 1 — Invariants\n\nGeometry studies properties preserved under rigid motion; topology asks what survives continuous stretching and bending.',
      'Two surfaces are homeomorphic if one can be molded into the other without tearing or gluing.',
      'Section 2 — Euler Characteristic\n\nFor any convex polyhedron, V − E + F = 2, a timeless numerical signature of shape.',
      'This single integer bridges combinatorics, curvature, and global structure.',
    ],
  },
  {
    id: 'bk-5',
    aisleId: 'aisle-1',
    shelfIndex: 1,
    title: 'Distributed Ledgers',
    author: 'S. Takahashi',
    year: '2023',
    category: 'Computer Science',
    spineColor: '#C45B3B',
    spineTextColor: '#FFFDF8',
    coverBg: '#EFE6D5',
    coverAccent: '#8C3820',
    thickness: 42,
    height: 182,
    synopsis: 'Consensus protocols, verifiable logs, and local-first storage.',
    pages: [
      '1. Append-Only Logs\n\nImmutable logs simplify reasoning about time. Rather than overwriting history, each event appends a verifiable record.',
      '2. Local-First Sync\n\nSoftware that writes first to disk never stalls when the network disappears.',
    ],
  },
  {
    id: 'bk-6',
    aisleId: 'aisle-1',
    shelfIndex: 1,
    title: 'Color & Pigment',
    author: 'J. Albers',
    year: '2020',
    category: 'Design Theory',
    spineColor: '#567E7B',
    spineTextColor: '#FAF6EE',
    coverBg: '#E9DFCC',
    coverAccent: '#3D5E5C',
    thickness: 48,
    height: 188,
    synopsis: 'How neighboring hues shift warmth and luminance on paper.',
    pages: [
      'Interaction of Color\n\nIn visual perception a color is almost never seen as it really is—as it physically is.',
      'Warm ochre beside slate blue appears twice as luminous as the same ochre on stark white.',
    ],
  },
  {
    id: 'bk-7',
    aisleId: 'aisle-2',
    shelfIndex: 0,
    title: 'Noon in Ashes',
    author: 'Leon Vasari',
    year: '1971',
    category: 'Fiction',
    spineColor: '#D8CEBA',
    spineTextColor: '#2B2620',
    coverBg: '#E6DEC8',
    coverAccent: '#234C82',
    thickness: 50,
    height: 192,
    synopsis: 'A lone rider crosses an alkali basin toward an old observatory.',
    pages: [
      'Scene I — High Noon\n\nHeat shimmer rose off the salt flats like pale smoke. The horse stopped at the edge of the dry wash, ears tilted toward the ridge.',
      'Above the mesa stood the rusted dome of the old solar station, silent since the winter of sixty-four.',
      'Scene II — The Archive Room\n\nInside the stone vestibule, ledger books lay untouched under a fine layer of white dust, their blue ink still sharp.',
      'Every meridian transit had been recorded by hand until the final entry stopped mid-sentence.',
    ],
  },
  {
    id: 'bk-8',
    aisleId: 'aisle-2',
    shelfIndex: 0,
    title: 'The Blue Hour',
    author: 'C. Moreau',
    year: '1974',
    category: 'Fiction',
    spineColor: '#1E467A',
    spineTextColor: '#F3EFE6',
    coverBg: '#1B3E6E',
    coverAccent: '#E6C27A',
    thickness: 44,
    height: 186,
    synopsis: 'Letters between a lighthouse keeper and a coastal cartographer.',
    pages: [
      'October 14\n\nThe fog horn sounded every forty seconds until dawn. By six the horizon turned cobalt, and the mail boat appeared past the breakwater.',
      'October 19\n\nI have marked the new sandbar in red ink on your harbor chart; warn the ferry captain before the spring tide.',
    ],
  },
  {
    id: 'bk-9',
    aisleId: 'aisle-2',
    shelfIndex: 0,
    title: 'Abstract Photography',
    author: 'Not Nahid',
    year: '2024',
    category: 'Photography',
    spineColor: '#E09F48',
    spineTextColor: '#2A1F14',
    coverBg: '#F2ECE1',
    coverAccent: '#B55233',
    thickness: 40,
    height: 180,
    synopsis: 'Architectural shadows, sunlit plaster, and quiet geometry.',
    pages: [
      'Plate I — Morning Plaster\n\nCaptured at 07:40 when low autumn sunlight carves clean diagonals across lime-washed concrete.',
      'Plate II — Silent Courtyard\n\nWithout human figures for scale, a concrete stair becomes pure rhythm and shadow.',
    ],
  },
  {
    id: 'bk-10',
    aisleId: 'aisle-2',
    shelfIndex: 1,
    title: 'The Green Road',
    author: 'A. MacLeod',
    year: '1978',
    category: 'Essays',
    spineColor: '#2D5446',
    spineTextColor: '#F2EDE2',
    coverBg: '#27493D',
    coverAccent: '#D9A754',
    thickness: 46,
    height: 186,
    synopsis: 'Walking ancient tracks across highland passes and peatlands.',
    pages: [
      'I. Stone Cairns\n\nOld paths follow the contour of drainage and wind shelter rather than straight lines drawn on paper.',
      'II. Walking Pace\n\nAt three miles an hour, every change in moss, lichen, and bird call becomes legible.',
    ],
  },
  {
    id: 'bk-11',
    aisleId: 'aisle-3',
    shelfIndex: 0,
    title: 'Alpine Flora',
    author: 'Dr. R. Stein',
    year: '2019',
    category: 'Natural History',
    spineColor: '#4E756B',
    spineTextColor: '#FAF6EE',
    coverBg: '#EAE3D2',
    coverAccent: '#3A5E54',
    thickness: 46,
    height: 186,
    synopsis: 'Pressed specimens and field keys for high-altitude plants.',
    pages: [
      'I. Silene Acaulis\n\nMoss campion forms dense dome cushions that trap solar warmth several degrees above ambient alpine air.',
      'II. Crustose Lichens\n\nGrowing less than a millimeter per decade, granite lichens serve as living clocks on glacial moraines.',
    ],
  },
  {
    id: 'bk-12',
    aisleId: 'aisle-3',
    shelfIndex: 0,
    title: 'Timber Joinery',
    author: 'K. Watanabe',
    year: '2022',
    category: 'Engineering',
    spineColor: '#B86B3D',
    spineTextColor: '#FFFDF8',
    coverBg: '#E8DEC8',
    coverAccent: '#6E3B1E',
    thickness: 48,
    height: 190,
    synopsis: 'Mortise-and-tenon geometry and scarf joints without iron.',
    pages: [
      'Joint I — Kanawatsugi\n\nThe keyed scarf joint locks two beams end-to-end against both tension and bending using a single hardwood wedge.',
      'Joint II — Wood Shrinkage\n\nA master carpenter reads the annual rings so seasonal humidity tightens rather than splits the joint.',
    ],
  },
];

function paginateText(rawText: string, charsPerPage = 360): string[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return ['(Empty document.)'];
  const words = cleaned.split(/\s+/);
  const pages: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).length > charsPerPage && current.length > 0) {
      pages.push(current.trim());
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current.trim()) pages.push(current.trim());
  return pages.length > 0 ? pages : ['(No text extracted.)'];
}

// ============================================================================
// MAIN LIBRARY COMPONENT
// ============================================================================

export default function InteractiveLibrary() {
  const [aisles, setAisles] = useState<Aisle[]>(INITIAL_AISLES);
  const [books, setBooks] = useState<BookItem[]>(INITIAL_BOOKS);

  // Clean Navigation State
  const [activeAisleId, setActiveAisleId] = useState<string>(INITIAL_AISLES[0].id);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [hoveredBookId, setHoveredBookId] = useState<string | null>(null);

  // In-Shelf Expansion (1st click expands book right on the shelf to show cover)
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);

  // Dedicated Full-Page Reading View (2nd click opens clean reading room — NOT a popup!)
  const [readingBookId, setReadingBookId] = useState<string | null>(null);
  const [spreadIndex, setSpreadIndex] = useState<number>(0);
  const [isFlipping, setIsFlipping] = useState<'next' | 'prev' | null>(null);
  const [eveningLamp, setEveningLamp] = useState<boolean>(false);

  // Minimal Modals for Adding Aisles & Books
  const [showNewAisleModal, setShowNewAisleModal] = useState<boolean>(false);
  const [newAisleName, setNewAisleName] = useState<string>('');
  const [newAisleCategories, setNewAisleCategories] = useState<string>('Essays, Fiction');

  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadAuthor, setUploadAuthor] = useState<string>('');
  const [uploadCategory, setUploadCategory] = useState<string>('Computer Science');
  const [uploadShelf, setUploadShelf] = useState<0 | 1>(0);
  const [uploadColor, setUploadColor] = useState<string>('#D97248');
  const [uploadContent, setUploadContent] = useState<string>('');
  const [uploadPageCountHint, setUploadPageCountHint] = useState<number>(0);

  const activeAisle = useMemo(
    () => aisles.find((a) => a.id === activeAisleId) || aisles[0],
    [aisles, activeAisleId]
  );

  const aisleBooks = useMemo(() => {
    return books.filter((b) => {
      const inAisle = b.aisleId === activeAisle.id;
      const inCat = activeCategory === 'All' || b.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.author.toLowerCase().includes(searchQuery.toLowerCase());
      return inAisle && inCat && matchesSearch;
    });
  }, [books, activeAisle, activeCategory, searchQuery]);

  const topShelfBooks = useMemo(
    () => aisleBooks.filter((b) => b.shelfIndex === 0),
    [aisleBooks]
  );
  const bottomShelfBooks = useMemo(
    () => aisleBooks.filter((b) => b.shelfIndex === 1),
    [aisleBooks]
  );

  const readingBook = useMemo(
    () => books.find((b) => b.id === readingBookId) || null,
    [books, readingBookId]
  );

  const totalSpreads = readingBook ? Math.ceil(readingBook.pages.length / 2) : 0;

  // Keyboard arrow turning in the dedicated reading room
  useEffect(() => {
    if (!readingBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleTurnPage('next');
      if (e.key === 'ArrowLeft') handleTurnPage('prev');
      if (e.key === 'Escape') setReadingBookId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // 1st click on spine -> expands in place on the shelf to show cover
  // 2nd click on expanded cover -> transitions to dedicated clean reading page
  const handleBookClick = (e: React.MouseEvent, book: BookItem) => {
    e.stopPropagation();
    if (expandedBookId === book.id) {
      setReadingBookId(book.id);
      setSpreadIndex(book.bookmarkedPage ? Math.floor(book.bookmarkedPage / 2) : 0);
    } else {
      setExpandedBookId(book.id);
    }
  };

  const handleTurnPage = (dir: 'next' | 'prev') => {
    if (!readingBook) return;
    if (dir === 'next' && spreadIndex + 1 < totalSpreads) {
      setIsFlipping('next');
      setTimeout(() => {
        setSpreadIndex((s) => s + 1);
        setIsFlipping(null);
      }, 170);
    } else if (dir === 'prev' && spreadIndex > 0) {
      setIsFlipping('prev');
      setTimeout(() => {
        setSpreadIndex((s) => s - 1);
        setIsFlipping(null);
      }, 170);
    }
  };

  const handleToggleBookmark = () => {
    if (!readingBook) return;
    const currentPage = spreadIndex * 2;
    const isAlreadyBookmarked = readingBook.bookmarkedPage === currentPage;
    setBooks((prev) =>
      prev.map((b) =>
        b.id === readingBook.id
          ? { ...b, bookmarkedPage: isAlreadyBookmarked ? undefined : currentPage }
          : b
      )
    );
  };

  const handleCreateAisle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAisleName.trim()) return;
    const parsedCats = newAisleCategories
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const created: Aisle = {
      id: `aisle-${Date.now()}`,
      name: newAisleName.trim(),
      categories: ['All', ...Array.from(new Set(parsedCats))],
    };
    setAisles((prev) => [...prev, created]);
    setActiveAisleId(created.id);
    setActiveCategory('All');
    setNewAisleName('');
    setShowNewAisleModal(false);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!uploadTitle) {
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    if (file.name.toLowerCase().endsWith('.pdf')) {
      const estimatedPages = Math.max(12, Math.min(240, Math.round(file.size / 4000)));
      setUploadPageCountHint(estimatedPages);
      setUploadContent(
        `${file.name}\n\nThis ${estimatedPages}-page volume is paginated two pages at a time so turning pages stays smooth and effortless.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadContent(String(ev.target?.result || ''));
      setUploadPageCountHint(0);
    };
    reader.readAsText(file);
  };

  const handleUploadBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;

    let pages: string[] = [];
    if (uploadPageCountHint > 0) {
      pages = Array.from({ length: uploadPageCountHint }, (_, idx) => {
        if (idx === 0) return uploadContent;
        return `Page ${idx + 1}\n\nContinued text from "${uploadTitle.trim()}". Use the Next and Previous controls below or your arrow keys to turn pages.`;
      });
    } else {
      pages = paginateText(
        uploadContent ||
          `Chapter I — ${uploadTitle.trim()}\n\nAdded to ${activeAisle.name}. Use the page controls below to read two pages at a time.`
      );
    }

    const chosenCat = uploadCategory.trim() || activeAisle.categories[1] || 'General';
    if (!activeAisle.categories.includes(chosenCat)) {
      setAisles((prev) =>
        prev.map((a) =>
          a.id === activeAisle.id
            ? { ...a, categories: [...a.categories, chosenCat] }
            : a
        )
      );
    }

    const newBook: BookItem = {
      id: `bk-${Date.now()}`,
      aisleId: activeAisle.id,
      shelfIndex: uploadShelf,
      title: uploadTitle.trim(),
      author: uploadAuthor.trim() || 'Personal Archive',
      year: String(new Date().getFullYear()),
      category: chosenCat,
      spineColor: uploadColor,
      spineTextColor:
        uploadColor === '#DCA84E' || uploadColor === '#D8CEBA' ? '#261D15' : '#FFFDF8',
      coverBg: '#EFE7D6',
      coverAccent: uploadColor,
      thickness: 44,
      height: 184,
      synopsis: `Personal volume shelved in ${activeAisle.name}.`,
      pages,
    };

    setBooks((prev) => [...prev, newBook]);
    setActiveCategory('All');
    setExpandedBookId(newBook.id);
    setUploadTitle('');
    setUploadAuthor('');
    setUploadContent('');
    setUploadPageCountHint(0);
    setShowUploadModal(false);
  };

  // ==========================================================================
  // DEDICATED DISTRACTION-FREE READING PAGE (Replaces the whole view cleanly)
  // ==========================================================================
  if (readingBook) {
    const leftPage = readingBook.pages[spreadIndex * 2];
    const rightPage = readingBook.pages[spreadIndex * 2 + 1];
    const isBookmarkedHere = readingBook.bookmarkedPage === spreadIndex * 2;
    const progressPct = Math.round(((spreadIndex + 1) / Math.max(totalSpreads, 1)) * 100);

    return (
      <div
        className={`min-h-screen transition-colors duration-500 flex flex-col justify-between px-4 sm:px-10 py-6 font-serif ${
          eveningLamp
            ? 'bg-[#1D1915] text-[#E6DEC8]'
            : 'bg-[#F5F1E8] text-[#2C2218]'
        }`}
      >
        {/* Minimal Top Navigation Bar */}
        <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
          <button
            onClick={() => setReadingBookId(null)}
            className={`flex items-center gap-2 text-sm transition-opacity hover:opacity-70 ${
              eveningLamp ? 'text-[#D6CBB9]' : 'text-[#5C4E3E]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Shelf</span>
          </button>

          <div className="text-center">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight">
              {readingBook.title}
            </h1>
            <p
              className={`text-xs italic ${
                eveningLamp ? 'text-[#A39684]' : 'text-[#7A6B59]'
              }`}
            >
              {readingBook.author}
            </p>
          </div>

          {/* Immersive Reading Tools: Bookmark & Warm Desk Lamp */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleBookmark}
              title="Bookmark this spread"
              className={`p-2 rounded-full border transition-colors ${
                isBookmarkedHere
                  ? 'bg-[#D97248] text-white border-[#D97248]'
                  : eveningLamp
                  ? 'border-[#3A3229] text-[#B8AA96] hover:border-[#6B5D4D]'
                  : 'border-[#DCD3C2] text-[#6E6050] hover:border-[#9E8E78]'
              }`}
            >
              <Bookmark className="w-4 h-4 fill-current" />
            </button>

            <button
              onClick={() => setEveningLamp((v) => !v)}
              title={eveningLamp ? 'Switch to Daylight Paper' : 'Switch to Evening Reading Lamp'}
              className={`p-2 rounded-full border transition-colors ${
                eveningLamp
                  ? 'bg-[#DCA84E]/20 text-[#DCA84E] border-[#DCA84E]/50'
                  : 'border-[#DCD3C2] text-[#6E6050] hover:border-[#9E8E78]'
              }`}
            >
              <LampDesk className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Center Open Book (Two Pages Side-by-Side) */}
        <main className="max-w-5xl w-full mx-auto my-auto py-6">
          <div
            className={`w-full grid grid-cols-1 md:grid-cols-2 rounded-xs shadow-2xl min-h-[460px] sm:min-h-[540px] relative transition-all duration-200 border ${
              eveningLamp
                ? 'bg-[#26211B] border-[#3B332A] text-[#EAE2D0]'
                : 'bg-[#FCF9F2] border-[#DFD6C5] text-[#2C2218]'
            } ${
              isFlipping === 'next'
                ? '-translate-x-2 opacity-80'
                : isFlipping === 'prev'
                ? 'translate-x-2 opacity-80'
                : 'translate-x-0 opacity-100'
            }`}
          >
            {/* Center Spine Gutter Shadow */}
            <div
              className={`hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 pointer-events-none ${
                eveningLamp
                  ? 'bg-gradient-to-r from-transparent via-black/35 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-[#2C2218]/10 to-transparent'
              }`}
            />

            {/* Bookmark Ribbon */}
            {isBookmarkedHere && (
              <div className="absolute top-0 right-10 w-5 h-10 bg-[#D97248] shadow-md rounded-b-xs" />
            )}

            {/* LEFT PAGE */}
            <div
              className={`p-8 sm:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r ${
                eveningLamp ? 'border-[#362E26]' : 'border-[#EAE2D3]'
              }`}
            >
              <div
                className={`text-xs italic ${
                  eveningLamp ? 'text-[#8F8271]' : 'text-[#9A8C7A]'
                }`}
              >
                {readingBook.title}
              </div>

              <div className="my-auto py-6 whitespace-pre-line text-base sm:text-[17px] leading-8">
                {leftPage}
              </div>

              <div
                className={`text-center text-xs ${
                  eveningLamp ? 'text-[#8F8271]' : 'text-[#9A8C7A]'
                }`}
              >
                {spreadIndex * 2 + 1}
              </div>
            </div>

            {/* RIGHT PAGE */}
            <div
              className={`p-8 sm:p-12 flex flex-col justify-between ${
                eveningLamp ? 'bg-[#241F19]' : 'bg-[#FAF6EC]'
              }`}
            >
              <div
                className={`text-xs italic text-right ${
                  eveningLamp ? 'text-[#8F8271]' : 'text-[#9A8C7A]'
                }`}
              >
                {readingBook.category}
              </div>

              <div className="my-auto py-6 whitespace-pre-line text-base sm:text-[17px] leading-8">
                {rightPage || 'End of volume.'}
              </div>

              <div
                className={`text-center text-xs ${
                  eveningLamp ? 'text-[#8F8271]' : 'text-[#9A8C7A]'
                }`}
              >
                {rightPage ? spreadIndex * 2 + 2 : ''}
              </div>
            </div>
          </div>
        </main>

        {/* Subtle Bottom Page Turn Controls & Reading Progress */}
        <footer className="max-w-5xl w-full mx-auto space-y-3">
          <div className="flex items-center justify-between text-sm">
            <button
              onClick={() => handleTurnPage('prev')}
              disabled={spreadIndex === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full disabled:opacity-25 hover:bg-black/5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span
              className={`text-xs ${
                eveningLamp ? 'text-[#9E9180]' : 'text-[#7A6B59]'
              }`}
            >
              Pages {spreadIndex * 2 + 1}–
              {Math.min(spreadIndex * 2 + 2, readingBook.pages.length)} of{' '}
              {readingBook.pages.length}
            </span>

            <button
              onClick={() => handleTurnPage('next')}
              disabled={spreadIndex + 1 >= totalSpreads}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full disabled:opacity-25 hover:bg-black/5 transition-colors font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Hairline Reading Progress Bar */}
          <div
            className={`w-full h-0.5 overflow-hidden ${
              eveningLamp ? 'bg-[#362E26]' : 'bg-[#E2DACB]'
            }`}
          >
            <div
              className="h-full bg-[#D97248] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </footer>
      </div>
    );
  }

  // ==========================================================================
  // SHELF RENDERER (In-Place Cover Expansion — Neighboring Books Shift Aside)
  // ==========================================================================
  const renderShelfRow = (shelfBooks: BookItem[]) => (
    <div className="relative pt-12 pb-2 px-4 sm:px-8">
      <div className="min-h-[215px] flex items-end justify-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap relative z-10">
        {shelfBooks.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-sm italic text-[#8D7F6D]">
            This shelf is empty. Add a book above to place it here.
          </div>
        ) : (
          shelfBooks.map((book) => {
            const isHovered = hoveredBookId === book.id;
            const isExpanded = expandedBookId === book.id;
            const isDarkCover =
              book.coverBg === '#1B3E6E' ||
              book.coverBg === '#274852' ||
              book.coverBg === '#27493D';

            return (
              <div
                key={book.id}
                onMouseEnter={() => setHoveredBookId(book.id)}
                onMouseLeave={() => setHoveredBookId(null)}
                style={{
                  // Smoothly widens in place on the shelf so neighboring books shift apart!
                  width: isExpanded ? '164px' : `${book.thickness}px`,
                  height: isExpanded ? '216px' : `${book.height}px`,
                }}
                className="relative flex items-end justify-center transition-all duration-500 ease-out shrink-0"
              >
                {/* Floating Title Pill when hovering over a closed spine */}
                {!isExpanded && (
                  <div
                    className={`pointer-events-none absolute -top-11 z-30 whitespace-nowrap px-3.5 py-1 rounded-full bg-[#FFFDF9] text-[#2C2218] text-xs shadow-sm border border-[#E5DEC9] transition-all duration-200 ${
                      isHovered
                        ? 'opacity-100 -translate-y-1'
                        : 'opacity-0 translate-y-1'
                    }`}
                  >
                    {book.title}
                  </div>
                )}

                {/* Book Body: Turns from Spine into Front Cover on 1st Click */}
                <button
                  onClick={(e) => handleBookClick(e, book)}
                  style={{
                    backgroundColor: isExpanded ? book.coverBg : book.spineColor,
                    color: isExpanded
                      ? isDarkCover
                        ? '#FFFDF8'
                        : '#261D15'
                      : book.spineTextColor,
                    transform: isExpanded
                      ? 'translateY(-10px)'
                      : isHovered
                      ? 'translateY(-14px)'
                      : book.tiltDeg
                      ? `rotate(${book.tiltDeg}deg)`
                      : 'translateY(0px)',
                  }}
                  className={`w-full h-full relative transition-all duration-500 ease-out shadow-md cursor-pointer focus:outline-none overflow-hidden ${
                    isExpanded
                      ? 'shadow-2xl ring-1 ring-black/20 p-4 flex flex-col justify-between text-left z-20 mx-1'
                      : 'py-3.5 px-1 flex flex-col items-center justify-between border-x border-black/10 hover:shadow-lg'
                  }`}
                >
                  {isExpanded ? (
                    /* EXPANDED FRONT COVER (In-Place on the Shelf) */
                    <>
                      {/* Book Spine Crease */}
                      <span className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 to-transparent" />

                      <div className="pl-1">
                        <span className="text-[10px] opacity-75 block truncate">
                          {book.author}
                        </span>
                        <h3 className="text-sm font-bold leading-snug mt-0.5 line-clamp-2">
                          {book.title}
                        </h3>
                      </div>

                      <p className="pl-1 text-[11px] leading-snug opacity-80 line-clamp-3 my-auto">
                        {book.synopsis}
                      </p>

                      <div className="pl-1 flex items-center justify-between pt-2 border-t border-current/15 text-[10px]">
                        <span className="opacity-75">{book.pages.length}p</span>
                        <span className="font-semibold underline underline-offset-2">
                          Read →
                        </span>
                      </div>
                    </>
                  ) : (
                    /* STANDING SPINE */
                    <>
                      <span className="w-full h-1 bg-white/20 block" />
                      <span
                        style={{ writingMode: 'vertical-rl' }}
                        className="rotate-180 text-[11px] tracking-wide font-medium truncate max-h-[130px] select-none"
                      >
                        {book.title}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-white/25 block" />
                    </>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Warm Wooden Shelf Plank & Soft Wall Shadow */}
      <div className="relative z-0 mx-auto max-w-4xl">
        <div className="h-3.5 bg-gradient-to-b from-[#B37544] to-[#8C552B] shadow-md border-t border-[#C98A58] rounded-xs" />
        <div className="h-6 bg-gradient-to-b from-[#2C2218]/12 to-transparent mx-3" />
      </div>
    </div>
  );

  // ==========================================================================
  // MAIN MINIMAL LIBRARY HALL (Inspired by Image 1)
  // ==========================================================================
  return (
    <div
      onClick={() => setExpandedBookId(null)}
      className="min-h-screen bg-[#F5F1E8] text-[#2C2218] font-serif antialiased selection:bg-[#D97248] selection:text-white flex flex-col justify-between"
    >
      {/* Top Minimal Navigation Links (Clean Editorial Style like Image 1) */}
      <header className="max-w-4xl w-full mx-auto px-6 pt-8 pb-4">
        <nav className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-sm text-[#5C4E3E]">
          {aisles.map((aisle) => {
            const isActive = aisle.id === activeAisle.id;
            return (
              <button
                key={aisle.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveAisleId(aisle.id);
                  setActiveCategory('All');
                  setExpandedBookId(null);
                }}
                className={`pb-1 transition-all ${
                  isActive
                    ? 'text-[#2C2218] font-semibold border-b border-[#2C2218]'
                    : 'hover:text-[#2C2218] opacity-75 hover:opacity-100'
                }`}
              >
                {aisle.name}
              </button>
            );
          })}

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowNewAisleModal(true);
            }}
            className="flex items-center gap-1 text-[#8C552B] hover:text-[#2C2218] transition-colors"
            title="Create new aisle"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Aisle</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowUploadModal(true);
            }}
            className="flex items-center gap-1.5 text-[#2C2218] hover:text-[#D97248] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Add Book</span>
          </button>
        </nav>

        {/* Centered Editorial Title */}
        <div className="text-center mt-10 mb-6 space-y-2">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#2C2218]">
            The Quiet Library
          </h1>
          <p className="text-sm sm:text-base text-[#6E6050]">
            Select a spine to turn its cover, click again to read.
          </p>
        </div>

        {/* Subtle Category Links & Minimal Expandable Search */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#6E6050] pt-2"
        >
          {activeAisle.categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveCategory(cat);
                setExpandedBookId(null);
              }}
              className={`px-2.5 py-1 rounded-full transition-colors ${
                activeCategory === cat
                  ? 'bg-[#2C2218] text-[#F5F1E8]'
                  : 'hover:bg-[#E8E0D0] text-[#5C4E3E]'
              }`}
            >
              {cat}
            </button>
          ))}

          {searchOpen ? (
            <div className="flex items-center border-b border-[#2C2218] pb-0.5">
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or author..."
                className="bg-transparent text-xs text-[#2C2218] placeholder:text-[#9A8C7A] focus:outline-none w-36"
              />
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="text-[#8D7F6D] hover:text-[#2C2218]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search books"
              className="p-1.5 text-[#6E6050] hover:text-[#2C2218] transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Center Two-Tier Bookshelves */}
      <main
        onClick={(e) => e.stopPropagation()}
        className="max-w-5xl w-full mx-auto px-2 sm:px-6 my-auto pb-8"
      >
        {renderShelfRow(topShelfBooks)}
        {renderShelfRow(bottomShelfBooks)}
      </main>

      {/* Quiet Footer */}
      <footer className="text-center py-6 text-xs text-[#8D7F6D]">
        {activeAisle.name} • {aisleBooks.length}{' '}
        {aisleBooks.length === 1 ? 'volume' : 'volumes'}
      </footer>

      {/* ======================================================================
          MINIMAL MODAL: CREATE NEW AISLE
      ====================================================================== */}
      {showNewAisleModal && (
        <div
          onClick={() => setShowNewAisleModal(false)}
          className="fixed inset-0 z-50 bg-[#2C2218]/40 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateAisle}
            className="bg-[#FAF7F0] border border-[#D4C9B6] max-w-sm w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">New Library Aisle</h3>
              <button
                type="button"
                onClick={() => setShowNewAisleModal(false)}
                className="text-[#6E6050] hover:text-[#2C2218]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#6E6050] mb-1">Aisle Name</label>
                <input
                  type="text"
                  required
                  value={newAisleName}
                  onChange={(e) => setNewAisleName(e.target.value)}
                  placeholder="e.g., Philosophy"
                  className="w-full px-3 py-2 bg-white border border-[#DCD3C2] focus:outline-none focus:border-[#2C2218]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#6E6050] mb-1">
                  Categories (comma-separated)
                </label>
                <input
                  type="text"
                  value={newAisleCategories}
                  onChange={(e) => setNewAisleCategories(e.target.value)}
                  placeholder="Stoicism, Poetry, History"
                  className="w-full px-3 py-2 bg-white border border-[#DCD3C2] focus:outline-none focus:border-[#2C2218]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowNewAisleModal(false)}
                className="px-4 py-2 text-[#6E6050] hover:text-[#2C2218]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#2C2218] text-[#F5F1E8]"
              >
                Create Aisle
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================================================================
          MINIMAL MODAL: ADD BOOK / PDF TO SHELF
      ====================================================================== */}
      {showUploadModal && (
        <div
          onClick={() => setShowUploadModal(false)}
          className="fixed inset-0 z-50 bg-[#2C2218]/40 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUploadBook}
            className="bg-[#FAF7F0] border border-[#D4C9B6] max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Add Book to {activeAisle.name}</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-[#6E6050] hover:text-[#2C2218]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#6E6050] mb-1">
                  Choose a .txt, .md, or .pdf file
                </label>
                <input
                  type="file"
                  accept=".txt,.md,.pdf"
                  onChange={handleFilePick}
                  className="w-full text-xs bg-white border border-[#DCD3C2] p-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#6E6050] mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="Book title"
                    className="w-full px-3 py-2 bg-white border border-[#DCD3C2] focus:outline-none focus:border-[#2C2218]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#6E6050] mb-1">Author</label>
                  <input
                    type="text"
                    value={uploadAuthor}
                    onChange={(e) => setUploadAuthor(e.target.value)}
                    placeholder="Author name"
                    className="w-full px-3 py-2 bg-white border border-[#DCD3C2] focus:outline-none focus:border-[#2C2218]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#6E6050] mb-1">Category</label>
                  <input
                    type="text"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    placeholder="Essays"
                    className="w-full px-2.5 py-2 bg-white border border-[#DCD3C2] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#6E6050] mb-1">Shelf</label>
                  <select
                    value={uploadShelf}
                    onChange={(e) => setUploadShelf(Number(e.target.value) as 0 | 1)}
                    className="w-full px-2.5 py-2 bg-white border border-[#DCD3C2] text-xs"
                  >
                    <option value={0}>Top Shelf</option>
                    <option value={1}>Bottom Shelf</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#6E6050] mb-1">Spine Color</label>
                  <div className="flex items-center gap-1.5 pt-1.5">
                    {['#D97248', '#3E6B73', '#DCA84E', '#1E467A', '#2D5446'].map((col) => (
                      <button
                        type="button"
                        key={col}
                        onClick={() => setUploadColor(col)}
                        style={{ backgroundColor: col }}
                        className={`w-5 h-5 rounded-full ${
                          uploadColor === col ? 'ring-2 ring-[#2C2218] scale-110' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#6E6050] mb-1">
                  Text Content (optional if file uploaded)
                </label>
                <textarea
                  rows={3}
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  placeholder="Paste text here..."
                  className="w-full p-2.5 bg-white border border-[#DCD3C2] text-xs leading-relaxed focus:outline-none focus:border-[#2C2218]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 text-[#6E6050] hover:text-[#2C2218]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#2C2218] text-[#F5F1E8]"
              >
                Place on Shelf
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}