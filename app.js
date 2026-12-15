window.DPUB_APP = (function() {
  const MASTER_CACHE_KEY = "dpubmsda_master_cache_v6";
  const ARCHIVE_STEP = 10;

  let cachedRecords = [];
  let visibleArchiveLimit = ARCHIVE_STEP;
  let lastSavedSignature = "";
  let currentConfig = null;
  let serverPinRequired = false;
  let sessionPinCache = "";

  const DEFAULT_MASTER = {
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
        en1: "Field officer directing a large yellow hydraulic excavator dredging sediment, aquatic weeds, and trash from a canal into the bed of a yellow dump truck beside a clean waterway and green trees",
        en2: "Hari ini tim menurunkan alat berat (excavator) untuk melakukan pengerukan sedimen, tumbuhan air, dan sampah saluran agar kapasitas tampung air tetap optimal dan aliran lancar."
      },
      {
        nama: "Satgas Tenaga Afvour UPTD & Pasu Kota (Sabit, Cakar & Mesin Potong Rumput)",
        en1: "Team of civic river maintenance workers actively clearing overgrown grass, weeds, and debris along a riverbank and afvour canal using sickles (sabit), rakes (cakar), and brush cutters (mesin potong rumput)",
        en2: "Hari ini tim lapangan melaksanakan pembersihan aliran sungai dan afvour dari rumput liar, tanaman air, serta sampah guna menjaga kelancaran aliran air di wilayah Kabupaten Sidoarjo."
      },
      {
        nama: "Satgas Drainase (Pembersihan Saluran & Karung Sampah)",
        en1: "Team of drainage maintenance officers cleaning trash and sediment from urban drainage canals using sickles (sabit) and rakes (cakar) and loading the collected waste into neat sacks (karung)",
        en2: "Hari ini petugas melaksanakan pembersihan dan pengangkatan sampah serta sedimen pada saluran drainase untuk menjaga kelancaran aliran air dan mencegah genangan."
      },
      {
        nama: "Satgas Irigasi / SDA (Pembersihan Saluran Irigasi & Karung)",
        en1: "Team of irrigation canal maintenance workers clearing aquatic weeds and debris from agricultural irrigation channels using sickles (sabit) and rakes (cakar) and placing the waste into sacks (karung) surrounded by lush green fields",
        en2: "Hari ini tim melaksanakan pembersihan gulma, rumput liar, dan sampah di jaringan saluran irigasi agar distribusi air ke lahan pertanian tetap terjaga lancar."
      },
      {
        nama: "Satgas Jalan (Penambalan Aspal & Stamper)",
        en1: "Road repair crew patching damaged asphalt road pavement using a vibratory plate compactor (stamper) beside neat orange traffic cones along a tidy street",
        en2: "Hari ini tim melaksanakan pemeliharaan dan perbaikan perkerasan jalan (penambalan lubang/overlay) demi menjaga keamanan, kenyamanan, dan kelancaran mobilitas pengguna jalan."
      },
      {
        nama: "Satgas Jembatan & Bangunan Pelengkap",
        en1: "Civic bridge maintenance crew inspecting, cleaning, and repairing concrete bridge railings and abutments over a clean river",
        en2: "Hari ini tim melaksanakan pemeriksaan dan pemeliharaan struktur jembatan serta bangunan pelengkap jalan demi keselamatan dan kenyamanan masyarakat."
      },
      {
        nama: "Satgas Rumah Pompa & Pengendalian Banjir",
        en1: "Technical flood-control officers operating and maintaining modern drainage water pumps beside a tidy canal embankment",
        en2: "Hari ini tim melaksanakan pemeliharaan dan kesiapsiagaan operasional rumah pompa pengendali banjir guna mengantisipasi peningkatan debit air."
      },
      {
        nama: "Custom (Isi Manual di Kolom Detail)",
        en1: "Civic public works fieldwork scene featuring officers working energetically to maintain public infrastructure",
        en2: "Hari ini tim lapangan kembali bergerak melaksanakan pemeliharaan infrastruktur demi kelancaran dan kenyamanan aktivitas masyarakat Kabupaten Sidoarjo."
      }
    ],
    VARIASI_ADEGAN: [
      {
        nama: "Sudut Pandang 1: Wide Pagi Cerah (Golden Morning)",
        en1: "wide establishing shot in crisp golden morning sunlight with soft long shadows, clear bright blue sky, and expansive view of the canal and surrounding Sidoarjo landscape"
      },
      {
        nama: "Sudut Pandang 2: Heroic Eye-Level Satgas Beraksi",
        en1: "dynamic eye-level medium-wide heroic shot focusing closely on the energetic teamwork of Satgas DPUBMSDA officers in action with crisp foreground depth"
      },
      {
        nama: "Sudut Pandang 3: Elevated Drone / Bird's-Eye View",
        en1: "elevated three-quarter aerial drone perspective overlooking the canal waterway, heavy machinery, and neat embankment in bright daylight"
      },
      {
        nama: "Sudut Pandang 4: Siang Cerah Terik & Awan Putih",
        en1: "bright high-noon clear daylight with vivid saturated colors, fluffy white cumulus clouds, and crisp high-contrast outdoor clarity"
      },
      {
        nama: "Sudut Pandang 5: Sore Hangat Menjelang Senja",
        en1: "warm late-afternoon golden-hour sunlight casting a welcoming amber glow across the fieldwork scene and clean waterway"
      },
      {
        nama: "Sudut Pandang 6: Fokus Gotong Royong & Detail Peralatan",
        en1: "balanced medium group composition highlighting coordinated teamwork and clear details of maintenance tools and safety gear in bright daylight"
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
    BANK_ASET_FLOW: [
      { nama: "Logo SDA", en1: "Logo_SDA", en2: "Pojok kiri atas" },
      { nama: "Logo PU", en1: "Logo_PU", en2: "Pojok kanan atas" },
      { nama: "Logo BerAKHLAK", en1: "Logo_BerAKHLAK", en2: "Panel putih pojok kanan bawah" },
      { nama: "Foto Kepala Dinas", en1: "Foto_Kadis", en2: "Tokoh kanan poster ucapan/informatif" }
    ],
    DEFAULT_SETTING: [
      { nama: "DEFAULT_TEMPLATE_POSTER", en1: "Royal Classic DPUBMSDA (Flagship)" },
      { nama: "DEFAULT_GAYA_VISUAL", en1: "Anime / Studio Ghibli Cerah (Sesuai Contoh)" },
      { nama: "DEFAULT_RASIO_JADWAL", en1: "9:16 (Story IG / Reels / TikTok / Status WA)" },
      { nama: "DEFAULT_FORMAT_MEDSOS", en1: "Box 4 Baris (Vertikal Kiri Bawah)" },
      { nama: "DEFAULT_GAYA_CAPTION", en1: "Informatif & Lugas" }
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
      { nama: "Box 4 Baris (Vertikal Kiri Bawah)", en1: 'Display a compact vertical rounded box at the bottom-left corner titled "Media Sosial Kami :" with a bold blue header and yellow accent strokes, stacking all {MEDSOS_COUNT} social media accounts neatly in 1 vertical column ({MEDSOS_COUNT} stacked rows from top to bottom), leaving ample clear breathing room on the bottom-right side for the white BerAKHLAK logo panel. Display official icons and exact handles — {MEDSOS_LIST}.' },
      { nama: "Box 2 Baris (Grid 2x2 Kiri Bawah)", en1: 'Display a compact rounded box at the bottom-left corner titled "Media Sosial Kami :" with a clean border, arranging the {MEDSOS_COUNT} social media accounts in a neat 2x2 grid, keeping the bottom-right corner completely free for the white BerAKHLAK logo panel. Exact handles — {MEDSOS_LIST}.' },
      { nama: "Tidak Tampilkan", en1: "Omit the social media box completely, keeping only clean dynamic curved graphic waves on the bottom-left while placing the white BerAKHLAK logo panel cleanly in the bottom-right corner." }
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
    if (sessionPinCache) return sessionPinCache;
    try {
      const saved = sessionStorage.getItem("dpubmsda_session_pin");
      if (saved) return saved;
    } catch (e) {}
    return "";
  }

  function ensurePinIfRequired() {
    let pin = getTeamPin();
    if (!pin && serverPinRequired) {
      const entered = window.prompt("Masukkan PIN Akses Tim DPUBMSDA untuk menyimpan/mengubah data:");
      if (entered) {
        pin = entered.trim();
        sessionPinCache = pin;
        try { sessionStorage.setItem("dpubmsda_session_pin", pin); } catch (e) {}
      }
    }
    return pin;
  }

  function getMasterList(kat) {
    return (MASTER[kat] && MASTER[kat].length > 0) ? MASTER[kat] : (DEFAULT_MASTER[kat] || []);
  }

  function findMasterItem(kat, valOrIndex) {
    const list = getMasterList(kat);
    if (!list.length) return { nama: "", en1: "", en2: "" };
    if (valOrIndex !== undefined && valOrIndex !== null) {
      const str = String(valOrIndex).trim();
      const byName = list.find(function(x) { return x.nama === str; });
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
    const sdaItem = findMasterItem("BANK_ASET_FLOW", "Logo SDA");
    const puItem = findMasterItem("BANK_ASET_FLOW", "Logo PU");
    const berItem = findMasterItem("BANK_ASET_FLOW", "Logo BerAKHLAK");
    const kadisItem = findMasterItem("BANK_ASET_FLOW", "Foto Kepala Dinas");
    return {
      sda: (sdaItem && sdaItem.nama === "Logo SDA" && sdaItem.en1) ? sdaItem.en1 : "Logo_SDA",
      pu: (puItem && puItem.nama === "Logo PU" && puItem.en1) ? puItem.en1 : "Logo_PU",
      berakhlak: (berItem && berItem.nama === "Logo BerAKHLAK" && berItem.en1) ? berItem.en1 : "Logo_BerAKHLAK",
      kadis: (kadisItem && kadisItem.nama === "Foto Kepala Dinas" && kadisItem.en1) ? kadisItem.en1 : "Foto_Kadis"
    };
  }

  function getThreeLogosRuleEN() {
    const a = getFlowAssets();
    return '[BRANDING & 3 LOGOS RULE (GOOGLE FLOW ASSET BANK)]: Automatically call and place the 3 saved assets from Google Flow Asset Bank ("' + a.sda + '", "' + a.pu + '", and "' + a.berakhlak + '") preserving their exact original shapes, colors, emblems, and lettering without distortion: (1) TOP-LEFT CORNER: Place saved asset "' + a.sda + '" (Logo SDA) at a compact, modest, and proportional badge size; (2) TOP-RIGHT CORNER: Place saved asset "' + a.pu + '" (Logo PU) at the EXACT SAME compact height and visual scale as "' + a.sda + '" so both top logos look balanced, neat, and never oversized; (3) BOTTOM-RIGHT CORNER: Place saved asset "' + a.berakhlak + '" (Logo BerAKHLAK) inside a clean, solid pure-white rounded rectangular badge panel with subtle soft shadow, aligned horizontally with the bottom-left social media box. Maintain clean safe margins around all 3 logos so no text, banners, or illustrations overlap them.';
  }

  function getSatgasIdentityLockEN() {
    return '[CHARACTER & UNIFORM IDENTITY LOCK]: All field officers MUST consistently wear the official bright yellow-and-royal-blue reflective long-sleeve uniform with bold text "Satgas DPUBMSDA" printed on the back and a yellow safety helmet, maintaining a cohesive, friendly, professional civic visual identity across daily editions.';
  }

  function getDailyVariationEN(selectedValue, dateText) {
    const list = getMasterList("VARIASI_ADEGAN");
    if (!list.length) return "";
    if (selectedValue && selectedValue !== "AUTO_DAILY") {
      const found = findMasterItem("VARIASI_ADEGAN", selectedValue);
      return found.en1;
    }
    const parsed = parseDateIndoSmart(dateText || "");
    const dayIdx = parsed ? parsed.dateObj.getDay() : (new Date().getDay());
    const picked = list[dayIdx % list.length];
    return picked.en1 + " (Daily visual variation #" + ((dayIdx % list.length) + 1) + " for fresh audience appeal while preserving consistent brand layout)";
  }

  function analyzeTextDensity(lines) {
    const count = Array.isArray(lines) ? lines.length : 0;
    const chars = Array.isArray(lines) ? lines.join(" ").length : 0;

    if (count >= 9 || chars > 480) {
      return {
        level: "high",
        count: count,
        chars: chars,
        label: "🟠 Sangat Padat (" + count + " item • " + chars + " kar.) — Otomatis Mode 2-Kolom (Disarankan bagi 2 slide)",
        promptDirectiveEN: "HIGH-DENSITY TWO-COLUMN GRID LAYOUT: Because there are " + count + " items, arrange all numbered items neatly into a balanced 2-column grid (left column items 1–" + Math.ceil(count / 2) + ", right column items " + (Math.ceil(count / 2) + 1) + "–" + count + ") inside an expanded schedule/info panel with crisp compact typography and thin dividers so every single word remains 100% legible without shrinking too small or overflowing."
      };
    }
    if (count >= 6 || chars > 280) {
      return {
        level: "medium",
        count: count,
        chars: chars,
        label: "🟡 Kepadatan Sedang (" + count + " item • " + chars + " kar.) — Otomatis Mode Kompak Rapat",
        promptDirectiveEN: "MEDIUM-DENSITY COMPACT LAYOUT: Expand the central schedule/info panel vertically and use clean compact typography with tight, disciplined line spacing so all " + count + " items fit comfortably in a single column with zero text clipping or crowding."
      };
    }
    return {
      level: "normal",
      count: count,
      chars: chars,
      label: "🟢 Kepadatan Normal (" + count + " item • " + chars + " kar.) — Layout Standar Lega",
      promptDirectiveEN: "STANDARD SPACIOUS LAYOUT: Use generous vertical breathing room and large, ultra-legible typography for all " + count + " items."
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
      .replace(/\{MEDSOS_LIST\}/g, cfg.promptList)
      .replace(/all 4 social media accounts/g, "all " + cfg.accountCount + " social media accounts")
      .replace(/\(4 stacked rows from top to bottom\)/g, "(" + cfg.accountCount + " stacked rows from top to bottom)")
      .replace(/the 4 social media accounts/g, "the " + cfg.accountCount + " social media accounts")
      .replace(/Instagram:\s*@dpubmsda_sidoarjo,\s*TikTok:\s*@dpubmsda_sidoarjo,\s*Facebook:\s*dpubmsda\.sidoarjo,\s*WhatsApp:\s*0821-4134-0670/g, cfg.promptList);
  }

  function switchOutputTab(tabId, btnEl) {
    const panels = document.querySelectorAll(".out-panel");
    panels.forEach(function(p) { p.style.display = "none"; });
    const target = document.getElementById(tabId);
    if (target) target.style.display = "block";

    const tabs = document.querySelectorAll(".out-tab");
    tabs.forEach(function(t) { t.classList.remove("active"); });
    if (btnEl) btnEl.classList.add("active");
  }

  function updateAllOutputs(opts) {
    if (opts.imagePrompt !== undefined) {
      const pEl = document.getElementById("outputPrompt");
      if (pEl) pEl.textContent = opts.imagePrompt;
    }
    if (opts.videoPrompt !== undefined) {
      const vEl = document.getElementById("outputVideoPrompt");
      if (vEl) vEl.textContent = opts.videoPrompt;
    }
    if (opts.broadcastWa !== undefined) {
      const wEl = document.getElementById("outputBroadcastWa");
      if (wEl) wEl.textContent = opts.broadcastWa;
    }
    if (opts.captionIg !== undefined) {
      const cEl = document.getElementById("outputCaption");
      if (cEl) cEl.textContent = opts.captionIg;
      const statEl = document.getElementById("charStat");
      if (statEl) {
        const len = opts.captionIg.length;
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
    if (prevVal && list.some(function(x) { return x.nama === prevVal; })) {
      el.value = prevVal;
    } else if (preferredName && list.some(function(x) { return x.nama === preferredName; })) {
      el.value = preferredName;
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
    const defs = (currentConfig && currentConfig.defaults) ? currentConfig.defaults : {};
    const defTemplate = getGlobalDefault("DEFAULT_TEMPLATE_POSTER", defs.templatePoster || "Royal Classic DPUBMSDA (Flagship)");
    const defGaya = getGlobalDefault("DEFAULT_GAYA_VISUAL", defs.gayaVisual || "Anime / Studio Ghibli Cerah (Sesuai Contoh)");
    const defRasio = defs.rasioPlatform || getGlobalDefault("DEFAULT_RASIO_JADWAL", "9:16 (Story IG / Reels / TikTok / Status WA)");
    const defMedsos = getGlobalDefault("DEFAULT_FORMAT_MEDSOS", defs.formatMedsos || "Box 4 Baris (Vertikal Kiri Bawah)");
    const defCaption = defs.gayaCaption || getGlobalDefault("DEFAULT_GAYA_CAPTION", "Informatif & Lugas");

    populateSelectByName("unitBidang", "UNIT_BIDANG", defs.unitBidang);
    populateSelectByName("statusTayang", "STATUS_TAYANG", defs.statusTayang || "Siap Posting");
    populateSelectByName("presetIlustrasi", "PRESET_ILUSTRASI", defs.presetIlustrasi);
    populateSelectByName("templatePoster", "TEMPLATE_POSTER", defTemplate);
    populateSelectByName("nuansaUcapan", "NUANSA_UCAPAN", defs.nuansaUcapan);
    populateSelectByName("layoutInformatif", "LAYOUT_INFORMATIF", defs.layoutInformatif);
    populateSelectByName("gayaVisual", "GAYA_VISUAL", defGaya);
    populateSelectByName("rasioPlatform", "RASIO_PLATFORM", defRasio);
    populateSelectByName("formatMedsos", "FORMAT_MEDSOS", defMedsos);
    populateSelectByName("gayaCaption", "GAYA_CAPTION", defCaption);

    const varEl = document.getElementById("variasiAdegan");
    if (varEl) {
      const prevVar = varEl.value;
      varEl.innerHTML = '<option value="AUTO_DAILY">🎲 Otomatis Variasi Harian (Sesuai Hari/Tanggal)</option>';
      getMasterList("VARIASI_ADEGAN").forEach(function(item) {
        const opt = document.createElement("option");
        opt.value = item.nama;
        opt.textContent = item.nama;
        varEl.appendChild(opt);
      });
      if (prevVar && Array.from(varEl.options).some(function(o) { return o.value === prevVar; })) {
        varEl.value = prevVar;
      }
    }

    populateChips("picChips", "DAFTAR_PIC", function(val) {
      const picInput = document.getElementById("namaPic");
      if (picInput) picInput.value = val;
      saveDraft();
    });

    if (currentConfig && currentConfig.judulChipsId && currentConfig.judulMasterKat) {
      populateChips(currentConfig.judulChipsId, currentConfig.judulMasterKat, function(val) {
        const jInput = document.getElementById("judulUtama");
        if (jInput) jInput.value = val;
        if (currentConfig.onGenerate) currentConfig.onGenerate();
      });
    }

    const previewEl = document.getElementById("medsosLivePreview");
    if (previewEl) {
      const cfg = getMedsosConfig();
      previewEl.innerHTML = "<strong>Akun Aktif (MASTER_DATA):</strong> " + escapeHtml(cfg.promptList) + "<br><strong>Hashtag:</strong> " + escapeHtml(cfg.hashtags);
    }

    const assetBox = document.getElementById("assetBankPreview");
    if (assetBox) {
      const a = getFlowAssets();
      assetBox.innerHTML =
        '<div class="logo-pill">↖️ Kiri Atas: <strong>Logo SDA</strong><br><span class="asset-code">' + escapeHtml(a.sda) + '</span></div>' +
        '<div class="logo-pill">↗️ Kanan Atas: <strong>Logo PU</strong><br><span class="asset-code">' + escapeHtml(a.pu) + '</span></div>' +
        '<div class="logo-pill">↙️ Kiri Bawah: <strong>Box Medsos</strong><br><span class="asset-code">Otomatis Teks</span></div>' +
        '<div class="logo-pill">↘️ Kanan Bawah: <strong>Panel Putih</strong><br><span class="asset-code">' + escapeHtml(a.berakhlak) + '</span></div>';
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
    const m = String(text || "").match(/(?:(Senin|Selasa|Rabu|Kamis|Jumat|Jum'at|Sabtu|Minggu)\s*,?\s*)?(\d{1,2})\s+(Januari|Jan|Februari|Feb|Peb|Maret|Mar|April|Apr|Mei|Juni|Jun|Juli|Jul|Agustus|Ags|Agu|September|Sep|Sept|Oktober|Okt|November|Nov|Nop|Desember|Des)\.?\s+(\d{4})/i);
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
    const ms = String(text || "").match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/);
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

  function parseLines(rawText) {
    return String(rawText || "")
      .split(/\r?\n/)
      .map(function(line) { return line.trim(); })
      .filter(function(line) { return line.length > 0; })
      .map(function(line) {
        return line.replace(/^(\d+[\.\)\-:]\s*|[\-\•\*]\s*)/, "").trim();
      });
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
    try { localStorage.setItem(MASTER_CACHE_KEY, JSON.stringify(MASTER));
