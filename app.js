window.DPUB_APP = (function() {
  const MASTER_CACHE_KEY = "dpubmsda_master_cache_v10";
  const KALENDER_CACHE_KEY = "dpubmsda_kalender_2027_v1";
  const RECORDS_CACHE_PREFIX = "dpubmsda_records_cache_v1_";
  const PIN_SESSION_KEY = "dpubmsda_team_pin_v1";
  const ARCHIVE_STEP = 10;

  let cachedRecords = [];
  let visibleArchiveLimit = ARCHIVE_STEP;
  let lastSavedSignature = "";
  let currentConfig = null;
  let editingRecordId = null;
  let deferredInstallPrompt = null;
  let KALENDER_2027 = [];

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
      { nama: "TEMPLATE_JADWAL", en1: "Clean Civic Editorial", en2: "Template bawaan Jadwal Harian" },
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
      { nama: "Jadwal Satgas Jalan" },
      { nama: "Jadwal Satgas Alat Berat (Drainase)" },
      { nama: "Jadwal Satgas Jembatan" },
      { nama: "Jadwal Satgas Rumah Pompa" }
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
      }
    ],
    TEMPLATE_POSTER: [
      {
        nama: "Royal Classic DPUBMSDA (Flagship)",
        en1: "bold arched 3D WordArt display typography, top line bright white with thick dark navy outline, main line vibrant golden yellow with thick navy outline and drop shadow, dynamic yellow burst accents on both sides, paired with a bold golden yellow ribbon banner directly underneath",
        en2: "bright warm cream-white rounded card background with crisp royal blue and golden yellow double border, deep royal blue pill date header with white calendar icon, bright yellow circular number badges, dark navy bold text for effortless readability"
      },
      {
        nama: "Clean Civic Editorial",
        en1: "bold uppercase modern civic display typography inside a sleek angled bright royal-blue and golden-yellow header badge with crisp white border, paired with a clean minimal ribbon subtitle underneath",
        en2: "clean pure white rounded card background with subtle soft elevation shadow, crisp royal blue top accent bar, royal blue pill date header with white calendar icon, dark navy circular number badges with white numbers, dark charcoal bold text"
      }
    ],
    NUANSA_UCAPAN: [
      {
        nama: "Hari Bakti PU & Kedinasan (Biru Navy & Kuning DPUBMSDA)",
        en1: "bold arched 3D golden-yellow and pure white civic display typography with deep royal-navy outline and clean drop shadow, paired with a deep royal-blue ribbon banner with yellow trim",
        en2: "official DPUBMSDA royal-blue and energetic golden-yellow celebratory framing with subtle modern infrastructure geometric lines, crisp cream-white rounded quote card with royal-blue and yellow double border and sharp dark navy text"
      }
    ],
    LAYOUT_INFORMATIF: [
      {
        nama: "Alur Langkah (Step-by-Step Flow)",
        en1: "sequential vertical step-by-step flow cards connected by directional arrows, each step featuring a bold circular step badge (1, 2, 3...), concise title/instruction text, and a small supporting mini-icon"
      }
    ],
    GAYA_VISUAL: [
      { nama: "Anime / Studio Ghibli Cerah (Sesuai Contoh)", en1: "vibrant Japanese anime and Studio Ghibli inspired cel-shaded illustration, crisp clean ink linework, bright sunlit sky with fluffy clouds, lush vivid colors, energetic daylight atmosphere, ultra sharp 8K resolution" },
      { nama: "3D Pixar / Animasi Ramah", en1: "charming 3D stylized Pixar-like animation render, expressive friendly characters, soft warm daylight studio lighting, rich smooth textures, vibrant saturated colors, clean 8K render" }
    ],
    RASIO_PLATFORM: [
      { nama: "9:16 (Story IG / Reels / TikTok / Status WA)", en1: "vertical 9:16 aspect ratio, full-screen mobile infographic poster layout" },
      { nama: "4:5 (Feed Instagram / Facebook Portrait)", en1: "vertical 4:5 aspect ratio, tall social media feed poster layout" },
      { nama: "1:1 (Feed Persegi IG / FB / WA)", en1: "square 1:1 aspect ratio, balanced compact social media poster layout" }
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
    SIDOARJO_TYPO_MAP.forEach(function(pair) { out = out.replace(pair[0], pair[1]); });
    SIDOARJO_KECAMATAN.forEach(function(kec) {
      out = out.replace(new RegExp("\\b" + kec + "\\b", "gi"), kec);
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
    if (window.APP_CONFIG && window.APP_CONFIG.TEAM_PIN) return String(window.APP_CONFIG.TEAM_PIN).trim();
    try { return localStorage.getItem(PIN_SESSION_KEY) || ""; } catch (e) { return ""; }
  }

  function ensurePinAccess(pinRequiredFromServer) {
    if (!pinRequiredFromServer) return true;
    const savedPin = getTeamPin();
    if (savedPin) return true;
    const entered = window.prompt("Masukkan PIN Akses Tim DPUBMSDA untuk menyimpan/mengubah data:");
    if (entered && entered.trim()) {
      try { localStorage.setItem(PIN_SESSION_KEY, entered.trim()); } catch (e) {}
      return true;
    }
    return false;
  }

  function normalizeMatchKey(val) {
    return String(val || "").replace(/\s+/g, " ").trim().toLowerCase();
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
      if (/^\d+$/.test(str) && list[Number(str)]) return list[Number(str)];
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
    return {
      sda: findMasterItem("ASET_FLOW", "Logo_SDA").en1 || "@Logo_SDA",
      pu: findMasterItem("ASET_FLOW", "Logo_PU").en1 || "@Logo_PU",
      berakhlak: findMasterItem("ASET_FLOW", "Logo_BerAKHLAK").en1 || "@Logo_BerAKHLAK",
      kadis: findMasterItem("ASET_FLOW", "Foto_Kadis").en1 || "@Foto_Kadis"
    };
  }

  function getThreeLogosRuleEN() {
    const a = getFlowAssets();
    return [
      "[STRICT LOGO POSITION & SIZE LOCK]:",
      "- TOP-LEFT (" + a.sda + "): Small fixed badge (~6–7% canvas width), placed cleanly in the top-left margin.",
      "- TOP-RIGHT (" + a.pu + "): IDENTICAL pixel height and visual scale to " + a.sda + ".",
      "- BOTTOM-RIGHT (" + a.berakhlak + "): Placed inside a crisp solid pure-white rounded badge box aligned on the same baseline as the bottom-left social box."
    ].join("\n");
  }

  function getCharacterIdentityLockEN() {
    return '[CHARACTER IDENTITY LOCK]: Field personnel wear a bright yellow long-sleeve reflective uniform with royal-blue trim, bold "Satgas DPUBMSDA" text on the back, and a yellow safety helmet.';
  }

  function getCameraVariationEN(selectedName, tanggalText) {
    const list = getMasterList("CAMERA_VARIATIONS");
    const chosen = findMasterItem("CAMERA_VARIATIONS", selectedName);
    if (chosen && chosen.en1 && chosen.en1 !== "AUTO") return chosen.en1;
    const pool = list.filter(function(x) { return x.en1 && x.en1 !== "AUTO"; });
    if (!pool.length) return "eye-level heroic medium-wide angle in bright daylight";
    let hash = 0;
    const seed = String(tanggalText || new Date().toDateString());
    for (let i = 0; i < seed.length; i++) hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    return pool[Math.abs(hash) % pool.length].en1;
  }

  function analyzeScheduleDensity(locations) {
    const count = locations.length;
    const totalChars = locations.join(" ").length;
    if (count === 0) {
      return { level: "warn", badgeText: "📝 Kosong (0 lokasi)", panelRuleEN: "1-column spacious card layout." };
    }
    if (count >= 9 || totalChars > 420) {
      return { level: "alert", badgeText: "⚠️ Padat (" + count + " lokasi)", panelRuleEN: "2-column compact card layout." };
    }
    if (count >= 6 || totalChars > 260) {
      return { level: "warn", badgeText: "📐 Sedang (" + count + " lokasi)", panelRuleEN: "1-column compact card layout." };
    }
    return { level: "ok", badgeText: "✅ Ideal (" + count + " lokasi)", panelRuleEN: "1-column spacious card layout." };
  }

  function getMedsosConfig() {
    const list = getMasterList("DATA_MEDSOS");
    const accounts = list.filter(function(item) {
      return item.en1 && String(item.en2 || "").toUpperCase().indexOf("HASHTAG") !== 0;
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
      const second = accounts[i + 1];
      captionRows.push(second
        ? "• " + (first.en2 || first.nama) + ": " + first.en1 + " | " + (second.en2 || second.nama) + ": " + second.en1
        : "• " + (first.en2 || first.nama) + ": " + first.en1);
    }
    accounts.forEach(function(a) { waRows.push("• " + a.nama + ": " + a.en1); });
    return {
      accountCount: accounts.length || 4,
      promptList: promptList,
      captionLines: captionRows.join("\n"),
      waLines: waRows.join("\n"),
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

  function getNegativePromptEN(isNonAlatBerat) {
    const negList = getMasterList("NEGATIVE_PROMPT");
    const parts = [];
    const umumItem = negList.find(function(x) { return normalizeMatchKey(x.nama) === "umum"; });
    const nonAbItem = negList.find(function(x) { return normalizeMatchKey(x.nama) === "non_alat_berat"; });
    if (isNonAlatBerat) {
      parts.push((nonAbItem && nonAbItem.en1) || "NO excavator, NO backhoe, NO dump truck, NO bulldozer, NO heavy machinery");
    }
    parts.push((umumItem && umumItem.en1) || "no watermarks, no garbled text");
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

  function buildVideoPromptEN(opts) {
    const a = getFlowAssets();
    return [
      "[IMAGE-TO-VIDEO MOTION PROMPT — GOOGLE FLOW / VEO (6–8 SECONDS)]:",
      "Animate (" + opts.title + "): " + (opts.motion || "gentle natural motion"),
      "[STRICT TEXT & BRANDING LOCK]: Keep text, " + a.sda + ", " + a.pu + ", and " + a.berakhlak + " stationary and crisp."
    ].join("\n");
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
      statEl.textContent = (len <= 2200 ? "✅ Aman (" : "⚠️ Melebihi batas IG (") + len.toLocaleString("id-ID") + "/2.200 karakter)";
    }
  }

  function parseRecordState(item) {
    if (!item) return null;
    if (item.state && typeof item.state === "object") return item.state;
    const raw = item.stateJson || item.pic || "";
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{")) return null;
    try { return JSON.parse(trimmed); } catch (e) { return null; }
  }

  function extractCleanPic(item) {
    const state = parseRecordState(item);
    if (state && state.namaPic) return String(state.namaPic).trim();
    const rawPic = String(item && item.pic ? item.pic : "").trim();
    if (!rawPic || rawPic.startsWith("{")) return "Tim Sosmed";
    return rawPic;
  }

  function extractCleanStatus(item) {
    const state = parseRecordState(item);
    const rawStatus = String((item && item.statusTayang) || (state && state.statusTayang) || "Siap Posting").trim();
    if (!rawStatus || rawStatus.startsWith("{")) return "Siap Posting";
    return rawStatus;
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
    if (matchedPrev) el.value = matchedPrev.nama;
    else if (matchedPref) el.value = matchedPref.nama;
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
        if (currentConfig.onJudulSelect) currentConfig.onJudulSelect(val);
        if (currentConfig.onGenerate) currentConfig.onGenerate();
      });
    }

    const previewEl = document.getElementById("medsosLivePreview");
    if (previewEl) {
      const cfg = getMedsosConfig();
      previewEl.innerHTML = "<strong>Akun Aktif:</strong> " + escapeHtml(cfg.promptList) + "<br><strong>Hashtag:</strong> " + escapeHtml(cfg.hashtags);
    }

    const assetEl = document.getElementById("assetLockPreview");
    if (assetEl) {
      const a = getFlowAssets();
      assetEl.innerHTML =
        '<div class="logo-pill">↖️ <strong>' + escapeHtml(a.sda) + '</strong></div>' +
        '<div class="logo-pill">↗️ <strong>' + escapeHtml(a.pu) + '</strong></div>' +
        '<div class="logo-pill">↙️ <strong>Box Medsos</strong></div>' +
        '<div class="logo-pill">↘️ <strong>' + escapeHtml(a.berakhlak) + '</strong></div>';
    }
  }

  function formatTanggalIndo(dateObj) {
    const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    return hari[dateObj.getDay()] + ", " + dateObj.getDate() + " " + bulan[dateObj.getMonth()] + " " + dateObj.getFullYear();
  }

  function parseDateIndoSmart(text) {
    const bulanMap = {
      januari: 0, jan: 0, februari: 1, feb: 1, peb: 1, maret: 2, mar: 2, april: 3, apr: 3,
      mei: 4, juni: 5, jun: 5, juli: 6, jul: 6, agustus: 7, ags: 7, agu: 7,
      september: 8, sep: 8, sept: 8, oktober: 9, okt: 9, november: 10, nov: 10, nop: 10,
      desember: 11, des: 11
    };
    const m = text.match(/(?:(Senin|Selasa|Rabu|Kamis|Jumat|Jum.?at|Sabtu|Minggu)\s*,?\s*)?(\d{1,2})\s+(Januari|Jan|Februari|Feb|Peb|Maret|Mar|April|Apr|Mei|Juni|Jun|Juli|Jul|Agustus|Ags|Agu|September|Sep|Sept|Oktober|Okt|November|Nov|Nop|Desember|Des)\.?\s+(\d{4})/i);
    if (m) {
      const dt = new Date(Number(m[4]), bulanMap[m[3].toLowerCase()], Number(m[2]));
      return { dateObj: dt, indoText: formatTanggalIndo(dt), isoDate: m[4] + "-" + String(bulanMap[m[3].toLowerCase()] + 1).padStart(2, "0") + "-" + String(m[2]).padStart(2, "0") };
    }
    return null;
  }

  function syncDateFromPicker() {
    const picker = document.getElementById("tanggalPicker");
    const txt = document.getElementById("tanggalText");
    if (!picker || !txt || !picker.value) return;
    const parts = picker.value.split("-").map(Number);
    txt.value = formatTanggalIndo(new Date(parts[0], parts[1] - 1, parts[2]));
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
    }
    baseDate.setDate(baseDate.getDate() + 1);
    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
    const dd = String(baseDate.getDate()).padStart(2, "0");
    if (picker) picker.value = yyyy + "-" + mm + "-" + dd;
    if (txt) txt.value = formatTanggalIndo(baseDate);
    clearEditMode();
    if (currentConfig && currentConfig.onGenerate) currentConfig.onGenerate();
    showToast("Tanggal dimajukan ke besok");
  }

  function parseLines(rawText) {
    return String(rawText || "").split(/\r?\n/).map(function(l) { return l.trim(); }).filter(Boolean)
      .map(function(l) { return l.replace(/^(\d+[\.\)\-:]\s*|[\-\•\*]\s*)/, "").trim(); });
  }

  function renderHolidayReminder() {
    const box = document.getElementById("holidayAlert");
    if (!box) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();
    const sourceList = (KALENDER_2027 && KALENDER_2027.length > 0)
      ? KALENDER_2027.map(function(k) {
          return { nama: k.nama, mmdd: k.tanggalMulai, preset: k.preset || "Hari Bakti PU", nuansa: k.nuansa || "", ideIlustrasi: k.ideIlustrasi || "", kutipan: k.kutipan || "", kadis: k.tampilkanKadis || "YA" };
        })
      : DEFAULT_HOLIDAYS;

    const upcoming = [];
    sourceList.forEach(function(h) {
      if (!h.mmdd) return;
      const parts = String(h.mmdd).trim().split("-");
      let target = null;
      if (parts.length === 3) target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      else if (parts.length === 2) {
        target = new Date(currentYear, Number(parts[0]) - 1, Number(parts[1]));
        if (target < today) target = new Date(currentYear + 1, Number(parts[0]) - 1, Number(parts[1]));
      }
      if (!target || isNaN(target.getTime())) return;
      const diffDays = Math.round((target - today) / 86400000);
      if (diffDays >= 0 && diffDays <= 5) {
        upcoming.push(Object.assign({}, h, { diffDays: diffDays, indoDate: formatTanggalIndo(target) }));
      }
    });

    if (!upcoming.length) { box.style.display = "none"; return; }
    upcoming.sort(function(a, b) { return a.diffDays - b.diffDays; });
    const nearest = upcoming[0];
    const hLabel = nearest.diffDays === 0 ? "HARI INI" : (nearest.diffDays === 1 ? "BESOK (H-1)" : ("H-" + nearest.diffDays));
    const params = new URLSearchParams({
      preset: nearest.preset, judul: nearest.nama, nuansa: nearest.nuansa || "",
      ilustrasi: nearest.ideIlustrasi || "", kutipan: nearest.kutipan || "", kadis: nearest.kadis || "YA"
    });
    box.style.display = "block";
    box.innerHTML =
      '<div>🗓️ <strong>Pengingat Hari Besar (' + hLabel + '):</strong> ' + escapeHtml(nearest.nama) + ' (' + escapeHtml(nearest.indoDate) + ')</div>' +
      '<div class="holiday-alert-row"><span>Siapkan poster ucapan resmi lebih awal.</span><a class="holiday-cta" href="ucapan.html?' + params.toString() + '">✨ Buat Ucapan</a></div>';
  }

  function setEditMode(item) {
    editingRecordId = item ? String(item.id) : null;
    const bar = document.getElementById("editModeBar");
    if (!bar) return;
    bar.style.display = editingRecordId ? "block" : "none";
    const infoEl = document.getElementById("editModeTitle");
    if (infoEl && item) infoEl.textContent = (item.judul || "Data Arsip") + " (" + (item.tanggal || "-") + ")";
  }

  function clearEditMode() { editingRecordId = null; const bar = document.getElementById("editModeBar"); if (bar) bar.style.display = "none"; }
  function saveDraft() { if (currentConfig && currentConfig.draftKey && currentConfig.getState) { try { localStorage.setItem(currentConfig.draftKey, JSON.stringify(currentConfig.getState())); } catch (e) {} } }
  function loadDraft() {
    if (!currentConfig || !currentConfig.draftKey || !currentConfig.applyState) return false;
    try { const raw = localStorage.getItem(currentConfig.draftKey); if (!raw) return false; currentConfig.applyState(JSON.parse(raw)); return true; } catch (e) { return false; }
  }

  function loadMasterCache() {
    try { const raw = localStorage.getItem(MASTER_CACHE_KEY); if (raw) { const p = JSON.parse(raw); if (p && p.UNIT_BIDANG) MASTER = p; } } catch (e) {}
    try { const rawKal = localStorage.getItem(KALENDER_CACHE_KEY); if (rawKal) { const p = JSON.parse(rawKal); if (Array.isArray(p)) KALENDER_2027 = p; } } catch (e) {}
  }

  function getRecordsCacheKey() { return RECORDS_CACHE_PREFIX + ((currentConfig && currentConfig.kategori) || "ALL"); }
  function loadRecordsCache() { try { const raw = localStorage.getItem(getRecordsCacheKey()); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function saveRecordsCache(list) { try { localStorage.setItem(getRecordsCacheKey(), JSON.stringify(list.slice(0, 60))); } catch (e) {} }

  function applyMasterRows(masterRows) {
    if (!Array.isArray(masterRows) || !masterRows.length) return;
    const grouped = {};
    masterRows.forEach(function(item) { if (!grouped[item.kategori]) grouped[item.kategori] = []; grouped[item.kategori].push(item); });
    Object.keys(grouped).forEach(function(kat) { if (grouped[kat].length) MASTER[kat] = grouped[kat]; });
    const snapshot = (currentConfig && currentConfig.getState) ? currentConfig.getState() : null;
    try { localStorage.setItem(MASTER_CACHE_KEY, JSON.stringify(MASTER)); } catch (e) {}
    rebuildSharedControls();
    if (snapshot && currentConfig && currentConfig.applyState) currentConfig.applyState(snapshot);
    renderHolidayReminder();
  }

  function getLocalHistory() { if (!currentConfig || !currentConfig.historyKey) return []; try { return JSON.parse(localStorage.getItem(currentConfig.historyKey)) || []; } catch (e) { return []; } }
  function saveLocalHistory(list) { if (!currentConfig || !currentConfig.historyKey) return; try { localStorage.setItem(currentConfig.historyKey, JSON.stringify(list)); } catch (e) {} }
  function computeSignature(rec) { return [rec.kategori, rec.tanggal, rec.unit, rec.judul, rec.isi, rec.prompt, rec.pic, rec.statusTayang].join("||"); }

  async function saveCustomRecordObject(record, notify) {
    const localList = getLocalHistory();
    localList.unshift(record);
    if (localList.length > 40) localList.pop();
    saveLocalHistory(localList);
    const apiUrl = getApiUrl();
    if (!apiUrl) { cachedRecords = localList; renderArchive(cachedRecords); if (notify) showToast("Tersimpan di memori HP"); return "local"; }
    try {
      const res = await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "save", pin: getTeamPin(), data: record }) });
      const json = await res.json();
      if (json.status === "error" && String(json.message).includes("PIN")) { ensurePinAccess(true); return "pin_error"; }
      if (notify) showToast("Tersimpan ke Google Sheets Tim!");
      return "cloud";
    } catch (e) { if (notify) showToast("Tersimpan lokal"); return "error"; }
  }

  async function saveRecord(notify) {
    if (!currentConfig || !currentConfig.buildRecord) return;
    const record = currentConfig.buildRecord();
    const sig = computeSignature(record);
    if (sig === lastSavedSignature) { if (notify) showToast("Sudah tersimpan!"); return "duplicate"; }
    const status = await saveCustomRecordObject(record, notify);
    if (status === "cloud" || status === "local") { lastSavedSignature = sig; if (status === "cloud") await fetchCloudData(); }
    return status;
  }

  async function updateExistingRecord() {
    if (!editingRecordId || !currentConfig || !currentConfig.buildRecord) return;
    const record = currentConfig.buildRecord();
    record.id = editingRecordId;
    const apiUrl = getApiUrl();
    if (!apiUrl) return;
    const res = await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "updateRecord", pin: getTeamPin(), data: record }) });
    const json = await res.json();
    if (json.status === "ok") { lastSavedSignature = computeSignature(record); clearEditMode(); showToast("Diperbarui!"); await fetchCloudData(); }
  }

  async function saveAndCopyPrompt() {
    const promptEl = document.getElementById("outputPrompt");
    if (!promptEl) return;
    copyRawString(promptEl.textContent, "Prompt disalin...");
    await saveRecord(false);
  }

  async function fetchCloudData() {
    if (!currentConfig) return;
    const apiUrl = getApiUrl();
    const statusEl = document.getElementById("syncStatusText");
    if (!apiUrl) { cachedRecords = getLocalHistory(); renderArchive(cachedRecords); return; }
    try {
      const res = await fetch(apiUrl + "?kategori=" + encodeURIComponent(currentConfig.kategori || "ALL"));
      const json = await res.json();
      if (json.status === "ok") {
        if (json.pinRequired) ensurePinAccess(true);
        if (Array.isArray(json.master) && json.master.length) { applyMasterRows(json.master); if (currentConfig.onGenerate) currentConfig.onGenerate(); }
        if (Array.isArray(json.kalender2027) && json.kalender2027.length) { KALENDER_2027 = json.kalender2027; try { localStorage.setItem(KALENDER_CACHE_KEY, JSON.stringify(KALENDER_2027)); } catch (e) {} renderHolidayReminder(); }
        cachedRecords = Array.isArray(json.data) ? json.data : [];
        saveRecordsCache(cachedRecords);
        if (statusEl) statusEl.textContent = "🟢 Terhubung (Master Data, Kalender 2027 & Arsip Aktif)";
        if (currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords);
      }
    } catch (e) {
      if (statusEl) statusEl.textContent = "⚠️ Offline (cache HP)";
      if (!cachedRecords.length) cachedRecords = getLocalHistory();
      renderArchive(cachedRecords);
    }
  }

  async function cycleRecordStatus(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;
    const statuses = getMasterList("STATUS_TAYANG").map(function(s) { return s.nama; });
    item.statusTayang = statuses[(statuses.indexOf(item.statusTayang) + 1) % statuses.length];
    saveRecordsCache(cachedRecords);
    if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords);
    const apiUrl = getApiUrl();
    if (apiUrl) await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "updateStatus", pin: getTeamPin(), id: String(id), statusTayang: item.statusTayang }) });
  }

  async function editRecordLinks(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;
    const d = window.prompt("Link Hasil Gambar / Drive:", item.linkDesain || "");
    if (d === null) return;
    const p = window.prompt("Link Postingan IG / TikTok:", item.linkTayang || "");
    if (p === null) return;
    item.linkDesain = d.trim();
    item.linkTayang = p.trim();
    saveRecordsCache(cachedRecords);
    if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords);
    const apiUrl = getApiUrl();
    if (apiUrl) await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "updateLinks", pin: getTeamPin(), id: String(id), linkDesain: item.linkDesain, linkTayang: item.linkTayang }) });
  }

  function loadHistoryItem(id) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (!item || !currentConfig) return;
    const parsedState = parseRecordState(item);
    if (parsedState && currentConfig.applyState) currentConfig.applyState(parsedState);
    else if (currentConfig.applyFallbackRecord) currentConfig.applyFallbackRecord(item);
    setEditMode(item);
    if (currentConfig.onGenerate) currentConfig.onGenerate();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function copyHistoryField(id, field) {
    const item = cachedRecords.find(function(x) { return String(x.id) === String(id); });
    if (item) copyRawString(field === "prompt" ? item.prompt : item.caption, "Disalin!");
  }

  async function deleteHistoryItem(id) {
    if (!window.confirm("Yakin ingin menghapus data arsip ini?")) return;
    cachedRecords = cachedRecords.filter(function(x) { return String(x.id) !== String(id); });
    saveRecordsCache(cachedRecords);
    if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords);
    const apiUrl = getApiUrl();
    if (apiUrl) await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "delete", pin: getTeamPin(), id: String(id) }) });
  }

  function loadMoreArchive() { visibleArchiveLimit += ARCHIVE_STEP; if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords); }
  function showAllArchive() { visibleArchiveLimit = cachedRecords.length || ARCHIVE_STEP; if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords); }
  function collapseArchive() { visibleArchiveLimit = ARCHIVE_STEP; if (currentConfig && currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords); }
  function escapeHtml(str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function renderArchive(list, opts) {
    const options = opts || {};
    const totalCount = Array.isArray(list) ? list.length : 0;
    const visibleList = totalCount > 0 ? list.slice(0, visibleArchiveLimit) : [];
    const countEl = document.getElementById("historyCount");
    const container = document.getElementById("historyContainer");
    if (!container) return;
    if (countEl) countEl.textContent = totalCount + " Data";
    if (!visibleList.length) { container.innerHTML = '<div class="history-empty">Belum ada data.</div>'; return; }

    const unitNoun = (currentConfig && currentConfig.itemNoun) ? currentConfig.itemNoun : "poin";
    const isDashboard = Boolean(options.isDashboard);

    container.innerHTML = '<div class="history-list">' + visibleList.map(function(item) {
      const lineCount = item.locCount || (item.isi ? item.isi.split(/\r?\n/).filter(Boolean).length : 0);
      const statusText = extractCleanStatus(item);
      const picText = extractCleanPic(item);
      const isDone = statusText.toLowerCase().includes("publikasi") || statusText.toLowerCase().includes("tayang");
      const safeId = escapeHtml(item.id);
      const validDesain = /^https?:\/\//i.test(String(item.linkDesain || "").trim()) ? String(item.linkDesain).trim() : "";
      const validTayang = /^https?:\/\//i.test(String(item.linkTayang || "").trim()) ? String(item.linkTayang).trim() : "";
      const catTag = (isDashboard && item.kategori)
        ? '<span class="cat-badge ' + (item.kategori === "Ucapan" ? "cat-ucapan" : (item.kategori === "Informatif" ? "cat-info" : "")) + '">' + escapeHtml(item.kategori) + '</span>'
        : "";
      const linksHtml = (validDesain || validTayang)
        ? '<div class="link-badges">' +
            (validDesain ? '<a class="link-tag" href="' + escapeHtml(validDesain) + '" target="_blank" rel="noopener">🎨 File Desain</a>' : '') +
            (validTayang ? '<a class="link-tag ig" href="' + escapeHtml(validTayang) + '" target="_blank" rel="noopener">📱 Postingan Tayang</a>' : '') +
          '</div>'
        : "";
      const firstBtn = isDashboard
        ? '<button type="button" class="h-btn h-btn-link" onclick="DPUB_APP.editRecordLinks(\'' + safeId + '\')">🔗 Link</button>'
        : '<button type="button" class="h-btn h-btn-load" onclick="DPUB_APP.loadHistoryItem(\'' + safeId + '\')">✏️ Muat</button>';

      return (
        '<div class="history-item" style="min-width:0;overflow:hidden;">' +
          '<div class="history-top-row">' +
            '<div class="history-meta">' + catTag + escapeHtml(item.tanggal) + ' • ' + escapeHtml(item.unit) + '</div>' +
            '<button type="button" class="status-pill ' + (isDone ? 'done' : '') + '" style="border:none;cursor:pointer;" onclick="DPUB_APP.cycleRecordStatus(\'' + safeId + '\')">' + escapeHtml(statusText) + '</button>' +
          '</div>' +
          '<div class="history-title">' + escapeHtml(item.judul) + '</div>' +
          '<div class="history-sub" style="overflow-wrap:anywhere;word-break:break-word;">' + lineCount + ' ' + unitNoun + ' • PIC: <strong>' + escapeHtml(picText) + '</strong> • ' + escapeHtml(item.savedAt) + '</div>' +
          linksHtml +
          '<div class="history-actions">' +
            firstBtn +
            '<button type="button" class="h-btn" onclick="DPUB_APP.copyHistoryField(\'' + safeId + '\', \'prompt\')">📋 Prompt</button>' +
            '<button type="button" class="h-btn" onclick="DPUB_APP.copyHistoryField(\'' + safeId + '\', \'caption\')">💬 Caption</button>' +
            '<button type="button" class="h-btn h-btn-del" style="margin-left:4px;" onclick="DPUB_APP.deleteHistoryItem(\'' + safeId + '\')">🗑️</button>' +
          '</div>' +
        '</div>'
      );
    }).join("") + '</div>' + (function() {
      const ctrls = [];
      if (totalCount > visibleList.length) {
        const nextBatch = Math.min(ARCHIVE_STEP, totalCount - visibleList.length);
        ctrls.push(
          '<div class="btn-row-2" style="margin-top:0;">' +
            '<button type="button" class="btn btn-more" onclick="DPUB_APP.loadMoreArchive()">📂 Muat +' + nextBatch + ' Lagi</button>' +
            '<button type="button" class="btn btn-more-all" onclick="DPUB_APP.showAllArchive()">📋 Semua (' + totalCount + ')</button>' +
          '</div>'
        );
      }
      if (visibleList.length > ARCHIVE_STEP) {
        ctrls.push('<button type="button" class="btn btn-more-all" onclick="DPUB_APP.collapseArchive()">⬆️ Ringkas ke 10 Terbaru</button>');
      }
      return ctrls.length ? '<div class="archive-controls">' + ctrls.join("") + '</div>' : '';
    })();
  }

  function copyText(elementId, successMsg) { const el = document.getElementById(elementId); if (el) copyRawString(el.textContent, successMsg); }
  function copyRawString(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function() { showToast(successMsg); });
  }
  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = "✅ " + msg;
    toast.classList.add("show");
    setTimeout(function() { toast.classList.remove("show"); }, 2400);
  }
  function setupPwa() {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(function() {});
    window.addEventListener("beforeinstallprompt", function(e) { e.preventDefault(); deferredInstallPrompt = e; });
  }
  async function installPwaApp() { if (!deferredInstallPrompt) return; deferredInstallPrompt.prompt(); }

  function initPage(config) {
    currentConfig = config;
    setupPwa();
    loadMasterCache();
    rebuildSharedControls();
    renderHolidayReminder();
    if (!loadDraft()) { setTodayDate(); if (config.onInitDefault) config.onInitDefault(); }
    if (config.onGenerate) config.onGenerate();
    const cachedList = loadRecordsCache();
    if (cachedList && cachedList.length) { cachedRecords = cachedList; if (currentConfig.onRecordsLoaded) currentConfig.onRecordsLoaded(cachedRecords); else renderArchive(cachedRecords); }
    fetchCloudData();
  }

  return {
    initPage: initPage, normalizeSidoarjoText: normalizeSidoarjoText, getMasterList: getMasterList,
    findMasterItem: findMasterItem, resolveSelectName: resolveSelectName, getGlobalDefault: getGlobalDefault,
    getFlowAssets: getFlowAssets, getThreeLogosRuleEN: getThreeLogosRuleEN,
    getCharacterIdentityLockEN: getCharacterIdentityLockEN, getCameraVariationEN: getCameraVariationEN,
    analyzeScheduleDensity: analyzeScheduleDensity, getMedsosConfig: getMedsosConfig,
    getMedsosInstructionEN: getMedsosInstructionEN, getNegativePromptEN: getNegativePromptEN,
    getExtraHashtags: getExtraHashtags, buildVideoPromptEN: buildVideoPromptEN,
    updateAllOutputs: updateAllOutputs, formatTanggalIndo: formatTanggalIndo,
    parseDateIndoSmart: parseDateIndoSmart, syncDateFromPicker: syncDateFromPicker,
    setTodayDate: setTodayDate, advanceDateOneDay: advanceDateOneDay, parseLines: parseLines,
    saveDraft: saveDraft, saveCustomRecordObject: saveCustomRecordObject, saveRecord: saveRecord,
    updateExistingRecord: updateExistingRecord, clearEditMode: clearEditMode,
    saveAndCopyPrompt: saveAndCopyPrompt, fetchCloudData: fetchCloudData,
    cycleRecordStatus: cycleRecordStatus, editRecordLinks: editRecordLinks,
    loadHistoryItem: loadHistoryItem, copyHistoryField: copyHistoryField,
    deleteHistoryItem: deleteHistoryItem, renderArchive: renderArchive,
    loadMoreArchive: loadMoreArchive, showAllArchive: showAllArchive, collapseArchive: collapseArchive,
    copyText: copyText, copyRawString: copyRawString, installPwaApp: installPwaApp, showToast: showToast
  };
})();
