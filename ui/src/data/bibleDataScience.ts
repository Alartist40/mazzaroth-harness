export interface ProphecyLink {
  id: string;
  otBook: string;
  otRef: string;
  otCh: number;
  otVerse: number;
  ntBook: 'Matthew' | 'Mark' | 'Luke' | 'John' | 'Acts';
  ntRef: string;
  ntCh: number;
  ntVerse: number;
  title: string;
  color: string;
}

export const PROPHECIES_OF_CHRIST: ProphecyLink[] = [
  { id: 'p1', otBook: 'Exodus', otRef: 'Exodus 12:46', otCh: 12, otVerse: 46, ntBook: 'John', ntRef: '19:36', ntCh: 19, ntVerse: 36, title: 'No bones of the Passover Lamb broken', color: '#e07a5f' },
  { id: 'p2', otBook: 'Numbers', otRef: 'Numbers 9:12', otCh: 9, otVerse: 12, ntBook: 'John', ntRef: '19:34-36', ntCh: 19, ntVerse: 34, title: 'Passover lamb without broken bone', color: '#e07a5f' },
  { id: 'p3', otBook: 'Numbers', otRef: 'Numbers 24:17', otCh: 24, otVerse: 17, ntBook: 'Matthew', ntRef: '2:2', ntCh: 2, ntVerse: 2, title: 'A Star shall come out of Jacob', color: '#f2cc8f' },
  { id: 'p4', otBook: 'Deuteronomy', otRef: 'Deut 18:15, 18-19', otCh: 18, otVerse: 15, ntBook: 'Acts', ntRef: '3:22-23', ntCh: 3, ntVerse: 22, title: 'A Prophet like Moses raised up', color: '#81b29a' },
  { id: 'p5', otBook: '2 Samuel', otRef: '2 Sam 7:11-12', otCh: 7, otVerse: 12, ntBook: 'Luke', ntRef: '1:32-33', ntCh: 1, ntVerse: 32, title: 'Eternal throne of David’s descendant', color: '#3d85c6' },
  { id: 'p6', otBook: 'Psalms', otRef: 'Psalm 8:2', otCh: 8, otVerse: 2, ntBook: 'Matthew', ntRef: '21:16', ntCh: 21, ntVerse: 16, title: 'Praise perfected from mouths of infants', color: '#eab308' },
  { id: 'p7', otBook: 'Psalms', otRef: 'Psalm 16:10', otCh: 16, otVerse: 10, ntBook: 'Acts', ntRef: '2:27-31', ntCh: 2, ntVerse: 27, title: 'Holy One will not see corruption (Resurrection)', color: '#81b29a' },
  { id: 'p8', otBook: 'Psalms', otRef: 'Psalm 22:1, 7-8', otCh: 22, otVerse: 1, ntBook: 'Matthew', ntRef: '27:39-46', ntCh: 27, ntVerse: 46, title: 'Mocked & forsaken on the cross', color: '#c8553d' },
  { id: 'p9', otBook: 'Psalms', otRef: 'Psalm 22:16', otCh: 22, otVerse: 16, ntBook: 'John', ntRef: '20:25-27', ntCh: 20, ntVerse: 25, title: 'Hands and feet pierced', color: '#e07a5f' },
  { id: 'p10', otBook: 'Psalms', otRef: 'Psalm 22:18', otCh: 22, otVerse: 18, ntBook: 'John', ntRef: '19:23-24', ntCh: 19, ntVerse: 23, title: 'Garments divided & lots cast', color: '#e07a5f' },
  { id: 'p11', otBook: 'Psalms', otRef: 'Psalm 31:5', otCh: 31, otVerse: 5, ntBook: 'Luke', ntRef: '23:46', ntCh: 23, ntVerse: 46, title: 'Into Your hands I commit my spirit', color: '#3d85c6' },
  { id: 'p12', otBook: 'Psalms', otRef: 'Psalm 41:9', otCh: 41, otVerse: 9, ntBook: 'John', ntRef: '13:18', ntCh: 13, ntVerse: 18, title: 'Betrayed by a close friend at table', color: '#e07a5f' },
  { id: 'p13', otBook: 'Psalms', otRef: 'Psalm 69:21', otCh: 69, otVerse: 21, ntBook: 'Matthew', ntRef: '27:34, 48', ntCh: 27, ntVerse: 34, title: 'Given gall and sour wine to drink', color: '#c8553d' },
  { id: 'p14', otBook: 'Psalms', otRef: 'Psalm 110:1', otCh: 110, otVerse: 1, ntBook: 'Mark', ntRef: '16:19', ntCh: 16, ntVerse: 19, title: 'Seated at the right hand of God', color: '#a3b18a' },
  { id: 'p15', otBook: 'Psalms', otRef: 'Psalm 118:22-23', otCh: 118, otVerse: 22, ntBook: 'Matthew', ntRef: '21:42', ntCh: 21, ntVerse: 42, title: 'Rejected by his own people (Cornerstone)', color: '#eab308' },
  { id: 'p16', otBook: 'Isaiah', otRef: 'Isaiah 7:14', otCh: 7, otVerse: 14, ntBook: 'Matthew', ntRef: '1:22-23', ntCh: 1, ntVerse: 23, title: 'Born of a virgin — Immanuel', color: '#c8553d' },
  { id: 'p17', otBook: 'Isaiah', otRef: 'Isaiah 9:1-2', otCh: 9, otVerse: 1, ntBook: 'Matthew', ntRef: '4:13-16', ntCh: 4, ntVerse: 15, title: 'Great Light in Galilee of the Gentiles', color: '#c8553d' },
  { id: 'p18', otBook: 'Isaiah', otRef: 'Isaiah 40:3-5', otCh: 40, otVerse: 3, ntBook: 'Luke', ntRef: '3:3-6', ntCh: 3, ntVerse: 4, title: 'Voice crying in the wilderness (John the Baptist)', color: '#3d85c6' },
  { id: 'p19', otBook: 'Isaiah', otRef: 'Isaiah 50:6', otCh: 50, otVerse: 6, ntBook: 'Mark', ntRef: '14:65', ntCh: 14, ntVerse: 65, title: 'Struck, beard plucked, spat upon', color: '#a3b18a' },
  { id: 'p20', otBook: 'Isaiah', otRef: 'Isaiah 53:5-6, 8, 10-12', otCh: 53, otVerse: 5, ntBook: 'Acts', ntRef: '8:32-35', ntCh: 8, ntVerse: 32, title: 'Would die as a sacrifice for sin', color: '#81b29a' },
  { id: 'p21', otBook: 'Isaiah', otRef: 'Isaiah 53:7', otCh: 53, otVerse: 7, ntBook: 'Matthew', ntRef: '27:12-14', ntCh: 27, ntVerse: 12, title: 'Silent before His accusers like a lamb', color: '#c8553d' },
  { id: 'p22', otBook: 'Isaiah', otRef: 'Isaiah 53:9', otCh: 53, otVerse: 9, ntBook: 'Matthew', ntRef: '27:57-60', ntCh: 27, ntVerse: 57, title: 'Buried in a rich man’s tomb', color: '#c8553d' },
  { id: 'p23', otBook: 'Isaiah', otRef: 'Isaiah 61:1-2', otCh: 61, otVerse: 1, ntBook: 'Luke', ntRef: '4:18-19', ntCh: 4, ntVerse: 18, title: 'Anointed to preach good news to the poor', color: '#3d85c6' },
  { id: 'p24', otBook: 'Jeremiah', otRef: 'Jeremiah 31:15', otCh: 31, otVerse: 15, ntBook: 'Matthew', ntRef: '2:17-18', ntCh: 2, ntVerse: 17, title: 'Rachel weeping for children in Bethlehem', color: '#c8553d' },
  { id: 'p25', otBook: 'Daniel', otRef: 'Daniel 7:13-14', otCh: 7, otVerse: 13, ntBook: 'Matthew', ntRef: '26:64', ntCh: 26, ntVerse: 64, title: 'Son of Man coming on clouds of heaven', color: '#c8553d' },
  { id: 'p26', otBook: 'Hosea', otRef: 'Hosea 11:1', otCh: 11, otVerse: 1, ntBook: 'Matthew', ntRef: '2:15', ntCh: 2, ntVerse: 15, title: 'Out of Egypt I called My Son', color: '#c8553d' },
  { id: 'p27', otBook: 'Micah', otRef: 'Micah 5:2', otCh: 5, otVerse: 2, ntBook: 'Matthew', ntRef: '2:5-6', ntCh: 2, ntVerse: 6, title: 'Ruler to be born in Bethlehem Ephrathah', color: '#c8553d' },
  { id: 'p28', otBook: 'Zechariah', otRef: 'Zechariah 9:9', otCh: 9, otVerse: 9, ntBook: 'John', ntRef: '12:14-15', ntCh: 12, ntVerse: 14, title: 'King riding humbly on a colt', color: '#e07a5f' },
  { id: 'p29', otBook: 'Zechariah', otRef: 'Zechariah 11:12-13', otCh: 11, otVerse: 12, ntBook: 'Matthew', ntRef: '26:14-16', ntCh: 26, ntVerse: 15, title: 'Betrayed for 30 pieces of silver (potter’s field)', color: '#c8553d' },
  { id: 'p30', otBook: 'Zechariah', otRef: 'Zechariah 12:10', otCh: 12, otVerse: 10, ntBook: 'John', ntRef: '19:34, 37', ntCh: 19, ntVerse: 37, title: 'Hands, feet & side pierced — they shall look on Him', color: '#e07a5f' },
  { id: 'p31', otBook: 'Zechariah', otRef: 'Zechariah 13:7', otCh: 13, otVerse: 7, ntBook: 'Mark', ntRef: '14:27-28', ntCh: 14, ntVerse: 27, title: 'Strike the Shepherd and sheep scatter', color: '#a3b18a' },
  { id: 'p32', otBook: 'Malachi', otRef: 'Malachi 3:1', otCh: 3, otVerse: 1, ntBook: 'Mark', ntRef: '1:2', ntCh: 1, ntVerse: 2, title: 'Messenger prepares the way before the Lord', color: '#a3b18a' },
];

