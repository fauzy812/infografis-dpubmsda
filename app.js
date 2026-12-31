window.DPUB_APP = (function() {
  const MASTER_CACHE_KEY = "dpubmsda_master_cache_v10";
  const RECORDS_CACHE_PREFIX = "dpubmsda_records_cache_v1_";
  const PIN_SESSION_KEY = "dpubmsda_team_pin_v1";
  const ARCHIVE_STEP = 10;

  let cachedRecords = [];
  let visibleArchiveLimit = ARCHIVE_STEP;
  let lastSavedSignature = "";
  let currentConfig = null;
  let editingRecordId = null;
  let deferredInstallPrompt = null;

  const SIDOARJO_KECAMATAN = [
    "Sidoarjo", "Buduran", "Candi", "Porong", "Krembung", "Tulangan",
    "Tanggulangin", "Jabon", "Krian", "Balongbendo", "Wonoayu", "Tarik",
    "Prambon", "Taman", "Waru", "Gedangan", "Sedati", "Sukodono"
  ];

  const SIDOARJO_TYPO_MAP = [
    [/\btanggulagin\b/gi, "Tanggulangin"],
    [/\btangulangin\b/gi, "Tanggulangin"],
    [/\bwonoay\b/gi, "Wonoayu"],
    [/\bwono ayu\b/gi, "Wonoayu"],
    [/\bbalong bendo\b/gi, "Balongbendo"],
    [/\bsukodno\b/gi, "Sukodono"],
    [/\bgedangn\b/gi, "Gedangan"],
    [/\bbudurn\b/gi, "Buduran"],
    [/\bprambn\b/gi, "Prambon"],
    [/\bkrembug\b/gi, "Krembung"],
    [/\btulangn\b/gi, "Tulangan"],
    [/\bsemambug\b/gi, "Semambung"],
    [/\bbageluk\b/gi, "Bahgepuk"],
    [/\bafvoer\b/gi, "Afvour"],
    [/\bkec\.\s*/gi, "Kecamatan "],
    [/\bds\.\s*/gi, "Desa "],
    [/\bkel\.\s*/gi, "Kelurahan "],
    [/\bdsn\.\s*/gi, "Dusun "],
    [/\bjl\.\s*/gi, "Jalan "]
  ];

  const DEFAULT_HOLIDAYS = [
    { nama: "Hari Jadi Kabupaten Sidoarjo", mmdd: "01-31", preset: "Hari Jadi Sidoarjo" },
    { nama: "Hari Air Sedunia", mmdd: "03-22", preset: "Hari Air Sedunia" },
    { nama: "Hari Kartini", mmdd: "04-21", preset: "Hari Ibu Nasional" },
    { nama: "Hari Pendidikan Nasional", mmdd: "05-02", preset: "HUT RI" },
    { nama: "Hari Kebangkitan Nasional", mmdd: "05-20", preset: "HUT RI" },
    { nama: "Hari Lahir Pancasila", mmdd: "06-01", preset: "HUT RI" },
    { nama: "Hari Kemerdekaan Republik Indonesia (HUT RI)", mmdd: "08-17", preset: "HUT RI" },
    { nama: "Hari Perhubungan Nasional", mmdd: "09-17", preset: "Hari Bakti PU" },
    { nama: "Hari Kesaktian Pancasila", mmdd: "10-01", preset: "HUT RI" },
    { nama: "Hari Sumpah Pemuda", mmdd: "10-28", preset: "HUT RI" },
    { nama: "Hari Pahlawan Nasional", mmdd: "11-10", preset: "HUT RI" },
    { nama: "Hari Bakti Pekerjaan Umum (PU)", mmdd: "12-03", preset: "Hari Bakti PU" },
    { nama: "Hari Ibu Nasional", mmdd: "12-22", preset: "Hari Ibu Nasional" },
    { nama: "Tahun Baru Masehi", mmdd: "01-01", preset: "Hari Jadi Sidoarjo" }
  ];

  const DEFAULT_MASTER = {
    ASET_FLOW: [
      { nama: "Logo_SDA", en1: "@Logo_SDA", en2: "Logo Sumber Daya Air (Kiri Atas)" },
      { nama: "Logo_PU", en1: "@Logo_PU", en2: "Logo Pekerjaan Umum (Kanan Atas)" },
      { nama: "Logo_BerAKHLAK", en1: "@Logo_BerAKHLAK", en2: "Logo BerAKHLAK (Panel Putih Kanan Bawah)" },
      { nama: "Foto_Kadis", en1: "@Foto_Kadis", en2: "Foto Kepala Dinas (Referensi ke-4)" }
    ],
    DEFAULT_SETTING: [
      { nama: "TEMPLATE_JADWAL", en1: "Royal Classic DPUBMSDA (Flagship)", en2: "Template bawaan Jadwal Harian" },
      { nama: "GAYA_JADWAL", en1: "Anime / Studio Ghibli Cerah (Sesuai Contoh)", en2: "Gaya visual bawaan Jadwal Harian" },
      { nama: "RASIO_JADWAL", en1: "9:16 (Story IG / Reels / TikTok / Status WA)", en2: "Rasio bawaan Jadwal Harian" },
      { nama: "ROTASI_HARIAN", en1: "YA", en2: "Variasikan sudut kamera otomatis setiap hari (YA / TIDAK)" }
    ],
    CAMERA_VARIATIONS: [
      { nama: "Otomatis Rotasi Harian (Sesuai Tanggal)", en1: "AUTO" },
      { nama: "Heroik Sejajar Mata (Eye-Level Action)", en1: "eye-level heroic medium-wide angle focusing closely on the Satgas officers actively working in the foreground with clear facial expressions and crisp uniform details" },
      { nama: "Perspektif Agak Tinggi (Elevated Canal & Crew View)", en1: "slightly elevated three-quarter wide perspective showcasing both the clean length of the canal/road infrastructure and the coordinated teamwork of the Satgas crew" },
      { nama: "Cahaya Pagi Keemasan (Golden Morning Sunlight)", en1: "bright early-morning golden sunlight rays casting warm crisp highlights across the fieldwork scene, fluffy white clouds in a vivid blue sky, fresh energetic atmosphere" },
      { nama: "Fokus Alat & Progres Lapangan (Dynamic Equipment Angle)", en1: "dynamic low-to-eye-level angle emphasizing maintenance tools & crew activity in active operation beside the neat safety cones and Satgas personnel" }
    ],
    UNIT_BIDANG: [
      { nama: "Bidang Ketersediaan Sumber Daya Air" },
      { nama: "Bidang Ketahanan Drainase" },
      { nama: "Bidang Jalan dan Jembatan" },
      { nama: "UPTD Sumput" },
      { nama: "UPTD Porong" },
      { nama: "UPTD Prambon" },
      { nama: "UPTD Trosobo" },
      { nama: "Sekretariat" }
    ],
    JUDUL_CEPAT: [
      { nama: "Jadwal Satgas Alat Berat" },
      { nama: "Jadwal Tenaga Afvour UPTD Sumput" },
      { nama: "Jadwal Tenaga Afvour UPTD Porong" },
      { nama: "Jadwal Tenaga Afvour UPTD Prambon" },
      { nama: "Jadwal Tenaga Afvour UPTD Trosobo" },
      { nama: "Jadwal Satgas Afvour Wilayah Kota (Pasu Kota)" },
      { nama: "Jadwal Satgas Pembersihan Saluran Drainase" },
      { nama: "Jadwal Satgas Pembersihan Saluran Irigasi" },
      { nama: "Jadwal Satgas Jalan" }
    ],
    PRESET_ILUSTRASI: [
      {
        nama: "Satgas Alat Berat (Excavator & Dump Truck)",
        en1: 'Field officer wearing a bright yellow long-sleeve reflective uniform with bold text "Satgas DPUBMSDA" on the back and a yellow safety helmet, directing a large yellow hydraulic excavator dredging sediment, aquatic weeds, and trash from a canal into the bed of a yellow dump truck under a bright blue sky with fluffy clouds and green trees',
        en2: "Hari ini tim menurunkan alat berat (excavator) untuk melakukan pengerukan sedimen, tumbuhan air, dan sampah saluran agar kapasitas tampung air tetap optimal dan aliran lancar."
      },
      {
        nama: "Satgas Tenaga Afvour UPTD & Pasu Kota (Sabit, Cakar & Mesin Potong Rumput)",
        en1: 'Team of civic river maintenance workers wearing bright yellow long-sleeve work shirts with bold text "Satgas DPUBMSDA" on the back and yellow safety hats, actively clearing overgrown grass, weeds, and debris along a riverbank and afvour canal using sickles (sabit), rakes (cakar), and brush cutters (mesin potong rumput) in bright daylight',
        en2: "Hari ini tim lapangan melaksanakan pembersihan aliran sungai dan afvour dari rumput liar, tanaman air, serta sampah guna menjaga kelancaran aliran air di wilayah Kabupaten Sidoarjo."
      },
      {
        nama: "Satgas Drainase (Pembersihan Saluran & Karung Sampah)",
        en1: 'Team of drainage maintenance officers wearing bright yellow reflective work shirts with bold text "Satgas DPUBMSDA" on the back and yellow safety helmets, cleaning trash and sediment from urban drainage canals using sickles (sabit) and rakes (cakar) and loading the collected waste into sacks (karung) under bright daylight',
        en2: "Hari ini petugas melaksanakan pembersihan dan pengangkatan sampah serta sedimen pada saluran drainase untuk menjaga kelancaran aliran air dan mencegah genangan."
      },
      {
        nama: "Satgas Irigasi / SDA (Pembersihan Saluran Irigasi & Karung)",
        en1: 'Team of irrigation canal maintenance workers wearing bright yellow reflective work shirts with bold text "Satgas DPUBMSDA" on the back and yellow safety helmets, clearing aquatic weeds and debris from agricultural irrigation channels using sickles (sabit) and rakes (cakar) and placing the waste into sacks (karung) surrounded by lush green fields under bright sunny sky',
        en2: "Hari ini tim melaksanakan pembersihan gulma, rumput liar, dan sampah di jaringan saluran irigasi agar distribusi air ke lahan pertanian tetap terjaga lancar."
      },
      {
        nama: "Satgas Jalan (Penambalan Aspal & Stamper)",
        en1: 'Road repair crew wearing yellow safety helmets and bright yellow reflective vests with bold text "Satgas DPUBMSDA" on the back, patching damaged asphalt road pavement using a vibratory plate compactor (stamper) beside neat orange traffic cones under bright clear daylight',
        en2: "Hari ini tim melaksanakan pemeliharaan dan perbaikan perkerasan jalan (penambalan lubang/overlay) demi menjaga keamanan, kenyamanan, dan kelancaran mobilitas pengguna jalan."
      },
      {
        nama: "Satgas Jembatan & Bangunan Pelengkap",
        en1: 'Civic bridge maintenance crew wearing bright yellow reflective uniforms with bold text "Satgas DPUBMSDA" on the back and yellow safety helmets, inspecting, cleaning, and repairing concrete bridge railings and abutments over a clean river under bright sunny clouds',
        en2: "Hari ini tim melaksanakan pemeriksaan dan pemeliharaan struktur jembatan serta bangunan pelengkap jalan demi keselamatan dan kenyamanan masyarakat."
      },
      {
        nama: "Satgas Rumah Pompa & Pengendalian Banjir",
        en1: 'Technical flood-control officers wearing bright yellow reflective uniforms with bold text "Satgas DPUBMSDA" on the back and yellow safety helmets, operating and maintaining modern drainage water pumps beside a tidy canal embankment under bright clear daylight',
        en2: "Hari ini tim melaksanakan pemeliharaan dan kesiapsiagaan operasional rumah pompa pengendali banjir guna mengantisipasi peningkatan debit air."
      },
      {
        nama: "Custom (Isi Manual di Kolom Detail)",
        en1: 'Civic public works fieldwork scene featuring officers wearing bright yellow reflective uniforms with bold text "Satgas DPUBMSDA" on the back and yellow safety helmets working energetically in bright daylight',
        en2: "Hari ini tim lapangan kembali bergerak melaksanakan pemeliharaan infrastruktur demi kelancaran dan kenyamanan aktivitas masyarakat Kabupaten Sidoarjo."
      }
    ],
    TEMPLATE_POSTER: [
      {
        nama: "Royal Classic DPUBMSDA (Flagship)",
        en1: "bold arched 3D WordArt display typography, top line bright white with thick dark navy outline, main line vibrant golden yellow with thick navy outline and drop shadow, dynamic yellow burst accents on both sides, paired with a bold golden yellow ribbon banner directly underneath",
        en2: "bright warm cream-white rounded card background with crisp royal blue and golden yellow double border, deep royal blue pill date header with white calendar icon, bright yellow circular number badges, dark navy bold text for effortless readability"
      },
      {
        nama: "Aqua Hydro SDA",
        en1: "sleek glossy 3D ocean-blue and pure white WordArt display typography with crisp water-sheen highlights and deep navy outline, subtle splash sparkle accents, paired with a deep royal blue ribbon banner directly underneath",
        en2: "crisp pure white rounded card background with vibrant ocean blue and cyan double border, deep navy pill date header with white calendar icon, bright sky-blue circular number badges with crisp white numbers, dark navy bold text"
      },
      {
        nama: "Emerald Clean Drainase",
        en1: "bold 3D emerald green and bright lemon-yellow WordArt display typography with dark forest-green outline and clean drop shadow, fresh leaf-spark accents, paired with a deep emerald green ribbon banner directly underneath",
        en2: "bright soft mint-white rounded card background with crisp emerald green and golden yellow double border, deep forest-green pill date header with white calendar icon, bright yellow circular number badges, dark charcoal bold text"
      },
      {
        nama: "Safety Amber Konstruksi",
        en1: "chunky 3D safety-orange and crisp white WordArt display typography with thick dark navy outline and heavy industrial drop shadow, dynamic yellow-orange burst accents, paired with a dark navy ribbon banner with yellow text directly underneath",
        en2: "warm soft peach-cream rounded card background with energetic safety-orange and dark navy double border, deep navy pill date header with white calendar icon, bright amber-orange circular number badges, crisp dark navy bold text"
      },
      {
        nama: "Sky Breeze Pagi Cerah",
        en1: "modern bold geometric 3D WordArt with bright sky-blue to sunny yellow gradient fill, crisp white sticker outline, and soft morning shadow, paired with a bright sky-blue ribbon banner directly underneath",
        en2: "bright light ice-blue frosted card background with crisp white inner border and royal blue outer frame, deep navy pill date header with white calendar icon, vibrant golden yellow circular number badges, sharp dark navy bold text"
      },
      {
        nama: "Sunburst Pop-Art",
        en1: "chunky comic-style 3D extruded WordArt lettering in vibrant yellow-orange gradient with thick dark navy outline, energetic speed-line accents and halftone shadow, paired with a bold brick-red ribbon banner directly underneath",
        en2: "soft sunlit pastel yellow rounded card background with thick dark navy blue border, bold royal blue pill date header with white calendar icon, energetic orange-gold circular number badges, high-contrast dark navy text"
      },
      {
        nama: "Midnight Navy & Gold",
        en1: "authoritative 3D metallic gold and bright white WordArt display typography with deep midnight-navy outline and crisp bevel, paired with a deep midnight-navy ribbon banner with gold trim directly underneath",
        en2: "crisp pure white rounded card background with thick midnight-navy border and thin golden inner line, deep navy pill date header with white calendar icon, royal blue circular number badges with crisp white numbers, ultra-sharp dark navy bold text"
      },
      {
        nama: "Toska Segar Sungai",
        en1: "vibrant 3D tropical teal and bright yellow WordArt display typography with deep teal-navy outline and clean drop shadow, paired with a deep teal ribbon banner directly underneath",
        en2: "crisp pure white rounded card background with vibrant teal and sunny yellow double border, deep teal pill date header with white calendar icon, bright lemon-yellow circular number badges, dark slate bold text"
      },
      {
        nama: "Clean Civic Editorial",
        en1: "bold uppercase modern civic display typography inside a sleek angled bright royal-blue and golden-yellow header badge with crisp white border, paired with a clean minimal ribbon subtitle underneath",
        en2: "clean pure white rounded card background with subtle soft elevation shadow, crisp royal blue top accent bar, royal blue pill date header with white calendar icon, dark navy circular number badges with white numbers, dark charcoal bold text"
      },
      {
        nama: "Electric Cobalt & Lime",
        en1: "energetic 3D electric cobalt-blue and bright lime-green WordArt display typography with dark navy outline and playful burst accents, paired with a deep cobalt-blue ribbon banner directly underneath",
        en2: "bright white-cream rounded card background with vibrant cobalt-blue and lime-green double border, deep cobalt pill date header with white calendar icon, bright lime-green circular number badges, dark navy bold text"
      },
      {
        nama: "Terracotta & Sand",
        en1: "warm 3D terracotta-orange and soft cream WordArt display typography with deep espresso-navy outline and clean shadow, paired with a rich warm brown-navy ribbon banner directly underneath",
        en2: "soft warm sand-cream rounded card background with terracotta and dark navy double border, deep navy pill date header with white calendar icon, warm amber-gold circular number badges, dark navy bold text"
      },
      {
        nama: "Arctic Siaga Cepat",
        en1: "sharp high-contrast 3D pure white and royal blue WordArt display typography with bold crimson-red dynamic accents and dark navy outline, paired with a deep navy ribbon banner with crimson trim directly underneath",
        en2: "crisp pure white rounded card background with deep navy border and thin crimson-red inner accent line, deep navy pill date header with white calendar icon, royal blue circular number badges with white numbers, sharp dark navy bold text"
      },
      {
        nama: "Pastel Mint & Slate",
        en1: "clean 3D pure white and sage-mint WordArt display typography with dark slate-gray outline and soft shadow, paired with a modern dark slate ribbon banner directly underneath",
        en2: "very light pastel mint rounded card background with crisp dark slate-gray border, dark slate pill date header with white calendar icon, soft golden-yellow circular number badges, dark slate bold text"
      },
      {
        nama: "Golden Hour Warmth",
        en1: "radiant 3D warm golden-amber and ivory-white WordArt display typography with deep navy outline and warm sunlight glow, paired with a rich sunset-orange ribbon banner directly underneath",
        en2: "warm ivory-white rounded card background with antique gold and deep navy double border, deep navy pill date header with white calendar icon, bright golden-yellow circular number badges, dark navy bold text"
      },
      {
        nama: "Modern Bento Pill",
        en1: "compact bold 3D royal-blue and golden-yellow WordArt display typography with clean white sticker outline, paired with a sleek rounded pill-shaped subtitle tag directly underneath instead of a traditional ribbon",
        en2: "modern large-radius Bento-style cream-white card background with clean royal blue border, sleek rounded blue date pill with white calendar icon, bright yellow circular number badges, bold dark navy text"
      }
    ],
    NUANSA_UCAPAN: [
      {
        nama: "Hari Bakti PU & Kedinasan (Biru Navy & Kuning DPUBMSDA)",
        en1: "bold arched 3D golden-yellow and pure white civic display typography with deep royal-navy outline and clean drop shadow, paired with a deep royal-blue ribbon banner with yellow trim",
        en2: "official DPUBMSDA royal-blue and energetic golden-yellow celebratory framing with subtle modern infrastructure geometric lines, crisp cream-white rounded quote card with royal-blue and yellow double border and sharp dark navy text"
      },
      {
        nama: "Nasional & Kenegaraan (Merah Putih & Emas)",
        en1: "bold authoritative 3D metallic gold and crisp pure white display typography with deep crimson-red outline and subtle golden glow, paired with a sleek crimson-red and gold ribbon banner",
        en2: "patriotic Indonesian red-and-white celebratory framing with subtle golden ornamental accents, crisp pure-white rounded quote card with crimson-gold double border and sharp dark navy text"
      },
      {
        nama: "Keagamaan / Islami (Hijau Zamrud & Emas)",
        en1: "elegant ornamental 3D warm gold and ivory-white display typography with deep emerald-green outline and soft festive glow, paired with a deep emerald-green ribbon banner with gold trim",
        en2: "serene emerald-green and warm gold celebratory framing with subtle Islamic geometric star-and-lantern motifs, luminous ivory-white rounded quote card with emerald and gold border and dark forest-green text"
      },
      {
        nama: "Sosial, Kemanusiaan & Hari Ibu (Hangat Pastel & Floral)",
        en1: "warm expressive 3D golden-amber and pure white display typography with deep navy-plum outline and soft sunlit glow, paired with a warm coral-gold ribbon banner",
        en2: "warm welcoming soft cream-gold and gentle floral celebratory framing with soft sunlit bokeh, clean pure-white rounded quote card with warm gold border and dark charcoal-navy text"
      },
      {
        nama: "Perayaan Umum / Tahun Baru (Cerah Modern)",
        en1: "vibrant modern 3D sky-blue and sunny-yellow display typography with crisp white sticker outline and deep navy shadow, paired with a bright royal-blue ribbon banner",
        en2: "bright festive sky-blue, white, and golden-yellow celebratory framing with clean dynamic light bursts, crisp white rounded quote card with bright blue border and dark navy text"
      }
    ],
    LAYOUT_INFORMATIF: [
      {
        nama: "Alur Langkah (Step-by-Step Flow)",
        en1: "sequential vertical step-by-step flow cards connected by directional arrows, each step featuring a bold circular step badge (1, 2, 3...), concise title/instruction text, and a small supporting mini-icon"
      },
      {
        nama: "Sorotan Angka & Capaian (KPI / Statistik Cards)",
        en1: "high-impact modular KPI and statistic highlight grid where numbers, percentages, and key metrics are displayed in oversized bold accent numerals inside clean high-contrast metric cards"
      },
      {
        nama: "Tips & Imbauan Publik (Checklist / Do's & Don'ts)",
        en1: "structured public advisory checklist cards with clear green checkmark / amber alert badge icons next to each actionable tip, designed for instant mobile scanning"
      },
      {
        nama: "Pengumuman & Rekayasa Lalu Lintas (Highlight Callout)",
        en1: "authoritative civic public announcement layout with a prominent warning/notice banner header, bold structured key points inside a high-contrast callout frame, and clear road/location emphasis"
      },
      {
        nama: "Perbandingan Kiri-Kanan (Boleh vs Dilarang / Sebelum vs Sesudah)",
        en1: "clean two-column split comparison layout contrasting positive/recommended practices on one side and prohibited/before conditions on the other using color-coded header bars"
      },
      {
        nama: "Tanya Jawab / FAQ Publik (Q&A Cards)",
        en1: "friendly civic Q&A explainer layout organized into distinct question-and-answer speech-bubble or stacked info cards with clear Q/A accent tags"
      },
      {
        nama: "Peta Titik & Zona Wilayah (Lokasi & Cakupan)",
        en1: "structured regional coverage infographic pairing a clean stylized vector map/zone diagram motif with numbered location/area callout cards"
      }
    ],
    GAYA_VISUAL: [
      { nama: "Anime / Studio Ghibli Cerah (Sesuai Contoh)", en1: "vibrant Japanese anime and Studio Ghibli inspired cel-shaded illustration, crisp clean ink linework, bright sunlit sky with fluffy clouds, lush vivid colors, energetic daylight atmosphere, ultra sharp 8K resolution" },
      { nama: "3D Pixar / Animasi Ramah", en1: "charming 3D stylized Pixar-like animation render, expressive friendly characters, soft warm daylight studio lighting, rich smooth textures, vibrant saturated colors, clean 8K render" },
      { nama: "Ilustrasi Komik Modern / Semi-Realis", en1: "modern detailed digital comic book illustration, clean bold ink outlines, dynamic heroic fieldwork perspective, vivid high-contrast colors, crisp 8K digital artwork" },
      { nama: "Flat Vector Modern & Bersih", en1: "modern flat vector editorial illustration, sleek geometric shapes, clean solid color blocks, crisp sharp vector lines, contemporary civic infographic aesthetic" },
      { nama: "Isometric 3D Infografis", en1: "clean 3D isometric miniature diorama illustration, detailed vehicles and civic workers, soft global illumination, crisp architectural clarity, vibrant bright colors" },
      { nama: "Cerah Modern & Tipografi Tegas", en1: "vibrant bright graphic design poster style, modern clean layout, bold crisp typography, energetic daylight colors, high contrast, ultra sharp 8K" },
      { nama: "Cat Air Digital (Watercolor) Hangat", en1: "soft digital watercolor and gouache storybook illustration, warm friendly hand-painted textures, sunlit sky, clean high-contrast framing for legible text panels" },
      { nama: "Fotorealistis Editorial Sinematik", en1: "ultra-realistic documentary editorial photography style, bright natural daylight, crisp focus, vibrant true-to-life colors, clean composition leaving clear space for graphic panels" },
      { nama: "Pop Art / Retro Poster Dinamis", en1: "bold vibrant pop art poster illustration, energetic subtle halftone accents, punchy bright yellow and royal blue tones, eye-catching dynamic comic energy" },
      { nama: "Formal Bersih & Minimalis", en1: "minimalist modern government graphic design, clean structured grid layout, authoritative uncluttered composition, subtle refined professional accents" }
    ],
    RASIO_PLATFORM: [
      { nama: "9:16 (Story IG / Reels / TikTok / Status WA)", en1: "vertical 9:16 aspect ratio, full-screen mobile infographic poster layout" },
      { nama: "4:5 (Feed Instagram / Facebook Portrait)", en1: "vertical 4:5 aspect ratio, tall social media feed poster layout" },
      { nama: "1:1 (Feed Persegi IG / FB / WA)", en1: "square 1:1 aspect ratio, balanced compact social media poster layout" },
      { nama: "3:4 (Poster Cetak / Feed Portrait)", en1: "vertical 3:4 aspect ratio, classic portrait infographic poster layout" },
      { nama: "16:9 (Banner Web / X / YouTube / Videotron)", en1: "horizontal 16:9 widescreen aspect ratio, landscape banner infographic layout" },
      { nama: "2:3 (Poster Vertikal / Pinterest / X-Banner)", en1: "vertical 2:3 aspect ratio, tall vertical display poster layout" }
    ],
    FORMAT_MEDSOS: [
      { nama: "Box 4 Baris (Vertikal Kiri Bawah)", en1: 'BOTTOM-LEFT ZONE (~8% height, left 58% width): Compact rounded box titled "Media Sosial Kami :" stacking all {MEDSOS_COUNT} social accounts in 1 clean vertical column ({MEDSOS_LIST}) with crisp icons.' },
      { nama: "Box 2 Baris (Grid 2x2 Kiri Bawah)", en1: 'BOTTOM-LEFT ZONE (~8% height, left 58% width): Compact rounded box titled "Media Sosial Kami :" arranging the {MEDSOS_COUNT} social accounts in a neat 2x2 grid ({MEDSOS_LIST}) with crisp icons.' },
      { nama: "Tidak Tampilkan", en1: "BOTTOM-LEFT ZONE (~8% height, left 58% width): Clean curved wave accent only (no social media box), keeping the bottom-right white BerAKHLAK panel aligned on the same baseline." }
    ],
    DATA_MEDSOS: [
      { nama: "Instagram", en1: "@dpubmsda_sidoarjo", en2: "IG" },
      { nama: "TikTok", en1: "@dpubmsda_sidoarjo", en2: "TikTok" },
      { nama: "Facebook", en1: "dpubmsda.sidoarjo", en2: "FB" },
      { nama: "WhatsApp", en1: "0821-4134-0670", en2: "WA" },
      { nama: "Hashtag Wajib", en1: "#DPUBMSDA #BerAkhlak #BanggaMelayaniBangsa", en2: "HASHTAG" }
    ],
    GAYA_CAPTION: [
      { nama: "Informatif & Lugas", en1: "Halo Sobat DPUBMSDA! 👋\nTim kami kembali bergerak untuk melayani masyarakat. Berikut informasi lengkapnya:" },
      { nama: "Santai & Ramah", en1: "Halo Sobat DPUBMSDA! 👋\nBiar aktivitas harianmu makin lancar, yuk intip informasi terbaru dari kami hari ini:" },
      { nama: "Formal & Resmi", en1: "Halo Sobat DPUBMSDA.\nBersama ini kami sampaikan informasi resmi untuk diketahui bersama:" }
    ],
    STATUS_TAYANG: [
      { nama: "Ide / Draft" },
      { nama: "Proses Desain" },
      { nama: "Siap Posting" },
      { nama: "Sudah dipublikasikan" }
    ],
    DAFTAR_PIC: [
      { nama: "Tim Sosmed" },
      { nama: "Admin Sosmed" },
      { nama: "Fauzy" }
    ]
  };

  let MASTER = JSON.parse(JSON.stringify(DEFAULT_MASTER));

  function normalizeSidoarjoText(str) {
    let out = String(str || "").trim();
    if (!out) return out;
    SIDOARJO_TYPO_MAP.forEach(function(pair) {
      out = out.replace(pair[0], pair[1]);
    });
    SIDOARJO_KECAMATAN.forEach(function(kec) {
      const rx = new RegExp("\\b" + kec + "\\b", "gi");
      out = out.replace(rx, kec);
    });
    return out.replace(/\s{2,}/g, " ").trim();
  }

  function getApiUrl() {
    if (window.APP_CONFIG && window.APP_CONFIG.SPREADSHEET_API_URL) {
      const u = String(window.APP_CONFIG.SPREADSHEET_API_URL).trim();
      if (u.startsWith("https://script.google.com/")) return u;
    }
    return "";
  }

  function getTeamPin() {
    if (window.APP_CONFIG && window.APP_CONFIG.TEAM_PIN) {
      return String(window.APP_CONFIG.TEAM_PIN).trim();
    }
    try { return localStorage.getItem(PIN_SESSION_KEY) || ""; } catch (e) { return ""; }
  }

  function ensurePinAccess(pinRequiredFromServer) {
    if (!pinRequiredFromServer) return true;
    let savedPin = getTeamPin();
    if (savedPin) return true;
    const entered = window.prompt("Masukkan PIN Akses Tim DPUBMSDA untuk menyimpan/mengubah data:");
    if (entered && entered.trim()) {
      try { localStorage.setItem(PIN_SESSION_KEY, entered.trim()); } catch (e) {}
      return true;
    }
    return false;
  }

  function getMasterList(kat) {
    return (MASTER[kat] && MASTER[kat].length > 0) ? MASTER[kat] : (DEFAULT_MASTER[kat] || []);
  }

  function findMasterItem(kat, valOrIndex) {
    const list = getMasterList(kat);
    if (!list.length) return { nama: "", en1: "", en2: "" };
    if (valOrIndex !== undefined && valOrIndex !== null) {
      const str = String(valOrIndex).trim();
      const key = normalizeMatchKey(str);
      const byName = list.find(function(x) { return normalizeMatchKey(x.nama) === key; });
      if (byName) return byName;
      if (/^\d+$/.test(str) && list[Number(str)]) {
        return list[Number(str)];
      }
    }
    return list[0];
  }

  function resolveSelectName(kat, valOrIndex) {
    return findMasterItem(kat, valOrIndex).nama;
  }

  function getGlobalDefault(key, fallback) {
    const item = findMasterItem("DEFAULT_SETTING", key);
    return (item && item.nama === key && item.en1) ? item.en1 : fallback;
  }

  function getFlowAssets() {
    const sda = findMasterItem("ASET_FLOW", "Logo_SDA").en1 || "@Logo_SDA";
    const pu = findMasterItem("ASET_FLOW", "Logo_PU").en1 || "@Logo_PU";
    const berakhlak = findMasterItem("ASET_FLOW", "Logo_BerAKHLAK").en1 || "@Logo_BerAKHLAK";
    const kadis = findMasterItem("ASET_FLOW", "Foto_Kadis").en1 || "@Foto_Kadis";
    return { sda: sda, pu: pu, berakhlak: berakhlak, kadis: kadis };
  }

  function getThreeLogosRuleEN() {
    const a = getFlowAssets();
    return [
      "[STRICT LOGO POSITION & SIZE LOCK]:",
      "- TOP-LEFT (" + a.sda + "): Small fixed badge (~6–7% canvas width), placed cleanly in the top-left margin; never oversized or overlapping title text.",
      "- TOP-RIGHT (" + a.pu + "): IDENTICAL pixel height and visual scale to " + a.sda + ", placed cleanly in the top-right margin aligned horizontally with " + a.sda + ".",
      "- BOTTOM-RIGHT (" + a.berakhlak + "): Placed inside a crisp solid pure-white rounded badge box (~24–28% canvas width, ~7–8% height) at the bottom-right corner, aligned horizontally on the exact same baseline as the bottom-left social box.",
      "- Preserve exact original shapes, colors, and emblems of " + a.sda + ", " + a.pu + ", and " + a.berakhlak + " without warping."
    ].join("\n");
  }

  function getCharacterIdentityLockEN() {
    return '[CHARACTER IDENTITY LOCK]: Field personnel wear a bright yellow long-sleeve reflective uniform with royal-blue trim, bold "Satgas DPUBMSDA" text on the back, and a yellow safety helmet.';
  }

  function getCameraVariationEN(selectedName, tanggalText) {
    const list = getMasterList("CAMERA_VARIATIONS");
    const chosen = findMasterItem("CAMERA_VARIATIONS", selectedName);
    if (chosen && chosen.en1 && chosen.en1 !== "AUTO") {
      return chosen.en1;
    }
    const pool = list.filter(function(x) { return x.en1 && x.en1 !== "AUTO"; });
    if (!pool.length) return "eye-level heroic medium-wide angle in bright daylight";
    let hash = 0;
    const seed = String(tanggalText || new Date().toDateString());
    for (let i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % pool.length;
    return pool[idx].en1;
  }

  function analyzeScheduleDensity(locations) {
    const count = locations.length;
    const totalChars = locations.join(" ").length;
    if (count === 0) {
      return {
        level: "warn",
        badgeText: "📝 Kosong (0 lokasi): Ketik atau tempel daftar titik lokasi kegiatan.",
        panelRuleEN: "1-column spacious card layout with clean horizontal dividers and bold dark-navy text."
      };
    }
    if (count >= 9 || totalChars > 420) {
      return {
        level: "alert",
        badgeText: "⚠️ Padat (" + count + " lokasi / " + totalChars + " huruf): Otomatis memakai tata letak 2 Kolom Rapat. Disarankan pecah menjadi 2 slide Carousel IG agar tetap terbaca jelas di HP.",
        panelRuleEN: "2-column compact card layout (items 1–" + Math.ceil(count / 2) + " left, rest right) with tight row spacing and crisp legible dark-navy text."
      };
    }
    if (count >= 6 || totalChars > 260) {
      return {
        level: "warn",
        badgeText: "📐 Sedang (" + count + " lokasi): Otomatis beralih ke jarak baris rapat presisi (Compact Single-Column).",
        panelRuleEN: "1-column compact card layout with tight vertical padding, thin dividers, and crisp legible dark-navy text."
      };
    }
    return {
      level: "ok",
      badgeText: "✅ Ideal (" + count + " lokasi): Tata letak kartu standar lega & sangat mudah dibaca.",
      panelRuleEN: "1-column spacious card layout with thin horizontal dividers and bold dark-navy text."
    };
  }

  function getMedsosConfig() {
    const list = getMasterList("DATA_MEDSOS");
    const accounts = list.filter(function(item) {
      return item.en1 && String(item.en2 || "").toUpperCase() !== "HASHTAG";
    });
    const hashtagObj = list.find(function(item) {
      return String(item.en2 || "").toUpperCase() === "HASHTAG" && item.en1;
    });

    const promptList = accounts.length > 0
      ? accounts.map(function(a) { return a.nama + ": " + a.en1; }).join(", ")
      : "Instagram: @dpubmsda_sidoarjo, TikTok: @dpubmsda_sidoarjo, Facebook: dpubmsda.sidoarjo, WhatsApp: 0821-4134-0670";

    const captionRows = [];
    const waRows = [];
    for (let i = 0; i < accounts.length; i += 2) {
      const first = accounts[i];
      const firstLabel = first.en2 || first.nama;
      const second = accounts[i + 1];
      if (second) {
        const secondLabel = second.en2 || second.nama;
        captionRows.push("• " + firstLabel + ": " + first.en1 + " | " + secondLabel + ": " + second.en1);
      } else {
        captionRows.push("• " + firstLabel + ": " + first.en1);
      }
    }
    accounts.forEach(function(a) {
      waRows.push("• " + a.nama + ": " + a.en1);
    });

    return {
      accountCount: accounts.length || 4,
      promptList: promptList,
      captionLines: captionRows.length > 0
        ? captionRows.join("\n")
        : "• IG: @dpubmsda_sidoarjo | TikTok: @dpubmsda_sidoarjo\n• FB: dpubmsda.sidoarjo | WA: 0821-4134-0670",
      waLines: waRows.length > 0 ? waRows.join("\n") : "• Instagram: @dpubmsda_sidoarjo\n• WhatsApp: 0821-4134-0670",
      hashtags: hashtagObj ? hashtagObj.en1 : "#DPUBMSDA #BerAkhlak #BanggaMelayaniBangsa"
    };
  }

  function getMedsosInstructionEN(formatName) {
    const medsos = findMasterItem("FORMAT_MEDSOS", formatName);
    const cfg = getMedsosConfig();
    return medsos.en1
      .replace(/\{MEDSOS_COUNT\}/g, String(cfg.accountCount))
      .replace(/\{MEDSOS_LIST\}/g, cfg.promptList);
  }

  function buildVideoPromptEN(opts) {
    const a = getFlowAssets();
    const motionDesc = opts.motion || "gentle natural background motion while keeping all foreground graphic cards completely still";
    return [
      "[IMAGE-TO-VIDEO MOTION PROMPT — GOOGLE FLOW / VEO (6–8 SECONDS)]:",
      "Animate the generated DPUBMSDA Sidoarjo poster (" + opts.title + ") with subtle, smooth, broadcast-grade 2.5D parallax and environmental motion: " + motionDesc + ".",
      "[STRICT TEXT & BRANDING LOCK]: Keep the entire central typography card, all Indonesian text/numbers, " + a.sda + " (top-left), " + a.pu + " (top-right), the bottom-left social media box, and the bottom-right white badge panel with " + a.berakhlak + " 100% stationary, razor-sharp, and completely free of warping, morphing, or flickering.",
      "[CAMERA & LIGHTING]: Smooth, barely perceptible slow-push camera drift (1–2% zoom) with natural sunlit shimmer, 24fps, crisp 1080p vertical social media reel quality."
    ].join("\n");
  }

  function getNegativePromptEN(isNonAlatBerat) {
    const negList = getMasterList("NEGATIVE_PROMPT");
    const parts = [];
    const umumItem = negList.find(function(x) { return normalizeMatchKey(x.nama) === "umum"; });
    const nonAbItem = negList.find(function(x) { return normalizeMatchKey(x.nama) === "non_alat_berat"; });

    if (isNonAlatBerat && nonAbItem && nonAbItem.en1) {
      parts.push(nonAbItem.en1);
    } else if (isNonAlatBerat) {
      parts.push("NO excavator, NO backhoe, NO dump truck, NO bulldozer, NO heavy machinery (manual workers only with sickles, rakes, sacks, or brush cutters)");
    }

    if (umumItem && umumItem.en1) {
      parts.push(umumItem.en1);
    } else {
      parts.push('do NOT print the full agency name "Dinas Pekerjaan Umum Bina Marga dan Sumber Daya Air Kabupaten Sidoarjo" anywhere on the poster (display only the exact title and unit subtitle provided); no extra unrequested logos; no watermarks; no garbled or misspelled Indonesian text');
    }

    return parts.join("; ");
  }

  function getExtraHashtags(judulOrUnit) {
    const list = getMasterList("DATA_MEDSOS");
    const text = String(judulOrUnit || "").toLowerCase();
    const extra = [];
    if (/\b(drainase|afvour|afvoer|saluran|pompa|rumpom|banjir|irigasi|sda|sungai|kali|alat berat)\b/.test(text)) {
      const h = list.find(function(x) { return String(x.en2 || "").toUpperCase() === "HASHTAG_DRAINASE" && x.en1; });
      if (h) extra.push(h.en1);
    }
    if (/\b(jalan|jembatan|overlay|aspal|stamper|tambal|bahu jalan|plengsengan)\b/.test(text)) {
      const h = list.find(function(x) { return String(x.en2 || "").toUpperCase() === "HASHTAG_JALAN" && x.en1; });
      if (h) extra.push(h.en1);
    }
    return extra.join(" ");
  }

  function updateAllOutputs(data) {
    const pEl = document.getElementById("outputPrompt");
    if (pEl && data.prompt) pEl.textContent = data.prompt;

    const vEl = document.getElementById("outputVideoPrompt");
    if (vEl && data.videoPrompt) vEl.textContent = data.videoPrompt;

    const cEl = document.getElementById("outputCaption");
    if (cEl && data.caption) cEl.textContent = data.caption;

    const wEl = document.getElementById("outputWaBroadcast");
    if (wEl && data.waBroadcast) wEl.textContent = data.waBroadcast;

    const statEl = document.getElementById("charStat");
    if (statEl && data.caption) {
      const len = data.caption.length;
      if (len <= 2200) {
        statEl.textContent = "✅ Aman (" + len.toLocaleString("id-ID") + "/2.200 karakter)";
        statEl.style.background = "#dcfce7";
        statEl.style.color = "#166534";
      } else {
        statEl.textContent = "⚠️ Melebihi batas IG (" + len.toLocaleString("id-ID") + "/2.200 karakter)";
        statEl.style.background = "#fee2e2";
        statEl.style.color = "#991b1b";
      }
    }
  }

  function normalizeMatchKey(val) {
    return String(val || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function populateSelectByName(id, kat, preferredName) {
    const el = document.getElementById(id);
    if (!el) return;
    const list = getMasterList(kat);
    const prevVal = el.value;
    el.innerHTML = "";
    list.forEach(function(item) {
      const opt = document.createElement("option");
      opt.value = item.nama;
      opt.textContent = item.nama;
      el.appendChild(opt);
    });
    const prevKey = normalizeMatchKey(prevVal);
    const prefKey = normalizeMatchKey(preferredName);
    const matchedPrev = prevKey ? list.find(function(x) { return normalizeMatchKey(x.nama) === prevKey; }) : null;
    const matchedPref = prefKey ? list.find(function(x) { return normalizeMatchKey(x.nama) === prefKey; }) : null;
    if (matchedPrev) {
      el.value = matchedPrev.nama;
    } else if (matchedPref) {
      el.value = matchedPref.nama;
    }
  }

  function populateChips(containerId, kat, onClickFn) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const list = getMasterList(kat);
    el.innerHTML = "";
    list.forEach(function(item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = item.nama;
      btn.onclick = function() { onClickFn(item.nama); };
      el.appendChild(btn);
    });
  }

  function rebuildSharedControls() {
    if (!currentConfig) return;
    const defs = currentConfig.defaults || {};
    populateSelectByName("unitBidang", "UNIT_BIDANG", defs.unitBidang);
    populateSelectByName("statusTayang", "STATUS_TAYANG", defs.statusTayang || "Siap Posting");
    populateSelectByName("presetIlustrasi", "PRESET_ILUSTRASI", defs.presetIlustrasi);
    populateSelectByName("templatePoster", "TEMPLATE_POSTER", getGlobalDefault(defs.templateGlobalKey || "", defs.templatePoster));
    populateSelectByName("cameraVariation", "CAMERA_VARIATIONS", defs.cameraVariation);
    populateSelectByName("nuansaUcapan", "NUANSA_UCAPAN", defs.nuansaUcapan);
    populateSelectByName("layoutInformatif", "LAYOUT_INFORMATIF", defs.layoutInformatif);
    populateSelectByName("gayaVisual", "GAYA_VISUAL", getGlobalDefault(defs.gayaGlobalKey || "", defs.gayaVisual));
    populateSelectByName("rasioPlatform", "RASIO_PLATFORM", getGlobalDefault(defs.rasioGlobalKey || "", defs.rasioPlatform));
    populateSelectByName("formatMedsos", "FORMAT_MEDSOS", defs.formatMedsos);
    populateSelectByName("gayaCaption", "GAYA_CAPTION", defs.gayaCaption);

    populateChips("picChips", "DAFTAR_PIC", function(val) {
      const picInput = document.getElementById("namaPic");
      if (picInput) picInput.value = val;
      saveDraft();
    });

    if (currentConfig.judulChipsId && currentConfig.judulMasterKat) {
      populateChips(currentConfig.judulChipsId, currentConfig.judulMasterKat, function(val) {
        const jInput = document.getElementById("judulUtama");
        if (jInput) jInput.value = val;
        if (currentConfig.onJudulSelect) {
          currentConfig.onJudulSelect(val);
        }
        if (currentConfig.onGenerate) currentConfig.onGenerate();
      });
    }

    const previewEl = document.getElementById("medsosLivePreview");
    if (previewEl) {
      const cfg = getMedsosConfig();
      previewEl.innerHTML = "<strong>Akun Aktif (MASTER_DATA):</strong> " + escapeHtml(cfg.promptList) + "<br><strong>Hashtag:</strong> " + escapeHtml(cfg.hashtags);
    }

    const assetEl = document.getElementById("assetLockPreview");
    if (assetEl) {
      const a = getFlowAssets();
      assetEl.innerHTML =
        '<div class="logo-pill">↖️ Kiri Atas: <strong>' + escapeHtml(a.sda) + '</strong></div>' +
        '<div class="logo-pill">↗️ Kanan Atas: <strong>' + escapeHtml(a.pu) + '</strong></div>' +
        '<div class="logo-pill">↙️ Kiri Bawah: <strong>Box Medsos</strong></div>' +
        '<div class="logo-pill">↘️ Kanan Bawah: <strong>Panel Putih + ' + escapeHtml(a.berakhlak) + '</strong></div>';
    }
  }

  function formatTanggalIndo(dateObj) {
    const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const bulan = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return hari[dateObj.getDay()] + ", " + dateObj.getDate() + " " + bulan[dateObj.getMonth()] + " " + dateObj.getFullYear();
  }

  function parseDateIndoSmart(text) {
    const bulanMap = {
      januari: 0, jan: 0,
      februari: 1, feb: 1, peb: 1,
      maret: 2, mar: 2,
      april: 3, apr: 3,
      mei: 4,
      juni: 5, jun: 5,
      juli: 6, jul: 6,
      agustus: 7, ags: 7, agu: 7,
      september: 8, sep: 8, sept: 8,
      oktober: 9, okt: 9,
      november: 10, nov: 10, nop: 10,
      desember: 11, des: 11
    };
    const m = text.match(/(?:(Senin|Selasa|Rabu|Kamis|Jumat|Jum.?at|Sabtu|Minggu)\s*,?\s*)?(\d{1,2})\s+(Januari|Jan|Februari|Feb|Peb|Maret|Mar|April|Apr|Mei|Juni|Jun|Juli|Jul|Agustus|Ags|Agu|September|Sep|Sept|Oktober|Okt|November|Nov|Nop|Desember|Des)\.?\s+(\d{4})/i);
    if (m) {
      const d = Number(m[2]);
      const bIdx = bulanMap[m[3].toLowerCase()];
      const y = Number(m[4]);
      const dt = new Date(y, bIdx, d);
      return {
        dateObj: dt,
        indoText: formatTanggalIndo(dt),
        isoDate: y + "-" + String(bIdx + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0")
      };
    }
    const ms = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/);
    if (ms) {
      const d = Number(ms[1]);
      const bIdx = Number(ms[2]) - 1;
      const y = Number(ms[3]);
      if (bIdx >= 0 && bIdx <= 11 && d >= 1 && d <= 31) {
        const dt = new Date(y, bIdx, d);
        return {
          dateObj: dt,
          indoText: formatTanggalIndo(dt),
          isoDate: y + "-" + String(bIdx + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0")
        };
      }
    }
    return null;
  }

  function syncDateFromPicker() {
    const picker = document.getElementById("tanggalPicker");
    const txt = document.getElementById("tanggalText");
    if (!picker || !txt || !picker.value) return;
    const parts = picker.value.split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    txt.value = formatTanggalIndo(dt);
    if (currentConfig && currentConfig.onGenerate) currentConfig.onGenerate();
  }

  function setTodayDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const picker = document.getElementById("tanggalPicker");
    const txt = document.getElementById("tanggalText");
    if (picker) picker.value = yyyy + "-" + mm + "-" + dd;
    if (txt) txt.value = formatTanggalIndo(today);
  }

  function advanceDateOneDay() {
    const picker = document.getElementById("tanggalPicker");
    const txt = document.getElementById("tanggalText");
    let baseDate = new Date();
    if (picker && picker.value) {
      const p = picker.value.split("-").map(Number);
      baseDate = new Date(p[0], p[1] - 1, p[2]);
    } else if (txt && txt.value) {
      const parsed = parseDateIndoSmart(txt.value);
      if (parsed) baseDate = parsed.dateObj;
    }
    baseDate.setDate(baseDate.getDate() + 1);
    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
    const dd = String(baseDate.getDate()).padStart(2, "0");
    if (picker) picker.value = yyyy + "-" + mm + "-" + dd;
    if (txt) txt.value = formatTanggalIndo(baseDate);
    clearEditMode();
    if (currentConfig && currentConfig.onGenerate) currentConfig.onGenerate();
    showToast("Tanggal dimajukan ke besok: " + formatTanggalIndo(baseDate));
  }

  function parseLines(rawText) {
    return String(rawText || "")
      .split(/\r?\n/)
      .map(function(line) { return line.trim(); })
      .filter(function(line) { return line.length > 0; })
      .map(function(line) {
        return line.replace(/^(\d+[\.\)\-:]\s*|[\-\•\*]\s*)/, "").trim();
      });
  }

  function renderHolidayReminder() {
    const box = document.getElementById("holidayAlert");
    if (!box) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();

    const customHolidays = getMasterList("KALENDER_HARI_BESAR").map(function(m) {
      return { nama: m.nama, mmdd: m.en1, preset: m.en2 || "Hari Bakti PU" };
    });
    const combined = DEFAULT_HOLIDAYS.concat(customHolidays);

    const upcoming = [];
    combined.forEach(function(h) {
      if (!h.mmdd) return;
      const parts = String(h.mmdd).trim().split("-");
      let target = null;
      if (parts.length === 3) {
        target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      } else if (parts.length === 2) {
        target = new Date(currentYear, Number(parts[0]) - 1, Number(parts[1]));
        if (target < today) {
          target = new Date(currentYear + 1, Number(parts[0]) - 1, Number(parts[1]));
        }
      }
      if (!target || isNaN(target.getTime())) return;
      const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 5) {
        upcoming.push({
          nama: h.nama,
          preset: h.preset || "Hari Bakti PU",
          diffDays: diffDays,
          indoDate: formatTanggalIndo(target)
        });
      }
    });

    if (upcoming.length === 0) {
      box.style.display = "none";
      return;
    }

    upcoming.sort(function(a, b) { return a.diffDays - b.diffDays; });
    const nearest = upcoming[0];
    const hLabel = nearest.diffDays === 0 ? "HARI INI" : (nearest.diffDays === 1 ? "BESOK (H-1)" : ("H-" + nearest.diffDays));

    box.style.display = "block";
    box.innerHTML =
      '<div>🗓️ <strong>Pengingat Hari Besar (' + hLabel + '):</strong> ' + escapeHtml(nearest.nama) + ' (' + escapeHtml(nearest.indoDate) + ')</div>' +
      '<div class="holiday-alert-row">' +
        '<span>Siapkan poster ucapan resmi lebih awal agar siap tayang tepat waktu.</span>' +
        '<a class="holiday-cta" href="ucapan.html?preset=' + encodeURIComponent(nearest.preset) + '&judul=' + encodeURIComponent(nearest.nama) + '">✨ Buat Ucapan</a>' +
      '</div>';
  }

  function setEditMode(item) {
    editingRecordId = item ? String(item.id) : null;
    const bar = document.getElementById("editModeBar");
    if (!bar) return;
    if (!editingRecordId) {
      bar.style.display = "none";
      return;
    }
    bar.style.display = "block";
    const infoEl = document.getElementById("editModeTitle");
    if (infoEl) {
      infoEl.textContent = (item.judul || "Data Arsip") + " (" + (item.tanggal || "-") + ")";
    }
  }

  function clearEditMode() {
    editingRecordId = null;
    const bar = document.getElementById("editModeBar");
    if (bar) bar.style.display = "none";
  }

  function saveDraft() {
    if (!currentConfig || !currentConfig.draftKey || !currentConfig.getState) return;
    try {
      localStorage.setItem(currentConfig.draftKey, JSON.stringify(currentConfig.getState()));
    } catch (e) {}
  }

  function loadDraft() {
    if (!currentConfig || !currentConfig.draftKey || !currentConfig.applyState) return false;
    try {
      const raw = localStorage.getItem(currentConfig.draftKey);
      if (!raw) return false;
      currentConfig.applyState(JSON.parse(raw));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadMasterCache() {
    try {
      const raw = localStorage.getItem(MASTER_CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.UNIT_BIDANG) {
        MASTER = parsed;
      }
    } catch (e) {}
  }

  function getRecordsCacheKey() {
    const kat = (currentConfig && currentConfig.kategori) ? currentConfig.kategori : "ALL";
    return RECORDS_CACHE_PREFIX + kat;
  }

  function loadRecordsCache() {
    try {
      const raw = localStorage.getItem(getRecordsCacheKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveRecordsCache(list) {
    try {
      localStorage.setItem(getRecordsCacheKey(), JSON.stringify(list.slice(0, 60)));
    } catch (e) {}
  }

  function applyMasterRows(masterRows) {
    if (!Array.isArray(masterRows) || masterRows.length === 0) return;
    const grouped = {};
    masterRows.forEach(function(item) {
      if (!grouped[item.kategori]) grouped[item.kategori] = [];
      grouped[item.kategori].push(item);
    });
    Object.keys(grouped).forEach(function(kat) {
      if (grouped[kat].length > 0) {
        MASTER[kat] = grouped[kat];
      }
    });
    const snapshotState = (currentConfig && currentConfig.getState) ? currentConfig.getState() : null;
    try { localStorage.setItem(MASTER_CACHE_KEY, JSON.stringify(MASTER)); } catch (e) {}
    rebuildSharedControls();
    if (snapshotState && currentConfig && currentConfig.applyState) {
      currentConfig.applyState(snapshotState);
    }
    renderHolidayReminder();
  }

  function getLocalHistory() {
    if (!currentConfig || !currentConfig.historyKey) return [];
    try { return JSON.parse(localStorage.getItem(currentConfig.historyKey)) || []; } catch (e) { return []; }
  }

  function saveLocalHistory(list) {
    if (!currentConfig || !currentConfig.historyKey) return;
    try { localStorage.setItem(currentConfig.historyKey, JSON.stringify(list)); } catch (e) {}
  }

  function computeSignature(rec) {
    return [rec.kategori, rec.tanggal, rec.unit, rec.judul, rec.isi, rec.prompt, rec.pic, rec.statusTayang].join("||");
  }

  async function saveCustomRecordObject(record, notify) {
    const localList = getLocalHistory();
    localList.unshift(record);
    if (localList.length > 40) localList.pop();
    saveLocalHistory(localList);

    const apiUrl = getApiUrl();
    if (!apiUrl) {
      cachedRecords = localList;
      renderArchive(cachedRecords);
      if (notify) showToast("Tersimpan di memori HP");
      return "local";
    }

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "save", pin: getTeamPin(), data: record })
      });
      const json = await res.json();
      if (json.status === "error" && String(json.message).includes("PIN")) {
        try { localStorage.removeItem(PIN_SESSION_KEY); } catch (e) {}
        ensurePinAccess(true);
        return "pin_error";
      }
      if (notify) showToast("Tersimpan ke Google Sheets Tim!");
      return "cloud";
    } catch (err) {
      if (notify) showToast("Tersimpan lokal (cek koneksi internet)");
      return "error";
    }
  }

  async function saveRecord(notify) {
    if (!currentConfig || !currentConfig.buildRecord) return;
    const record = currentConfig.buildRecord();
    const sig = computeSignature(record);

    if (sig === lastSavedSignature) {
      if (notify) showToast("Data ini sudah tersimpan di Spreadsheet!");
      return "duplicate";
    }

    const btn1 = document.getElementById("btnSaveCopy");
    if (btn1) btn1.disabled = true;

    try {
      const status = await saveCustomRecordObject(record, notify);
      if (status === "cloud" || status === "local") {
        lastSavedSignature = sig;
        if (status === "cloud") await fetchCloudData();
      }
      return status;
    } finally {
      if (btn1) btn1.disabled = false;
    }
  }

  async function updateExistingRecord() {
    if (!editingRecordId || !currentConfig || !currentConfig.buildRecord) return;
    const record = currentConfig.buildRecord();
    record.id = editingRecordId;

    const apiUrl = getApiUrl();
    if (!apiUrl) {
      showToast("Mode lokal: tidak terhubung ke Google Sheets");
      return;
    }

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "updateRecord", pin: getTeamPin(), data: record })
      });
      const json = await res.json();
      if (json.status === "ok") {
        lastSavedSignature = computeSignature(record);
        clearEditMode();
        showToast("Baris arsip di Google Sheets berhasil diperbarui!");
        await fetchCloudData();
      } else {
        showToast("Gagal memperbarui data: " + (json.message || ""));
      }
    } catch (e) {
      showToast("Gagal terhubung ke server saat memperbarui data.");
    }
  }

  async function saveAndCopyPrompt() {
    const promptEl = document.getElementById("outputPrompt");
    if (!promptEl) return;
    copyRawString(promptEl.textContent, "Prompt disalin & mengecek Spreadsheet...");
    const status = await saveRecord(false);
    if (status === "duplicate") {
      showToast("Prompt disalin (sudah tersimpan sebelumnya)");
    } else if (status === "cloud") {
      showToast("Tersimpan ke Spreadsheet & Prompt disalin!");
    }
  }

  async function fetchCloudData() {
    if (!currentConfig) return;
    const apiUrl = getApiUrl();
    const statusEl = document.getElementById("syncStatusText");

    if (!apiUrl) {
      if (statusEl) statusEl.textContent = "🟡 Mode Lokal HP (URL Spreadsheet belum diatur)";
      cachedRecords = getLocalHistory();
      renderArchive(cachedRecords);
      return;
    }

    if (statusEl) statusEl.textContent = "⏳ Menyinkronkan dengan Google Sheets...";
    try {
      const katParam = currentConfig.kategori || "ALL";
      const res = await fetch(apiUrl + "?kategori=" + encodeURIComponent(katParam));
      const json = await res.json();
      if (json.status === "ok") {
        if (json.pinRequired) ensurePinAccess(true);
        if (Array.isArray(json.master) && json.master.length > 0) {
          applyMasterRows(json.master);
          if (currentConfig.onGenerate) currentConfig.onGenerate();
        }
        cachedRecords = Array.isArray(json.data) ? json.data : [];
        saveRecordsCache(cachedRecords);
        if (statusEl) statusEl.textContent = "🟢 Terhubung (Master Data & Arsip Aktif)";
        if (currentConfig.onRecordsLoaded) {
          currentConfig.onRecordsLoaded(cachedRecords);
        } else {
          renderArchive(cachedRecords);
        }
      } else {
        throw new Error("Respons tidak valid");
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = "⚠️ Offline / Gagal muat (menampilkan cache HP)";
      if (!cachedRecords || cachedRecords.length === 0) {
        cachedRecords = getLocalHistory();
      }
      if (currentConfig.onRecordsLoaded) {
        currentConfig.onRecordsLoaded(cachedRecords);
      } else {
        renderArchive(cachedRecords);
      }
    }
  }

  async function cycleRecordStatus(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;
    const statuses = getMasterList("STATUS_TAYANG").map(function(s) { return s.nama; });
    const currIdx = statuses.indexOf(item.statusTayang);
    const nextStatus = statuses[(currIdx + 1) % statuses.length];
    item.statusTayang = nextStatus;
    saveRecordsCache(cachedRecords);

    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }

    const apiUrl = getApiUrl();
    if (apiUrl) {
      try {
        await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "updateStatus", pin: getTeamPin(), id: String(id), statusTayang: nextStatus })
        });
        showToast("Status diubah ke: " + nextStatus);
      } catch (e) {
        showToast("Gagal memperbarui status ke server");
      }
    }
  }

  async function editRecordLinks(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;
    const newDesign = window.prompt(
      "Tempel Link Hasil Gambar / Google Drive (kosongkan jika belum ada):",
      item.linkDesain || ""
    );
    if (newDesign === null) return;

    const newPost = window.prompt(
      "Tempel Link Postingan Instagram / TikTok (kosongkan jika belum tayang):",
      item.linkTayang || ""
    );
    if (newPost === null) return;

    item.linkDesain = newDesign.trim();
    item.linkTayang = newPost.trim();
    if (item.linkTayang && !String(item.statusTayang).toLowerCase().includes("publikasi")) {
      item.statusTayang = resolveSelectName("STATUS_TAYANG", "Sudah dipublikasikan");
    }
    saveRecordsCache(cachedRecords);

    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }

    const apiUrl = getApiUrl();
    if (apiUrl) {
      try {
        await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "updateLinks",
            pin: getTeamPin(),
            id: String(id),
            linkDesain: item.linkDesain,
            linkTayang: item.linkTayang
          })
        });
        if (item.linkTayang) {
          await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              action: "updateStatus",
              pin: getTeamPin(),
              id: String(id),
              statusTayang: item.statusTayang
            })
          });
        }
        showToast("Tautan desain & tayang disimpan!");
      } catch (e) {
        showToast("Gagal menyimpan tautan ke server");
      }
    }
  }

  function loadHistoryItem(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item || !currentConfig) return;
    try {
      const parsedState = item.state || (item.stateJson ? JSON.parse(item.stateJson) : null);
      if (parsedState && currentConfig.applyState) {
        currentConfig.applyState(parsedState);
      } else if (currentConfig.applyFallbackRecord) {
        currentConfig.applyFallbackRecord(item);
      }
      setEditMode(item);
      if (currentConfig.onGenerate) currentConfig.onGenerate();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("Data dimuat! Anda bisa Perbarui Baris Lama atau Duplikat Besok.");
    } catch (e) {
      showToast("Gagal memuat data.");
    }
  }

  function copyHistoryField(id, field) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;
    const text = field === "prompt" ? item.prompt : item.caption;
    const msg = field === "prompt" ? "Prompt dari arsip disalin!" : "Caption dari arsip disalin!";
    copyRawString(text, msg);
  }

  async function deleteHistoryItem(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    const detailInfo = item
      ? ("\n\n• Judul: " + (item.judul || "-") + "\n• Tanggal: " + (item.tanggal || "-"))
      : "";
    const confirmed = window.confirm(
      "Yakin ingin menghapus data arsip ini dari Google Sheets?" +
      detailInfo +
      "\n\nData yang dihapus tidak dapat dikembalikan."
    );
    if (!confirmed) return;

    cachedRecords = cachedRecords.filter(function(x) { return String(x.id) !== String(id); });
    saveRecordsCache(cachedRecords);
    saveLocalHistory(getLocalHistory().filter(function(x) { return String(x.id) !== String(id); }));
    if (editingRecordId === String(id)) clearEditMode();

    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }

    const apiUrl = getApiUrl();
    if (apiUrl) {
      try {
        await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "delete", pin: getTeamPin(), id: String(id) })
        });
        showToast("Data dihapus dari Google Sheets");
      } catch (e) {
        showToast("Dihapus dari tampilan lokal");
      }
    } else {
      showToast("Item riwayat dihapus");
    }
  }

  function loadMoreArchive() {
    visibleArchiveLimit += ARCHIVE_STEP;
    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }
  }

  function showAllArchive() {
    visibleArchiveLimit = cachedRecords.length || ARCHIVE_STEP;
    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }
  }

  function collapseArchive() {
    visibleArchiveLimit = ARCHIVE_STEP;
    if (currentConfig && currentConfig.onRecordsLoaded) {
      currentConfig.onRecordsLoaded(cachedRecords);
    } else {
      renderArchive(cachedRecords);
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderArchive(list, opts) {
    const options = opts || {};
    const totalCount = Array.isArray(list) ? list.length : 0;
    const visibleList = totalCount > 0 ? list.slice(0, visibleArchiveLimit) : [];
    const countEl = document.getElementById("historyCount");
    const container = document.getElementById("historyContainer");
    if (!container) return;

    if (countEl) {
      countEl.textContent = totalCount > visibleList.length
        ? "1–" + visibleList.length + " dari " + totalCount
        : totalCount + " Data";
    }

    if (visibleList.length === 0) {
      container.innerHTML = '<div class="history-empty">Belum ada data pada filter / kategori ini.</div>';
      return;
    }

    const controls = [];
    if (totalCount > visibleList.length) {
      const remaining = totalCount - visibleList.length;
      const nextBatch = Math.min(ARCHIVE_STEP, remaining);
      const nextStart = visibleList.length + 1;
      const nextEnd = visibleList.length + nextBatch;
      controls.push(
        '<div class="btn-row-2" style="margin-top:0;">' +
          '<button type="button" class="btn btn-more" onclick="DPUB_APP.loadMoreArchive()">📂 Data ke-' + nextStart + '–' + nextEnd + ' (+' + nextBatch + ')</button>' +
          '<button type="button" class="btn btn-more-all" onclick="DPUB_APP.showAllArchive()">📋 Semua (' + totalCount + ')</button>' +
        '</div>'
      );
    }

    if (visibleList.length > ARCHIVE_STEP) {
      controls.push(
        '<button type="button" class="btn btn-more-all" onclick="DPUB_APP.collapseArchive()">⬆️ Ringkas ke 10 Data Terbaru</button>'
      );
    }

    if (totalCount > ARCHIVE_STEP) {
      controls.push(
        '<div class="archive-foot">Menampilkan <strong>' + visibleList.length + '</strong> dari <strong>' + totalCount + '</strong> arsip tersimpan.</div>'
      );
    }

    const controlsHtml = controls.length > 0 ? '<div class="archive-controls">' + controls.join("") + '</div>' : "";
    const unitNoun = (currentConfig && currentConfig.itemNoun) ? currentConfig.itemNoun : "poin";
    const isDashboard = Boolean(options.isDashboard);

    container.innerHTML = '<div class="history-list">' + visibleList.map(function(item) {
      const lineCount = item.locCount || (item.isi ? item.isi.split(/\r?\n/).filter(Boolean).length : 0);
      const statusText = item.statusTayang || "Siap Posting";
      const isDone = statusText.toLowerCase().includes("publikasi") || statusText.toLowerCase().includes("tayang");
      const safeId = escapeHtml(item.id);

      let catTag = "";
      if (isDashboard && item.kategori) {
        const cls = item.kategori === "Ucapan" ? "cat-ucapan" : (item.kategori === "Informatif" ? "cat-info" : "");
        catTag = '<span class="cat-badge ' + cls + '">' + escapeHtml(item.kategori) + '</span>';
      }

      const linksHtml = (item.linkDesain || item.linkTayang)
        ? '<div class="link-badges">' +
            (item.linkDesain ? '<a class="link-tag" href="' + escapeHtml(item.linkDesain) + '" target="_blank" rel="noopener">🎨 File Desain</a>' : '') +
            (item.linkTayang ? '<a class="link-tag ig" href="' + escapeHtml(item.linkTayang) + '" target="_blank" rel="noopener">📱 Postingan Tayang</a>' : '') +
          '</div>'
        : "";

      const firstBtn = isDashboard
        ? '<button type="button" class="h-btn h-btn-link" onclick="DPUB_APP.editRecordLinks(\'' + safeId + '\')">🔗 Link</button>'
        : '<button type="button" class="h-btn h-btn-load" onclick="DPUB_APP.loadHistoryItem(\'' + safeId + '\')">✏️ Muat</button>';

      return (
        '<div class="history-item">' +
          '<div class="history-top-row">' +
            '<div class="history-meta">' + catTag + escapeHtml(item.tanggal) + ' • ' + escapeHtml(item.unit) + '</div>' +
            '<button type="button" class="status-pill ' + (isDone ? 'done' : '') + '" style="border:none;cursor:pointer;" onclick="DPUB_APP.cycleRecordStatus(\'' + safeId + '\')" title="Ketuk untuk ganti status">' + escapeHtml(statusText) + '</button>' +
          '</div>' +
          '<div class="history-title">' + escapeHtml(item.judul) + '</div>' +
          '<div class="history-sub">' + lineCount + ' ' + unitNoun + ' • PIC: <strong>' + escapeHtml(item.pic || 'Tim Sosmed') + '</strong> • ' + escapeHtml(item.savedAt) + '</div>' +
          linksHtml +
          '<div class="history-actions">' +
            firstBtn +
            '<button type="button" class="h-btn" onclick="DPUB_APP.copyHistoryField(\'' + safeId + '\', \'prompt\')">📋 Prompt</button>' +
            '<button type="button" class="h-btn" onclick="DPUB_APP.copyHistoryField(\'' + safeId + '\', \'caption\')">💬 Caption</button>' +
            '<button type="button" class="h-btn h-btn-del" style="margin-left:4px;" onclick="DPUB_APP.deleteHistoryItem(\'' + safeId + '\')">🗑️</button>' +
          '</div>' +
        '</div>'
      );
    }).join("") + '</div>' + controlsHtml;
  }

  function copyText(elementId, successMsg) {
    const el = document.getElementById(elementId);
    if (el) copyRawString(el.textContent, successMsg);
  }

  function copyRawString(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(function() { showToast(successMsg); })
        .catch(function() { fallbackCopy(text, successMsg); });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (err) {
      showToast("Gagal menyalin otomatis, silakan salin manual.");
    }
    document.body.removeChild(ta);
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = "✅ " + msg;
    toast.classList.add("show");
    setTimeout(function() { toast.classList.remove("show"); }, 2400);
  }

  function setupPwa() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(function() {});
    }
    window.addEventListener("beforeinstallprompt", function(e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      const pwaBanner = document.getElementById("pwaBanner");
      if (pwaBanner) pwaBanner.style.display = "flex";
    });
  }

  async function installPwaApp() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    const pwaBanner = document.getElementById("pwaBanner");
    if (pwaBanner) pwaBanner.style.display = "none";
    if (choice && choice.outcome === "accepted") {
      showToast("Aplikasi terpasang di layar utama HP!");
    }
  }

  function initPage(config) {
    currentConfig = config;
    setupPwa();
    loadMasterCache();
    rebuildSharedControls();
    renderHolidayReminder();

    const loaded = loadDraft();
    if (!loaded) {
      setTodayDate();
      if (config.onInitDefault) config.onInitDefault();
    }
    if (config.onGenerate) config.onGenerate();

    const cachedList = loadRecordsCache();
    if (cachedList && cachedList.length > 0) {
      cachedRecords = cachedList;
      if (currentConfig.onRecordsLoaded) {
        currentConfig.onRecordsLoaded(cachedRecords);
      } else {
        renderArchive(cachedRecords);
      }
    }

    fetchCloudData();
  }

  return {
    initPage: initPage,
    normalizeSidoarjoText: normalizeSidoarjoText,
    getMasterList: getMasterList,
    findMasterItem: findMasterItem,
    resolveSelectName: resolveSelectName,
    getGlobalDefault: getGlobalDefault,
    getFlowAssets: getFlowAssets,
    getThreeLogosRuleEN: getThreeLogosRuleEN,
    getCharacterIdentityLockEN: getCharacterIdentityLockEN,
    getCameraVariationEN: getCameraVariationEN,
    analyzeScheduleDensity: analyzeScheduleDensity,
    getMedsosConfig: getMedsosConfig,
    getMedsosInstructionEN: getMedsosInstructionEN,
    getNegativePromptEN: getNegativePromptEN,
    getExtraHashtags: getExtraHashtags,
    buildVideoPromptEN: buildVideoPromptEN,
    updateAllOutputs: updateAllOutputs,
    formatTanggalIndo: formatTanggalIndo,
    parseDateIndoSmart: parseDateIndoSmart,
    syncDateFromPicker: syncDateFromPicker,
    setTodayDate: setTodayDate,
    advanceDateOneDay: advanceDateOneDay,
    parseLines: parseLines,
    saveDraft: saveDraft,
    saveCustomRecordObject: saveCustomRecordObject,
    saveRecord: saveRecord,
    updateExistingRecord: updateExistingRecord,
    clearEditMode: clearEditMode,
    saveAndCopyPrompt: saveAndCopyPrompt,
    fetchCloudData: fetchCloudData,
    cycleRecordStatus: cycleRecordStatus,
    editRecordLinks: editRecordLinks,
    loadHistoryItem: loadHistoryItem,
    copyHistoryField: copyHistoryField,
    deleteHistoryItem: deleteHistoryItem,
    renderArchive: renderArchive,
    loadMoreArchive: loadMoreArchive,
    showAllArchive: showAllArchive,
    collapseArchive: collapseArchive,
    copyText: copyText,
    copyRawString: copyRawString,
    installPwaApp: installPwaApp,
    showToast: showToast
  };
})();
