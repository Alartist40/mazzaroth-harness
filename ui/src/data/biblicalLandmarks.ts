export interface BiblicalLandmark {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  scriptures: string;
  era: string;
  image: string;
  description: string;
}

export const BIBLICAL_LANDMARKS: BiblicalLandmark[] = [
  {
    id: 'jerusalem',
    name: 'Jerusalem & Temple Mount',
    region: 'Judea',
    lat: 31.7781,
    lon: 35.2354,
    scriptures: '2 Sam 5:7 · 1 Kings 6 · Luke 19:41',
    era: 'United Kingdom – Gospels',
    image: '/resources/landmarks/jerusalem.jpeg',
    description:
      'Ancient Jebusite hilltop captured by King David (~1000 BC) and crowned by Solomon’s Temple on Mount Moriah. The spiritual capital of Israel, scene of Christ’s Passion, resurrection, and Pentecost.',
  },
  {
    id: 'bethlehem',
    name: 'Bethlehem (Ephrathah)',
    region: 'Judea',
    lat: 31.7054,
    lon: 35.2024,
    scriptures: 'Ruth 1:22 · Micah 5:2 · Luke 2:4–7',
    era: 'Patriarchs – Nativity',
    image: '/resources/landmarks/bethlehem.jpeg',
    description:
      'Hilltop town 9 km south of Jerusalem meaning "House of Bread." Ancestral home of Ruth, Boaz, and King David, and the prophesied birthplace of Jesus the Messiah.',
  },
  {
    id: 'nazareth',
    name: 'Nazareth Ridge',
    region: 'Lower Galilee',
    lat: 32.7021,
    lon: 35.2978,
    scriptures: 'Luke 1:26 · Matt 2:23 · Luke 4:16',
    era: 'Gospels',
    image: '/resources/landmarks/nazareth.jpeg',
    description:
      'Secluded limestone basin overlooking the Jezreel Valley where Gabriel appeared to Mary and where Jesus grew up, worked as a tekton (carpenter), and preached His inaugural synagogue sermon.',
  },
  {
    id: 'galilee',
    name: 'Sea of Galilee (Kinneret)',
    region: 'Galilee',
    lat: 32.8231,
    lon: 35.5831,
    scriptures: 'Matt 4:18 · Mark 4:39 · John 21:1',
    era: 'Ministry of Christ',
    image: '/resources/landmarks/galilee.jpeg',
    description:
      'Freshwater harp-shaped lake 212 meters below sea level surrounded by steep hills prone to sudden squalls. Center of Jesus’ Galilean ministry, calming the storm, and calling the fishermen.',
  },
  {
    id: 'capernaum',
    name: 'Capernaum ("Town of Jesus")',
    region: 'North Shore, Galilee',
    lat: 32.8803,
    lon: 35.5753,
    scriptures: 'Matt 4:13 · Mark 2:1 · John 6:59',
    era: 'Gospels',
    image: '/resources/landmarks/capernaum.jpeg',
    description:
      'Fishing and customs hub along the Via Maris trade route that served as Jesus’ base of operations in Galilee—home to Peter’s house and the Bread of Life discourse.',
  },
  {
    id: 'jericho',
    name: 'Ancient Jericho (Tel es-Sultan)',
    region: 'Jordan Valley',
    lat: 31.8711,
    lon: 35.4444,
    scriptures: 'Josh 6:20 · 2 Kings 2:19 · Luke 19:1',
    era: 'Conquest – Gospels',
    image: '/resources/landmarks/jericho.jpeg',
    description:
      'Oasis city beside Elisha’s Spring at 258 m below sea level—one of the oldest walled cities on earth. First city taken by Israel after crossing the Jordan, and site of Zacchaeus’ sycamore tree.',
  },
  {
    id: 'mount_sinai',
    name: 'Mount Sinai (Horeb)',
    region: 'Sinai Peninsula',
    lat: 28.5392,
    lon: 33.975,
    scriptures: 'Exod 19–20 · 1 Kings 19:8 · Gal 4:25',
    era: 'Exodus',
    image: '/resources/landmarks/mount_sinai.jpeg',
    description:
      'Granite massif in the southern Sinai wilderness where Moses beheld the burning bush, Israel received the Ten Commandments, and the Tabernacle blueprint was revealed.',
  },
  {
    id: 'mount_carmel',
    name: 'Mount Carmel Ridge',
    region: 'Northern Israel',
    lat: 32.7381,
    lon: 35.0442,
    scriptures: '1 Kings 18:20–39 · Isa 35:2',
    era: 'Divided Kingdom',
    image: '/resources/landmarks/mount_carmel.jpeg',
    description:
      'Forested coastal headland rising above the Mediterranean and Kishon plain, where Elijah confronted the 450 prophets of Baal and fire fell from heaven.',
  },
  {
    id: 'beersheba',
    name: 'Beersheba ("Well of the Oath")',
    region: 'Negev Desert',
    lat: 31.2449,
    lon: 34.8406,
    scriptures: 'Gen 21:31 · Gen 26:33 · 1 Sam 3:20',
    era: 'Patriarchs',
    image: '/resources/landmarks/beersheba.jpeg',
    description:
      'Southernmost frontier oasis of biblical Israel ("from Dan to Beersheba"), where Abraham and Isaac dug covenant wells and planted a tamarisk tree.',
  },
  {
    id: 'damascus',
    name: 'Damascus (Straight Street)',
    region: 'Syria',
    lat: 33.5102,
    lon: 36.3095,
    scriptures: 'Gen 15:2 · 2 Kings 5 · Acts 9:3–11',
    era: 'Patriarchs – Apostolic',
    image: '/resources/landmarks/damascus.jpeg',
    description:
      'Ancient oasis caravan city at the foot of Mount Hermon. Scene of Saul of Tarsus’ blinding vision on the Damascus road and his baptism in the house on Straight Street.',
  },
  {
    id: 'babylon',
    name: 'Ancient Babylon (Euphrates)',
    region: 'Mesopotamia',
    lat: 32.5364,
    lon: 44.4208,
    scriptures: 'Gen 11:9 · Dan 1–5 · Rev 18',
    era: 'Exile & Prophetic',
    image: '/resources/landmarks/babylon.jpeg',
    description:
      'Monumental brick capital straddling the Euphrates River under Nebuchadnezzar II—setting of the Fiery Furnace, the Writing on the Wall, and Daniel’s prophetic visions.',
  },
  {
    id: 'patmos',
    name: 'Isle of Patmos',
    region: 'Aegean Sea',
    lat: 37.309,
    lon: 26.547,
    scriptures: 'Rev 1:9',
    era: 'Apostolic / Revelation',
    image: '/resources/landmarks/patmos.jpeg',
    description:
      'Rocky volcanic island in the Dodecanese where the Apostle John was exiled under Roman rule and received the apocalyptic visions of the Book of Revelation.',
  },
];