export interface GenealogyNode {
  id: string;
  name: string;
  era: 'Patriarchs' | 'United Kingdom' | 'Royal Line (Matthew 1)' | 'Priestly/Biological Line (Luke 3)' | 'Messiah';
  book: string;
  chapter: number;
  verse: number;
  note: string;
  highlightWoman?: string;
}

export const GENEALOGY_SHARED: GenealogyNode[] = [
  { id: 'adam', name: 'Adam', era: 'Patriarchs', book: 'Genesis', chapter: 5, verse: 1, note: 'First human created in the image of God (Luke 3:38).' },
  { id: 'noah', name: 'Noah', era: 'Patriarchs', book: 'Genesis', chapter: 6, verse: 9, note: 'Righteous patriarch preserved through the Flood; covenant of the rainbow.' },
  { id: 'abraham', name: 'Abraham', era: 'Patriarchs', book: 'Genesis', chapter: 12, verse: 1, note: '“In your seed all the nations of the earth shall be blessed” (Gen 22:18).' },
  { id: 'isaac', name: 'Isaac', era: 'Patriarchs', book: 'Genesis', chapter: 21, verse: 3, note: 'Child of promise born to Abraham and Sarah.' },
  { id: 'jacob', name: 'Jacob (Israel)', era: 'Patriarchs', book: 'Genesis', chapter: 32, verse: 28, note: 'Father of the twelve tribes of Israel.' },
  { id: 'judah', name: 'Judah', era: 'Patriarchs', book: 'Genesis', chapter: 49, verse: 10, note: '“The scepter shall not depart from Judah” (Tamar mentioned in Matt 1:3).', highlightWoman: 'Tamar' },
  { id: 'boaz', name: 'Boaz', era: 'Patriarchs', book: 'Ruth', chapter: 4, verse: 13, note: 'Kinsman-redeemer of Ruth the Moabitess; son of Rahab of Jericho.', highlightWoman: 'Rahab & Ruth' },
  { id: 'jesse', name: 'Jesse', era: 'Patriarchs', book: 'Isaiah', chapter: 11, verse: 1, note: '“There shall come forth a Rod from the stem of Jesse.”' },
  { id: 'david', name: 'King David', era: 'United Kingdom', book: '2 Samuel', chapter: 7, verse: 12, note: 'Covenant of an everlasting kingdom; father of both Solomon & Nathan.' },
];

