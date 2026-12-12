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
    name: 'Ministry of Jesus',
    era: 'Gospels (~27–30 AD)',
    color: '#F0CC66',
    stops: [
      { name: 'Bethlehem', lat: 31.7054, lon: 35.2024, ref: 'Luke 2:4–7', note: 'Birthplace of Jesus the Messiah.' },
      { name: 'Nazareth', lat: 32.7021, lon: 35.2978, ref: 'Luke 4:16', note: 'Childhood home and synagogue sermon in Galilee.' },
      { name: 'Capernaum', lat: 32.8803, lon: 35.5753, ref: 'Matt 4:13', note: 'Galilean ministry headquarters by the northern shore.' },
      { name: 'Sea of Galilee', lat: 32.8231, lon: 35.5831, ref: 'Mark 4:39', note: 'Calmed the storm and called the fishermen.' },
      { name: 'Jericho', lat: 31.8711, lon: 35.4444, ref: 'Luke 19:1–10', note: 'Healed Bartimaeus and dined with Zacchaeus.' },
      { name: 'Jerusalem', lat: 31.7781, lon: 35.2354, ref: 'Luke 19:41–24', note: 'Triumphal entry, Passion, crucifixion, and resurrection.' },
    ],
  },
  {
    id: 'exodus_route',
    name: 'The Exodus Route',
    era: 'Exodus (~1446 BC)',
    color: '#4ECDC4',
    stops: [
      { name: 'Goshen (Rameses)', lat: 30.788, lon: 31.832, ref: 'Exod 12:37', note: 'Departure from Egypt on Passover night.' },
      { name: 'Red Sea Crossing', lat: 29.9668, lon: 32.5498, ref: 'Exod 14:21', note: 'Waters parted by a strong east wind.' },
      { name: 'Mount Sinai (Horeb)', lat: 28.5392, lon: 33.975, ref: 'Exod 19–20', note: 'Ten Commandments and Tabernacle pattern revealed.' },
      { name: 'Kadesh Barnea', lat: 30.648, lon: 34.422, ref: 'Num 13:26', note: 'Twelve spies sent into Canaan.' },
      { name: 'Mount Nebo / Plains of Moab', lat: 31.767, lon: 35.725, ref: 'Deut 34:1', note: 'Moses viewed the Promised Land.' },
      { name: 'Jericho', lat: 31.8711, lon: 35.4444, ref: 'Josh 6:20', note: 'Jordan crossed and walls fell down.' },
    ],
  },
  {
    id: 'paul_third',
    name: "Paul's 3rd Missionary Journey",
    era: 'Acts 18:23–21:17',
    color: '#c084fc',
    stops: [
      { name: 'Antioch (Syria)', lat: 36.202, lon: 36.16, ref: 'Acts 18:22', note: 'Sending church where believers were first called Christians.' },
      { name: 'Ephesus', lat: 37.9411, lon: 27.3419, ref: 'Acts 19:1–10', note: 'Three years teaching daily in the hall of Tyrannus.' },
      { name: 'Corinth', lat: 37.9056, lon: 22.8789, ref: 'Acts 20:2', note: 'Wrote the Epistle to the Romans during winter.' },
      { name: 'Troas', lat: 39.757, lon: 26.162, ref: 'Acts 20:6–12', note: 'Midnight assembly and raising of Eutychus.' },
      { name: 'Miletus', lat: 37.5306, lon: 27.2781, ref: 'Acts 20:17', note: 'Farewell address to the Ephesian elders.' },
      { name: 'Jerusalem', lat: 31.7781, lon: 35.2354, ref: 'Acts 21:17', note: 'Returned with offering for the Judean church.' },
    ],
  },
];