export interface JourneyStop {
  name: string;
  lat: number;
  lon: number;
  ref: string;
  note: string;
}

export interface JourneyStop {
  name: string;
  lat: number;
  lon: number;
  ref: string;
  note: string;
  year?: string;
  elevationM?: number;
  terrainType?: 'desert' | 'mountain' | 'coast' | 'sea' | 'valley' | 'city';
  transport?: 'foot' | 'boat' | 'donkey' | 'ship' | 'camel';
  context?: string;
  archaeology?: string;
  reflection?: string;
}

export interface BiblicalJourney {
  id: string;
  name: string;
  era: string;
  color: string;
  stops: JourneyStop[];
}

export const BIBLICAL_JOURNEYS: BiblicalJourney[] = [
  {
    id: 'jesus_ministry',
    name: 'Ministry of Jesus (Detailed Trail)',
    era: 'Gospels (~4 BC – 30 AD)',
    color: '#F0CC66',
    stops: [
      { name: 'Bethlehem (Nativity)', lat: 31.7054, lon: 35.2024, ref: 'Luke 2:4–7', note: 'Birthplace of Jesus in Judea; shepherds and Magi visit.' },
      { name: 'Nazareth Ridge', lat: 32.7021, lon: 35.2978, ref: 'Luke 2:39 · 4:16', note: 'Childhood home and inaugural synagogue reading from Isaiah 61.' },
      { name: 'Bethabara (Jordan River)', lat: 31.8367, lon: 35.5469, ref: 'Matt 3:13–17', note: 'Baptism by John the Baptist; descent of the Spirit.' },
      { name: 'Judean Wilderness', lat: 31.848, lon: 35.421, ref: 'Matt 4:1–11', note: 'Forty days of fasting and triumph over temptation.' },
      { name: 'Cana of Galilee', lat: 32.7469, lon: 35.3389, ref: 'John 2:1–11', note: 'First sign: turning water into wine at the wedding feast.' },
      { name: 'Capernaum (North Shore)', lat: 32.8803, lon: 35.5753, ref: 'Matt 4:13 · Mark 2:1', note: 'Galilean headquarters; Peter’s house and healing of the paralytic.' },
      { name: 'Sea of Galilee & Bethsaida', lat: 32.8231, lon: 35.5831, ref: 'Mark 4:39 · Luke 9:10', note: 'Calmed the storm, walked on water, and fed the five thousand.' },
      { name: 'Caesarea Philippi (Hermon)', lat: 33.2484, lon: 35.6944, ref: 'Matt 16:13–18', note: 'Peter’s confession: "You are the Christ, the Son of the living God."' },
      { name: 'Sychar (Jacob’s Well, Samaria)', lat: 32.2094, lon: 35.2853, ref: 'John 4:5–26', note: 'Discourse on Living Water with the Samaritan woman.' },
      { name: 'Jericho Oasis', lat: 31.8711, lon: 35.4444, ref: 'Luke 19:1–10', note: 'Restored blind Bartimaeus and dined at Zacchaeus’ house.' },
      { name: 'Bethany (Mount of Olives)', lat: 31.7717, lon: 35.2614, ref: 'John 11:1–44', note: 'Home of Mary, Martha, and Lazarus; raising of Lazarus.' },
      { name: 'Jerusalem & Temple Mount', lat: 31.7781, lon: 35.2354, ref: 'Luke 19:41–24', note: 'Triumphal entry, Last Supper, Gethsemane, Cross, and Resurrection.' },
    ],
  },
  {
    id: 'exodus_route',
    name: 'The Exodus Route (Detailed Trail)',
    era: 'Exodus – Joshua (~1446–1406 BC)',
    color: '#4ECDC4',
    stops: [
      { name: 'Goshen / Rameses', lat: 30.788, lon: 31.832, ref: 'Exod 12:37', note: 'Departure from Egypt on Passover night.' },
      { name: 'Succoth (Wadi Tumilat)', lat: 30.553, lon: 32.098, ref: 'Exod 13:20', note: 'First encampment guided by the pillar of cloud and fire.' },
      { name: 'Red Sea Crossing (Bitter Lakes)', lat: 29.9668, lon: 32.5498, ref: 'Exod 14:21', note: 'Waters parted by a strong east wind; deliverance from Pharaoh.' },
      { name: 'Marah (Bitter Waters)', lat: 29.366, lon: 32.922, ref: 'Exod 15:23', note: 'Bitter spring made sweet by the tree cast into the water.' },
      { name: 'Elim Oasis (12 Springs)', lat: 29.152, lon: 33.128, ref: 'Exod 15:27', note: 'Encampment beside twelve springs and seventy palm trees.' },
      { name: 'Rephidim (Wadi Feiran)', lat: 28.715, lon: 33.619, ref: 'Exod 17:1–16', note: 'Water from the rock and victory over Amalek.' },
      { name: 'Mount Sinai (Horeb)', lat: 28.5392, lon: 33.975, ref: 'Exod 19–20', note: 'Ten Commandments spoken and Tabernacle pattern revealed.' },
      { name: 'Kadesh Barnea', lat: 30.648, lon: 34.422, ref: 'Num 13:26', note: 'Twelve spies sent into Canaan; wilderness sojourn.' },
      { name: 'Ezion-Geber (Gulf of Aqaba)', lat: 29.55, lon: 34.95, ref: 'Num 33:35', note: 'Southern turn skirting Edom toward the King’s Highway.' },
      { name: 'Mount Nebo / Plains of Moab', lat: 31.767, lon: 35.725, ref: 'Deut 34:1', note: 'Moses beheld the entire Promised Land from Pisgah.' },
      { name: 'Gilgal & Ancient Jericho', lat: 31.8711, lon: 35.4444, ref: 'Josh 4–6', note: 'Jordan River parted and Jericho’s walls collapsed.' },
    ],
  },
  {
    id: 'paul_third',
    name: "Paul's 3rd Missionary Journey (Land & Sea)",
    era: 'Acts 18:23–21:17 (~53–57 AD)',
    color: '#c084fc',
    stops: [
      { name: 'Antioch (Syria)', lat: 36.202, lon: 36.16, ref: 'Acts 18:22', note: 'Sending church where disciples were first called Christians.' },
      { name: 'Tarsus (Cilician Gates)', lat: 36.916, lon: 34.895, ref: 'Acts 18:23', note: 'Overland climb through the Taurus mountain pass.' },
      { name: 'Iconium & Galatia', lat: 37.871, lon: 32.484, ref: 'Acts 18:23', note: 'Strengthened all the disciples across Galatia and Phrygia.' },
      { name: 'Ephesus (Asia)', lat: 37.9411, lon: 27.3419, ref: 'Acts 19:1–20', note: 'Three years teaching daily in the lecture hall of Tyrannus.' },
      { name: 'Troas (Aegean Port)', lat: 39.757, lon: 26.162, ref: '2 Cor 2:12', note: 'Coastal crossing into Macedonia.' },
      { name: 'Philippi (Via Egnatia)', lat: 41.013, lon: 24.287, ref: 'Acts 20:1–6', note: 'Encouraged the Macedonian believers along the Roman highway.' },
      { name: 'Thessalonica', lat: 40.6401, lon: 22.9444, ref: 'Acts 20:2', note: 'Pastoral visit en route to Achaia.' },
      { name: 'Corinth (Achaia)', lat: 37.9056, lon: 22.8789, ref: 'Acts 20:2–3', note: 'Wintered three months and wrote the Epistle to the Romans.' },
      { name: 'Troas (Return Voyage)', lat: 39.757, lon: 26.162, ref: 'Acts 20:6–12', note: 'Midnight fellowship and raising of Eutychus.' },
      { name: 'Miletus', lat: 37.5306, lon: 27.2781, ref: 'Acts 20:17–38', note: 'Tearful farewell charge to the Ephesian elders.' },
      { name: 'Rhodes & Patara', lat: 36.434, lon: 28.217, ref: 'Acts 21:1', note: 'Boarded a merchant ship crossing the open Mediterranean.' },
      { name: 'Tyre & Caesarea Maritima', lat: 32.5, lon: 34.89, ref: 'Acts 21:3–8', note: 'Seven days with disciples in Tyre; stayed with Philip in Caesarea.' },
      { name: 'Jerusalem', lat: 31.7781, lon: 35.2354, ref: 'Acts 21:17', note: 'Delivered the relief offering to the Judean church.' },
    ],
  },
  {
    id: 'abraham_call',
    name: "Abraham's Journey of Faith",
    era: 'Genesis 11–22 (~2091 BC)',
    color: '#34d399',
    stops: [
      { name: 'Ur of the Chaldees', lat: 30.9625, lon: 46.1031, ref: 'Gen 11:31', note: 'Departed Mesopotamia along the Euphrates valley.' },
      { name: 'Babylon / Euphrates Corridor', lat: 32.5364, lon: 44.4208, ref: 'Gen 11:31', note: 'Caravan route northwest along the Fertile Crescent.' },
      { name: 'Haran (Upper Mesopotamia)', lat: 36.865, lon: 39.031, ref: 'Gen 12:1–4', note: 'Received the covenant promise at age 75.' },
      { name: 'Damascus Oasis', lat: 33.5102, lon: 36.3095, ref: 'Gen 15:2', note: 'Ancient caravan crossroads on the way to Canaan.' },
      { name: 'Shechem (Oak of Moreh)', lat: 32.213, lon: 35.282, ref: 'Gen 12:6–7', note: 'First altar built in the Promised Land.' },
      { name: 'Bethel & Ai Ridge', lat: 31.941, lon: 35.222, ref: 'Gen 12:8', note: 'Pitched tent between Bethel and Ai and called on the Lord.' },
      { name: 'Hebron (Oaks of Mamre)', lat: 31.5326, lon: 35.0998, ref: 'Gen 13:18 · 18:1', note: 'Long-term encampment; three heavenly visitors.' },
      { name: 'Beersheba ("Well of the Oath")', lat: 31.2449, lon: 34.8406, ref: 'Gen 21:31–33', note: 'Planted a tamarisk tree and dug the covenant well.' },
    ],
  },
  {
    id: 'elijah_flight',
    name: "Elijah's Flight",
    era: '1 Kings 18–19 (~850 BC)',
    color: '#fb923c',
    stops: [
      { name: 'Mount Carmel', lat: 32.731, lon: 35.043, ref: '1 Kings 18:19–39', note: 'Fire fell from heaven before 450 prophets of Baal.', year: '~850 BC', elevationM: 525, terrainType: 'mountain', transport: 'foot', context: 'Climactic showdown during Ahab’s three-year drought in northern Israel.', archaeology: 'El-Muhraka traditional site commands views across the Jezreel Valley to the Mediterranean.', reflection: 'Where do you need bold faith to stand alone for truth?' },
      { name: 'Jezreel Valley', lat: 32.56, lon: 35.33, ref: '1 Kings 18:46–19:3', note: 'Elijah outran Ahab’s chariot ahead of the storm, then fled Jezebel’s threat.', year: '~850 BC', elevationM: 100, terrainType: 'valley', transport: 'foot', context: 'Royal winter palace of Ahab and Jezebel on the fertile plain.', archaeology: 'Excavations uncovered ninth-century fortifications and casemate walls.', reflection: 'Why do moments of deepest exhaustion often follow great victories?' },
      { name: 'Beersheba', lat: 31.2449, lon: 34.8406, ref: '1 Kings 19:3–8', note: 'Left his servant and rested beneath a broom tree; fed by an angel.', year: '~850 BC', elevationM: 260, terrainType: 'desert', transport: 'foot', context: 'Southernmost settled town of Judah bordering the Negev wilderness.', archaeology: 'Tel Be’er Sheva preserves an Iron Age four-chambered gate and deep water shaft.', reflection: 'How does God meet physical and emotional fatigue before giving new direction?' },
      { name: 'Mount Horeb (Sinai)', lat: 28.5392, lon: 33.9749, ref: '1 Kings 19:8–18', note: 'Forty days’ journey to God’s mountain; heard the still small voice.', year: '~850 BC', elevationM: 2285, terrainType: 'mountain', transport: 'foot', context: 'Same sacred range where Moses received the covenant centuries earlier.', archaeology: 'Granite massif of Jebel Musa dominates southern Sinai at 2,285 meters.', reflection: 'When did God speak softly rather than through wind, quake, or fire?' },
      { name: 'Wilderness of Damascus', lat: 33.5102, lon: 36.3095, ref: '1 Kings 19:15', note: 'Commissioned to anoint Hazael, Jehu, and Elisha as successor.', year: '~850 BC', elevationM: 680, terrainType: 'city', transport: 'foot', context: 'Major Aramean capital along the ancient King’s Highway.', archaeology: 'Straight Street corridor remains visible beneath the Old City.', reflection: 'How does renewing your calling restore courage and purpose?' },
    ],
  },
  {
    id: 'david_exile',
    name: "David's Exile",
    era: '1 Samuel 21–2 Samuel 5 (~1012 BC)',
    color: '#f472b6',
    stops: [
      { name: 'Bethlehem Hills', lat: 31.7054, lon: 35.2024, ref: '1 Sam 16:1–13', note: 'Anointed by Samuel among the Judean sheepfolds.', year: '~1024 BC', elevationM: 775, terrainType: 'mountain', transport: 'foot', context: 'Quiet terraced hillside town 9 km south of Jerusalem.', reflection: 'God sees character in faithful service long before public recognition.' },
      { name: 'Nob (Priest City)', lat: 31.796, lon: 35.249, ref: '1 Sam 21:1–9', note: 'Received the consecrated bread and Goliath’s sword while fleeing Saul.', year: '~1012 BC', elevationM: 810, terrainType: 'mountain', transport: 'foot', context: 'Tabernacle site just northeast of Jerusalem on the ridge.', reflection: 'Honesty and mercy matter deeply under pressure.' },
      { name: 'Cave of Adullam', lat: 31.644, lon: 34.996, ref: '1 Sam 22:1–2', note: 'Refuge where 400 distressed men gathered around David.', year: '~1012 BC', elevationM: 340, terrainType: 'valley', transport: 'foot', context: 'Limestone cave system in the Shephelah foothills overlooking Elah.', reflection: 'How did leadership grow while caring for people in crisis?' },
      { name: 'En Gedi Cliffs', lat: 31.467, lon: 35.388, ref: '1 Sam 24:1–22', note: 'Spared Saul’s life in the canyon cave by the Dead Sea.', year: '~1011 BC', elevationM: -390, terrainType: 'desert', transport: 'foot', context: 'Spring-fed desert oasis carved into dramatic cliffs above the Dead Sea.', archaeology: 'Nahal David caves and waterfalls still shelter ibex and rock hyraxes.', reflection: 'What gives you strength to choose restraint over revenge?' },
      { name: 'Ziklag (Negev)', lat: 31.388, lon: 34.728, ref: '1 Sam 30:1–20', note: 'Encouraged himself in the Lord after the city burned; recovered all.', year: '~1010 BC', elevationM: 170, terrainType: 'desert', transport: 'foot', context: 'Border outpost on the edge of the western Negev.', reflection: 'Where do you turn first when everyone around you loses hope?' },
      { name: 'Hebron', lat: 31.5326, lon: 35.0998, ref: '2 Sam 2:1–4', note: 'Crowned king over Judah, then over all twelve tribes.', year: '~1010 BC', elevationM: 930, terrainType: 'mountain', transport: 'foot', context: 'Ancient patriarchal burial city high in the Judean hill country.', reflection: 'Patient trust shaped a servant-king before he wore the crown.' },
    ],
  },
  {
    id: 'nehemiah_wall',
    name: "Nehemiah's Wall",
    era: 'Nehemiah 1–12 (~445 BC)',
    color: '#38bdf8',
    stops: [
      { name: 'Susa (Persian Palace)', lat: 32.189, lon: 48.257, ref: 'Neh 1:1–2:6', note: 'Cupbearer wept, prayed, and received royal letters to rebuild.', year: '445 BC', elevationM: 87, terrainType: 'city', transport: 'camel', context: 'Winter capital of the Persian Empire under Artaxerxes I.', archaeology: 'French excavations revealed the Apadana throne room and glazed brick reliefs.', reflection: 'Bold prayer prepares the heart for decisive action.' },
      { name: 'Valley Gate', lat: 31.774, lon: 35.229, ref: 'Neh 2:13 · 3:13', note: 'Began the secret midnight inspection of Jerusalem’s broken walls.', year: '445 BC', elevationM: 710, terrainType: 'city', transport: 'donkey', context: 'Western gateway overlooking the Hinnom Valley.', reflection: 'Assess a broken situation honestly before announcing a plan.' },
      { name: 'Dung Gate', lat: 31.771, lon: 35.235, ref: 'Neh 2:13 · 3:14', note: 'Southernmost gate overlooking the Kidron and Tyropoeon confluence.', year: '445 BC', elevationM: 660, terrainType: 'city', transport: 'foot', context: 'Low point of the ancient City of David defenses.', reflection: 'Small, unglamorous duties keep an entire community healthy.' },
      { name: 'Water Gate', lat: 31.775, lon: 35.237, ref: 'Neh 3:26 · 8:1–3', note: 'Ezra later read the Law aloud here as the people rejoiced.', year: '444 BC', elevationM: 700, terrainType: 'city', transport: 'foot', context: 'Eastern plaza facing the Gihon Spring slope.', reflection: 'Rebuilding walls only matters when God’s Word rebuilds hearts.' },
      { name: 'Temple Mount', lat: 31.7781, lon: 35.2354, ref: 'Neh 6:15 · 12:27', note: 'Wall finished in 52 days; joyous dedication with choirs.', year: '445 BC', elevationM: 740, terrainType: 'mountain', transport: 'foot', context: 'Center of worship restored around Zerubbabel’s second temple.', reflection: 'Focused teamwork completes what critics call impossible.' },
    ],
  },
  {
    id: 'seven_churches',
    name: 'Seven Churches',
    era: 'Revelation 1–3 (~95 AD)',
    color: '#a78bfa',
    stops: [
      { name: 'Island of Patmos', lat: 37.319, lon: 26.544, ref: 'Rev 1:9–19', note: 'John exiled for the Word of God received the Revelation.', year: '~95 AD', elevationM: 269, terrainType: 'coast', transport: 'ship', context: 'Small rocky Aegean island used by Rome for political exiles.', reflection: 'Isolation cannot silence a clear vision of the risen Christ.' },
      { name: 'Ephesus', lat: 37.9411, lon: 27.3419, ref: 'Rev 2:1–7', note: 'Steadfast in doctrine yet urged to return to her first love.', year: '~95 AD', elevationM: 30, terrainType: 'coast', transport: 'ship', context: 'Major Roman port housing the Temple of Artemis and Great Theater.', archaeology: 'Marble Curetes Street and Library of Celsus remain remarkably intact.', reflection: 'Are we keeping love at the center of truth and service?' },
      { name: 'Smyrna', lat: 38.4237, lon: 27.1428, ref: 'Rev 2:8–11', note: 'Rich in spirit despite poverty and persecution; promised the crown of life.', year: '~95 AD', elevationM: 25, terrainType: 'coast', transport: 'foot', context: 'Ancient port (modern Izmir) famous for trade and loyalty to Rome.', reflection: 'True wealth is measured in faithfulness, not comfort.' },
      { name: 'Pergamum', lat: 39.132, lon: 27.184, ref: 'Rev 2:12–17', note: 'Acropolis fortress called to hold fast against compromise.', year: '~95 AD', elevationM: 335, terrainType: 'mountain', transport: 'foot', context: 'Dramatic hilltop capital famous for its 200,000-scroll library and Zeus altar.', reflection: 'Where does subtle cultural pressure ask us to compromise?' },
      { name: 'Thyatira', lat: 38.919, lon: 27.838, ref: 'Rev 2:18–29', note: 'Guild town commended for growing love, faith, and perseverance.', year: '~95 AD', elevationM: 95, terrainType: 'valley', transport: 'foot', context: 'Commercial hub known for purple dye and bronze-working trade guilds.', reflection: 'Daily work becomes witness when anchored in integrity.' },
      { name: 'Sardis', lat: 38.488, lon: 28.04, ref: 'Rev 3:1–6', note: 'Called to wake up and strengthen what remains.', year: '~95 AD', elevationM: 120, terrainType: 'valley', transport: 'foot', context: 'Once-wealthy Lydian capital twice conquered through overconfidence.', archaeology: 'Monumental Temple of Artemis and Roman synagogue survive in the valley.', reflection: 'Past reputation never replaces present spiritual alertness.' },
      { name: 'Philadelphia', lat: 38.348, lon: 28.516, ref: 'Rev 3:7–13', note: 'Little strength, faithful word—given an open door no one can shut.', year: '~95 AD', elevationM: 240, terrainType: 'valley', transport: 'foot', context: 'Earthquake-prone vineyard city positioned as a gateway to inland Anatolia.', reflection: 'Small faithful efforts open doors far beyond our own strength.' },
      { name: 'Laodicea', lat: 37.835, lon: 29.108, ref: 'Rev 3:14–22', note: 'Lukewarm wealthy city invited to open the door and dine with Christ.', year: '~95 AD', elevationM: 285, terrainType: 'city', transport: 'foot', context: 'Banking, black-wool, and eye-salve center piped lukewarm spring water from afar.', archaeology: 'Calcified stone aqueduct pipes illustrate the exact metaphor of Rev 3:16.', reflection: 'What self-sufficiency keeps us from welcoming Christ inside?' },
    ],
  },
  {
    id: 'reformation_heritage',
    name: 'Reformation Heritage',
    era: '1517 – 1863 AD',
    color: '#6FE0A4',
    stops: [
      { name: 'Wittenberg', lat: 51.866, lon: 12.643, ref: 'Rom 1:17', note: 'Martin Luther nailed the 95 Theses, sparking Sola Scriptura renewal.', year: '1517 AD', elevationM: 67, terrainType: 'city', transport: 'foot', context: 'University town along the Elbe where Scripture returned to the common reader.', reflection: 'How does personal Bible study reshape conscience and courage?' },
      { name: 'Worms', lat: 49.63, lon: 8.36, ref: 'Acts 5:29', note: 'Diet of Worms: "My conscience is captive to the Word of God."', year: '1521 AD', elevationM: 93, terrainType: 'city', transport: 'donkey', context: 'Imperial assembly demanding Luther recant his biblical convictions.', reflection: 'What anchors your conscience when truth is unpopular?' },
      { name: 'Geneva', lat: 46.204, lon: 6.143, ref: '2 Tim 3:16', note: 'Hub of Bible translation and refuge for Reformation scholars.', year: '1536 AD', elevationM: 375, terrainType: 'coast', transport: 'foot', context: 'Alpine lakeside city producing the Geneva Bible for ordinary households.', reflection: 'Why is accessible translation vital for every generation?' },
      { name: 'Battle Creek', lat: 42.321, lon: -85.179, ref: 'Rev 14:6–12', note: 'Printing, health reform, and education center of early Adventism.', year: '1855 AD', elevationM: 251, terrainType: 'city', transport: 'foot', context: 'Early hub launching Review & Herald publishing, sanitarium, and schools.', reflection: 'How do knowledge, health, and service reinforce one another?' },
    ],
  },
];