export const GENEALOGY_MATTHEW_LINE: GenealogyNode[] = [
  { id: 'm-solomon', name: 'Solomon', era: 'Royal Line (Matthew 1)', book: 'Matthew', chapter: 1, verse: 6, note: 'Builder of the First Temple; son of Bathsheba.', highlightWoman: 'Bathsheba' },
  { id: 'm-rehoboam', name: 'Rehoboam → Asa', era: 'Royal Line (Matthew 1)', book: '1 Kings', chapter: 12, verse: 1, note: 'Kings of Judah maintaining the Davidic throne in Jerusalem.' },
  { id: 'm-hezekiah', name: 'Hezekiah', era: 'Royal Line (Matthew 1)', book: '2 Kings', chapter: 18, verse: 1, note: 'Faithful reformer king who trusted God during Sennacherib’s siege.' },
  { id: 'm-josiah', name: 'Josiah', era: 'Royal Line (Matthew 1)', book: '2 Kings', chapter: 22, verse: 1, note: 'Boy king who rediscovered the Book of the Law and renewed the Passover.' },
  { id: 'm-jeconiah', name: 'Jeconiah (Exile)', era: 'Royal Line (Matthew 1)', book: 'Matthew', chapter: 1, verse: 11, note: 'Babylonian deportation milestone (end of 2nd set of 14 generations).' },
  { id: 'm-zerubbabel', name: 'Zerubbabel', era: 'Royal Line (Matthew 1)', book: 'Ezra', chapter: 3, verse: 2, note: 'Governor who led the rebuilding of the Second Temple after exile.' },
  { id: 'm-jacob', name: 'Jacob (father of Joseph)', era: 'Royal Line (Matthew 1)', book: 'Matthew', chapter: 1, verse: 16, note: 'Grandfather of Jesus in the legal royal succession.' },
  { id: 'm-joseph', name: 'Joseph (Legal Father)', era: 'Royal Line (Matthew 1)', book: 'Matthew', chapter: 1, verse: 20, note: 'Righteous carpenter of Nazareth, legal heir to David’s throne.' },
];

