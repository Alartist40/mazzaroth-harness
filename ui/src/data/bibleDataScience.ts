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