export const GENEALOGY_LUKE_LINE: GenealogyNode[] = [
  { id: 'l-nathan', name: 'Nathan', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 31, note: 'Son of David & Bathsheba; non-ruling royal branch leading to Mary.' },
  { id: 'l-mattatha', name: 'Mattatha → Levi', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 29, note: 'Intertestamental generations preserved in temple archives.' },
  { id: 'l-shealtiel', name: 'Shealtiel & Zerubbabel', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 27, note: 'Convergence point during the return from Babylon.' },
  { id: 'l-rhesa', name: 'Rhesa → Naggai', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 25, note: 'Post-exilic line preserving Davidic bloodline.' },
  { id: 'l-matthat', name: 'Matthat', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 24, note: 'Great-grandfather of Jesus through Mary’s house.' },
  { id: 'l-heli', name: 'Heli (Father of Mary)', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 3, verse: 23, note: 'Father-in-law of Joseph; biological lineage through Mary.' },
  { id: 'l-mary', name: 'Mary (Mother of Jesus)', era: 'Priestly/Biological Line (Luke 3)', book: 'Luke', chapter: 1, verse: 31, note: 'Virgin mother of Jesus by the Holy Spirit; “Blessed among women.”', highlightWoman: 'Mary' },
];

export interface KinshipPerson {
  id: string;
  name: string;
  sex: 'M' | 'F' | 'G'; // M = triangle, F = circle, G = group
  role?: string;
  ref?: string;
  book: string;
  chapter: number;
  verse: number;
  messianic?: boolean;
  note: string;
}

export interface KinshipFamily {
  anchorId: string; // matches shared/line node id
  title: string;
  spouses: KinshipPerson[];
  children: {
    motherId?: string;
    members: KinshipPerson[];
  }[];
}

export const KINSHIP_FAMILIES: Record<string, KinshipFamily> = {
  adam: {
    anchorId: 'adam',
    title: 'First Family (Genesis 4–5)',
    spouses: [
      { id: 'eve', name: 'Eve', sex: 'F', role: 'wife', ref: 'Gen 3:20', book: 'Genesis', chapter: 3, verse: 20, note: 'Mother of all living; promised Seed (Gen 3:15).' },
    ],
    children: [
      {
        motherId: 'eve',
        members: [
          { id: 'cain', name: 'Cain', sex: 'M', role: 'firstborn', ref: 'Gen 4:1', book: 'Genesis', chapter: 4, verse: 1, note: 'Firstborn son; builder of the first city.' },
          { id: 'abel', name: 'Abel', sex: 'M', role: 'shepherd', ref: 'Gen 4:2', book: 'Genesis', chapter: 4, verse: 2, note: 'Righteous shepherd whose offering God accepted.' },
          { id: 'seth', name: 'Seth', sex: 'M', role: 'appointed seed', ref: 'Gen 4:25', book: 'Genesis', chapter: 4, verse: 25, messianic: true, note: 'Appointed in place of Abel; ancestor of Noah and Christ.' },
          { id: 'adam-others', name: 'Other Sons & Daughters', sex: 'G', ref: 'Gen 5:4', book: 'Genesis', chapter: 5, verse: 4, note: 'Adam fathered other sons and daughters during 930 years.' },
        ],
      },
    ],
  },
  noah: {
    anchorId: 'noah',
    title: 'Post-Flood Patriarchs (Genesis 6–10)',
    spouses: [
      { id: 'noah-wife', name: 'Noah’s Wife', sex: 'F', role: 'wife', ref: 'Gen 7:7', book: 'Genesis', chapter: 7, verse: 7, note: 'Entered the ark with Noah and their three sons.' },
    ],
    children: [
      {
        motherId: 'noah-wife',
        members: [
          { id: 'shem', name: 'Shem', sex: 'M', role: 'ancestor of Israel', ref: 'Gen 11:10', book: 'Genesis', chapter: 11, verse: 10, messianic: true, note: 'Blessed ancestor of Abraham and the Semitic peoples.' },
          { id: 'ham', name: 'Ham', sex: 'M', role: 'son', ref: 'Gen 10:6', book: 'Genesis', chapter: 10, verse: 6, note: 'Father of Cush, Mizraim (Egypt), Put, and Canaan.' },
          { id: 'japheth', name: 'Japheth', sex: 'M', role: 'son', ref: 'Gen 10:2', book: 'Genesis', chapter: 10, verse: 2, note: 'Father of the coastland nations.' },
        ],
      },
    ],
  },
  abraham: {
    anchorId: 'abraham',
    title: 'House of Abraham (Genesis 16–25)',
    spouses: [
      { id: 'hagar', name: 'Hagar', sex: 'F', role: 'maidservant', ref: 'Gen 16:3', book: 'Genesis', chapter: 16, verse: 3, note: 'Egyptian handmaid; mother of Ishmael.' },
      { id: 'sarah', name: 'Sarah', sex: 'F', role: 'wife (covenant)', ref: 'Gen 21:2', book: 'Genesis', chapter: 21, verse: 2, messianic: true, note: 'Mother of Isaac, child of promise.' },
      { id: 'keturah', name: 'Keturah', sex: 'F', role: 'wife', ref: 'Gen 25:1', book: 'Genesis', chapter: 25, verse: 1, note: 'Wife after Sarah; mother of Midian and five brothers.' },
    ],
    children: [
      {
        motherId: 'hagar',
        members: [
          { id: 'ishmael', name: 'Ishmael', sex: 'M', role: '12 princes', ref: 'Gen 16:15', book: 'Genesis', chapter: 16, verse: 15, note: 'Firstborn son of Abraham; father of twelve tribes.' },
        ],
      },
      {
        motherId: 'sarah',
        members: [
          { id: 'isaac-k', name: 'Isaac', sex: 'M', role: 'heir of promise', ref: 'Gen 21:3', book: 'Genesis', chapter: 21, verse: 3, messianic: true, note: 'Son of promise through whom the Messianic covenant continued.' },
        ],
      },
      {
        motherId: 'keturah',
        members: [
          { id: 'zimran', name: 'Zimran', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'First son of Abraham and Keturah.' },
          { id: 'jokshan', name: 'Jokshan', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'Father of Sheba and Dedan.' },
          { id: 'medan', name: 'Medan', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'Third son of Abraham and Keturah.' },
          { id: 'midian', name: 'Midian', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'Ancestor of the Midianites (Jethro, Zipporah).' },
          { id: 'ishbak', name: 'Ishbak', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'Fifth son of Abraham and Keturah.' },
          { id: 'shuah', name: 'Shuah', sex: 'M', ref: 'Gen 25:2', book: 'Genesis', chapter: 25, verse: 2, note: 'Sixth son of Abraham and Keturah (ancestor of Bildad the Shuhite).' },
        ],
      },
    ],
  },
  isaac: {
    anchorId: 'isaac',
    title: 'House of Isaac (Genesis 25)',
    spouses: [
      { id: 'rebekah', name: 'Rebekah', sex: 'F', role: 'wife', ref: 'Gen 24:67', book: 'Genesis', chapter: 24, verse: 67, messianic: true, note: 'Sister of Laban; mother of twin nations Esau and Jacob.' },
    ],
    children: [
      {
        motherId: 'rebekah',
        members: [
          { id: 'esau', name: 'Esau (Edom)', sex: 'M', role: 'firstborn twin', ref: 'Gen 25:25', book: 'Genesis', chapter: 25, verse: 25, note: 'Ancestor of the Edomites.' },
          { id: 'jacob-k', name: 'Jacob (Israel)', sex: 'M', role: 'covenant twin', ref: 'Gen 25:26', book: 'Genesis', chapter: 25, verse: 26, messianic: true, note: 'Renamed Israel; father of the twelve tribes.' },
        ],
      },
    ],
  },
  jacob: {
    anchorId: 'jacob',
    title: 'Twelve Tribes of Israel (Genesis 29–35)',
    spouses: [
      { id: 'leah', name: 'Leah', sex: 'F', role: 'wife', ref: 'Gen 29:31', book: 'Genesis', chapter: 29, verse: 31, messianic: true, note: 'Mother of Judah, Levi, and four other tribes.' },
      { id: 'zilpah', name: 'Zilpah', sex: 'F', role: 'handmaid', ref: 'Gen 30:9', book: 'Genesis', chapter: 30, verse: 9, note: 'Mother of Gad and Asher.' },
      { id: 'bilhah', name: 'Bilhah', sex: 'F', role: 'handmaid', ref: 'Gen 30:3', book: 'Genesis', chapter: 30, verse: 3, note: 'Mother of Dan and Naphtali.' },
      { id: 'rachel', name: 'Rachel', sex: 'F', role: 'wife', ref: 'Gen 30:22', book: 'Genesis', chapter: 30, verse: 22, note: 'Beloved wife; mother of Joseph and Benjamin.' },
    ],
    children: [
      {
        motherId: 'leah',
        members: [
          { id: 'reuben', name: 'Reuben', sex: 'M', ref: 'Gen 29:32', book: 'Genesis', chapter: 29, verse: 32, note: 'Firstborn of Jacob.' },
          { id: 'simeon', name: 'Simeon', sex: 'M', ref: 'Gen 29:33', book: 'Genesis', chapter: 29, verse: 33, note: 'Second son of Jacob.' },
          { id: 'levi', name: 'Levi', sex: 'M', role: 'priestly tribe', ref: 'Gen 29:34', book: 'Genesis', chapter: 29, verse: 34, note: 'Ancestor of Moses, Aaron, and the Levitical priesthood.' },
          { id: 'judah-k', name: 'Judah', sex: 'M', role: 'royal tribe', ref: 'Gen 49:10', book: 'Genesis', chapter: 49, verse: 10, messianic: true, note: 'Scepter tribe of David and Jesus Christ.' },
          { id: 'issachar', name: 'Issachar', sex: 'M', ref: 'Gen 30:18', book: 'Genesis', chapter: 30, verse: 18, note: 'Fifth son of Leah.' },
          { id: 'zebulun', name: 'Zebulun', sex: 'M', ref: 'Gen 30:20', book: 'Genesis', chapter: 30, verse: 20, note: 'Sixth son of Leah.' },
          { id: 'dinah', name: 'Dinah', sex: 'F', ref: 'Gen 30:21', book: 'Genesis', chapter: 30, verse: 21, note: 'Daughter of Jacob and Leah.' },
        ],
      },
      {
        motherId: 'zilpah',
        members: [
          { id: 'gad', name: 'Gad', sex: 'M', ref: 'Gen 30:11', book: 'Genesis', chapter: 30, verse: 11, note: 'Seventh son of Jacob; tribe east of Jordan.' },
          { id: 'asher', name: 'Asher', sex: 'M', ref: 'Gen 30:13', book: 'Genesis', chapter: 30, verse: 13, note: 'Eighth son of Jacob; olive-rich northern coastal tribe.' },
        ],
      },
      {
        motherId: 'bilhah',
        members: [
          { id: 'dan', name: 'Dan', sex: 'M', ref: 'Gen 30:6', book: 'Genesis', chapter: 30, verse: 6, note: 'Fifth son of Jacob; tribe of Samson.' },
          { id: 'naphtali', name: 'Naphtali', sex: 'M', ref: 'Gen 30:8', book: 'Genesis', chapter: 30, verse: 8, note: 'Sixth son of Jacob; Galilean tribe.' },
        ],
      },
      {
        motherId: 'rachel',
        members: [
          { id: 'joseph-ot', name: 'Joseph', sex: 'M', role: 'Ephraim & Manasseh', ref: 'Gen 30:24', book: 'Genesis', chapter: 30, verse: 24, note: 'Preserved Israel in Egypt; double portion tribes.' },
          { id: 'benjamin', name: 'Benjamin', sex: 'M', ref: 'Gen 35:18', book: 'Genesis', chapter: 35, verse: 18, note: 'Youngest son; tribe of King Saul and Paul.' },
        ],
      },
    ],
  },
  jesse: {
    anchorId: 'jesse',
    title: 'Jesse’s Family (1 Sam 16:1–10; 1 Chr 2:13–17)',
    spouses: [
      { id: 'jesse-wife', name: 'Jesse’s Wife', sex: 'F', role: 'mother', ref: '1 Sam 17:12', book: '1 Samuel', chapter: 17, verse: 12, note: 'Mother of David and his seven brothers.' },
    ],
    children: [
      {
        motherId: 'jesse-wife',
        members: [
          { id: 'eliab', name: 'Eliab', sex: 'M', role: '1st son', ref: '1 Sam 16:6', book: '1 Samuel', chapter: 16, verse: 6, note: 'Eldest son of Jesse.' },
          { id: 'abinadab', name: 'Abinadab', sex: 'M', role: '2nd son', ref: '1 Sam 16:8', book: '1 Samuel', chapter: 16, verse: 8, note: 'Second son of Jesse.' },
          { id: 'shimea', name: 'Shimea', sex: 'M', role: '3rd son', ref: '1 Sam 16:9', book: '1 Samuel', chapter: 16, verse: 9, note: 'Third son of Jesse (Shammah).' },
          { id: 'nethanel', name: 'Nethanel', sex: 'M', role: '4th son', ref: '1 Chr 2:14', book: '1 Chronicles', chapter: 2, verse: 14, note: 'Fourth son of Jesse.' },
          { id: 'raddai', name: 'Raddai', sex: 'M', role: '5th son', ref: '1 Chr 2:14', book: '1 Chronicles', chapter: 2, verse: 14, note: 'Fifth son of Jesse.' },
          { id: 'ozem', name: 'Ozem', sex: 'M', role: '6th son', ref: '1 Chr 2:15', book: '1 Chronicles', chapter: 2, verse: 15, note: 'Sixth son of Jesse.' },
          { id: 'zeruiah', name: 'Zeruiah', sex: 'F', role: 'sister', ref: '1 Chr 2:16', book: '1 Chronicles', chapter: 2, verse: 16, note: 'Sister of David; mother of Joab, Abishai, and Asahel.' },
          { id: 'david-k', name: 'David', sex: 'M', role: '7th/youngest son', ref: '1 Sam 16:11', book: '1 Samuel', chapter: 16, verse: 11, messianic: true, note: 'Anointed King of Israel; ancestor of both Matthew & Luke lines.' },
          { id: 'abigail-sis', name: 'Abigail', sex: 'F', role: 'sister', ref: '1 Chr 2:16', book: '1 Chronicles', chapter: 2, verse: 16, note: 'Sister of David; mother of Amasa.' },
        ],
      },
    ],
  },
  david: {
    anchorId: 'david',
    title: 'David’s Family (2 Sam 3, 5, 11; 1 Chr 3:1–9)',
    spouses: [
      { id: 'michal', name: 'Michal', sex: 'F', role: 'wife', ref: '1 Sam 18:27', book: '1 Samuel', chapter: 18, verse: 27, note: 'Daughter of King Saul; had no children.' },
      { id: 'ahinoam', name: 'Ahinoam', sex: 'F', role: 'wife', ref: '1 Sam 25:43', book: '1 Samuel', chapter: 25, verse: 43, note: 'Mother of Amnon.' },
      { id: 'abigail-w', name: 'Abigail', sex: 'F', role: 'wife', ref: '1 Sam 25:42', book: '1 Samuel', chapter: 25, verse: 42, note: 'Mother of Chileab (Daniel).' },
      { id: 'maacah', name: 'Maacah', sex: 'F', role: 'wife', ref: '2 Sam 3:3', book: '2 Samuel', chapter: 3, verse: 3, note: 'Princess of Geshur; mother of Absalom and Tamar.' },
      { id: 'haggith', name: 'Haggith', sex: 'F', role: 'wife', ref: '2 Sam 3:4', book: '2 Samuel', chapter: 3, verse: 4, note: 'Mother of Adonijah.' },
      { id: 'abital', name: 'Abital', sex: 'F', role: 'wife', ref: '2 Sam 3:4', book: '2 Samuel', chapter: 3, verse: 4, note: 'Mother of Shephatiah.' },
      { id: 'eglah', name: 'Eglah', sex: 'F', role: 'wife', ref: '2 Sam 3:5', book: '2 Samuel', chapter: 3, verse: 5, note: 'Mother of Ithream.' },
      { id: 'bathsheba', name: 'Bathsheba', sex: 'F', role: 'wife', ref: '2 Sam 11:3', book: '2 Samuel', chapter: 11, verse: 3, messianic: true, note: 'Mother of Shammua, Shobab, Nathan (Luke), and Solomon (Matthew).' },
      { id: 'concubines', name: 'Other Wives & Concubines', sex: 'F', role: 'wives', ref: '1 Chr 3:9', book: '1 Chronicles', chapter: 3, verse: 9, note: 'Mothers of nine other named sons in Jerusalem.' },
    ],
    children: [
      { motherId: 'ahinoam', members: [{ id: 'amnon', name: 'Amnon', sex: 'M', ref: '2 Sam 3:2', book: '2 Samuel', chapter: 3, verse: 2, note: 'Firstborn of David at Hebron.' }] },
      { motherId: 'abigail-w', members: [{ id: 'chileab', name: 'Chileab (Daniel)', sex: 'M', ref: '2 Sam 3:3', book: '2 Samuel', chapter: 3, verse: 3, note: 'Second son of David.' }] },
      { motherId: 'maacah', members: [{ id: 'absalom', name: 'Absalom', sex: 'M', ref: '2 Sam 3:3', book: '2 Samuel', chapter: 3, verse: 3, note: 'Third son of David.' }] },
      { motherId: 'haggith', members: [{ id: 'adonijah', name: 'Adonijah', sex: 'M', ref: '2 Sam 3:4', book: '2 Samuel', chapter: 3, verse: 4, note: 'Fourth son of David.' }] },
      { motherId: 'abital', members: [{ id: 'shephatiah', name: 'Shephatiah', sex: 'M', ref: '2 Sam 3:4', book: '2 Samuel', chapter: 3, verse: 4, note: 'Fifth son of David.' }] },
      { motherId: 'eglah', members: [{ id: 'ithream', name: 'Ithream', sex: 'M', ref: '2 Sam 3:5', book: '2 Samuel', chapter: 3, verse: 5, note: 'Sixth son of David.' }] },
      {
        motherId: 'bathsheba',
        members: [
          { id: 'shammua', name: 'Shammua', sex: 'M', ref: '1 Chr 3:5', book: '1 Chronicles', chapter: 3, verse: 5, note: 'Son of David and Bathsheba in Jerusalem.' },
          { id: 'shobab', name: 'Shobab', sex: 'M', ref: '1 Chr 3:5', book: '1 Chronicles', chapter: 3, verse: 5, note: 'Son of David and Bathsheba.' },
          { id: 'nathan-k', name: 'Nathan', sex: 'M', role: 'Luke 3 line', ref: 'Luke 3:31', book: 'Luke', chapter: 3, verse: 31, messianic: true, note: 'Son of David & Bathsheba; biological ancestor of Mary.' },
          { id: 'solomon-k', name: 'Solomon', sex: 'M', role: 'Matt 1 line', ref: '1 Kgs 1:39', book: '1 Kings', chapter: 1, verse: 39, messianic: true, note: 'King of Israel; legal royal ancestor of Joseph.' },
        ],
      },
      {
        motherId: 'concubines',
        members: [
          { id: 'tamar-d', name: 'Tamar', sex: 'F', role: 'daughter', ref: '1 Chr 3:9', book: '1 Chronicles', chapter: 3, verse: 9, note: 'Named sister of Absalom and daughter of David.' },
          { id: 'ibhar', name: 'Ibhar', sex: 'M', ref: '1 Chr 3:6', book: '1 Chronicles', chapter: 3, verse: 6, note: 'Son of David born in Jerusalem.' },
          { id: 'elishama1', name: 'Elishama', sex: 'M', ref: '1 Chr 3:6', book: '1 Chronicles', chapter: 3, verse: 6, note: 'Son of David born in Jerusalem.' },
          { id: 'eliphelet1', name: 'Eliphelet', sex: 'M', ref: '1 Chr 3:6', book: '1 Chronicles', chapter: 3, verse: 6, note: 'Son of David born in Jerusalem.' },
          { id: 'nogah', name: 'Nogah', sex: 'M', ref: '1 Chr 3:7', book: '1 Chronicles', chapter: 3, verse: 7, note: 'Son of David born in Jerusalem.' },
          { id: 'nepheg', name: 'Nepheg', sex: 'M', ref: '1 Chr 3:7', book: '1 Chronicles', chapter: 3, verse: 7, note: 'Son of David born in Jerusalem.' },
          { id: 'japhia', name: 'Japhia', sex: 'M', ref: '1 Chr 3:7', book: '1 Chronicles', chapter: 3, verse: 7, note: 'Son of David born in Jerusalem.' },
          { id: 'eliada', name: 'Eliada', sex: 'M', ref: '1 Chr 3:8', book: '1 Chronicles', chapter: 3, verse: 8, note: 'Son of David born in Jerusalem.' },
        ],
      },
    ],
  },
  judah: {
    anchorId: 'judah',
    title: 'House of Judah (Genesis 38; 1 Chr 2:3–4)',
    spouses: [
      { id: 'shua-d', name: 'Daughter of Shua', sex: 'F', role: 'wife', ref: 'Gen 38:2', book: 'Genesis', chapter: 38, verse: 2, note: 'Mother of Er, Onan, and Shelah.' },
      { id: 'tamar-j', name: 'Tamar', sex: 'F', role: 'mother of twins', ref: 'Gen 38:27', book: 'Genesis', chapter: 38, verse: 27, messianic: true, note: 'Mother of twin sons Perez and Zerah; named in Matthew 1:3.' },
    ],
    children: [
      {
        motherId: 'shua-d',
        members: [
          { id: 'er', name: 'Er', sex: 'M', ref: 'Gen 38:3', book: 'Genesis', chapter: 38, verse: 3, note: 'Firstborn of Judah.' },
          { id: 'onan', name: 'Onan', sex: 'M', ref: 'Gen 38:4', book: 'Genesis', chapter: 38, verse: 4, note: 'Second son of Judah.' },
          { id: 'shelah', name: 'Shelah', sex: 'M', ref: 'Gen 38:5', book: 'Genesis', chapter: 38, verse: 5, note: 'Third son of Judah; ancestor of the Shelanite clan.' },
        ],
      },
      {
        motherId: 'tamar-j',
        members: [
          { id: 'perez-k', name: 'Perez', sex: 'M', role: 'messianic twin', ref: 'Gen 38:29', book: 'Genesis', chapter: 38, verse: 29, messianic: true, note: 'Ancestor of Boaz, David, and Jesus.' },
          { id: 'zerah', name: 'Zerah', sex: 'M', role: 'twin', ref: 'Gen 38:30', book: 'Genesis', chapter: 38, verse: 30, note: 'Twin brother marked with the scarlet thread.' },
        ],
      },
    ],
  },
};
