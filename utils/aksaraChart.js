// The /aksara reference chart, also served in llms-full.txt.
// Condensed from Wikipedia bahasa Indonesia, "Aksara Bali" (CC BY-SA 4.0).
export const WIKI = 'https://id.wikipedia.org/w/index.php?title=Aksara_Bali&oldid=30123959'

// [glyph, reading, traditional name]
export const WRESASTRA = [
  ['ᬳ', 'ha / a'], ['ᬦ', 'na', 'na kojong'], ['ᬘ', 'ca', 'ca murca'], ['ᬭ', 'ra'], ['ᬓ', 'ka'], ['ᬤ', 'da'],
  ['ᬢ', 'ta'], ['ᬲ', 'sa', 'sa danti'], ['ᬯ', 'wa'], ['ᬮ', 'la'], ['ᬫ', 'ma'], ['ᬕ', 'ga'],
  ['ᬩ', 'ba'], ['ᬗ', 'nga'], ['ᬧ', 'pa'], ['ᬚ', 'ja'], ['ᬬ', 'ya'], ['ᬜ', 'nya'],
]
export const SWALALITA = [
  ['ᬡ', 'ṇa', 'na rambat'], ['ᬙ', 'cha', 'ca laca'], ['ᬔ', 'kha', 'ka mahaprana'], ['ᬥ', 'dha', 'da madu'], ['ᬟ', 'ḍa', 'da murda'],
  ['ᬠ', 'ḍha', 'da murda mahaprana'], ['ᬣ', 'tha', 'ta tawa'], ['ᬝ', 'ṭa', 'ta latik'], ['ᬞ', 'ṭha', 'ta latik mahaprana'], ['ᬰ', 'śa', 'sa saga'],
  ['ᬱ', 'ṣa', 'sa sapa'], ['ᬖ', 'gha', 'ga gora'], ['ᬪ', 'bha', 'ba kembang'], ['ᬨ', 'pha', 'pa kapal'], ['ᬛ', 'jha', 'ja jera'],
]
export const SWARA = [
  ['ᬅ', 'a'], ['ᬇ', 'i'], ['ᬉ', 'u'], ['ᬋ', 'rĕ', 'ra repa'], ['ᬍ', 'lĕ', 'la lenga'], ['ᬏ', 'e'], ['ᬑ', 'o'],
  ['ᬆ', 'ā'], ['ᬈ', 'ī'], ['ᬊ', 'ū'], ['ᬌ', 'rö', 'ra repa tedung'], ['ᬎ', 'lö', 'la lenga tedung'], ['ᬐ', 'ai'], ['ᬒ', 'au'],
]
export const PANGANGGE = [
  ['ᬓᬶ', 'ki', 'ulu'], ['ᬓᬸ', 'ku', 'suku'], ['ᬓᬾ', 'ke', 'taling'], ['ᬓᭀ', 'ko', 'taling tedung'], ['ᬓᭂ', 'kĕ', 'pepet'],
  ['ᬓᬺ', 'krĕ', 'guwung macelek'], ['ᬓᬼ', 'klĕ', 'gantungan la pepet'],
  ['ᬓᬵ', 'kā', 'tedung'], ['ᬓᬷ', 'kī', 'ulu sari'], ['ᬓᬹ', 'kū', 'suku ilut'], ['ᬓᬿ', 'kai', 'taling repa'], ['ᬓᭁ', 'kau', 'taling repa tedung'],
]
export const TENGENAN = [
  ['ᬓᬂ', 'kang', 'cecek'], ['ᬓᬃ', 'kar', 'surang'], ['ᬓᬄ', 'kah', 'bisah'], ['ᬓ᭄', 'k', 'adeg-adeg'], ['ᬓᬁ', 'kang', 'ulu candra'], ['ᬓᬀ', 'kam', 'ulu ricem'],
]
export const ARDHASWARA = [['ᬓ᭄ᬬ', 'kya', 'nania'], ['ᬓ᭄ᬭ', 'kra', 'guwung'], ['ᬓ᭄ᬮ', 'kla', 'gantungan la'], ['ᬓ᭄ᬯ', 'kwa', 'suku kembung']]
export const GANTUNGAN = [...WRESASTRA, ...SWALALITA].map(([g, r]) => [`ᬓ᭄${g}`, `k${r.split(' ')[0]}`])
export const ANGKA = [...'᭐᭑᭒᭓᭔᭕᭖᭗᭘᭙'].map((g, i) => [g, String(i)])
export const SASAK = [['ᭅ', 'qa', 'ق'], ['ᭆ', 'kha', 'خ'], ['ᭇ', 'tsa', 'ث'], ['ᭈ', 'fa', 'ف'], ['ᭊ', 'za', 'ز'], ['ᭋ', 'sya', 'ش']]
export const DINGDONG = [['᭦', 'ding'], ['᭡', 'dong'], ['᭢', 'deng'], ['᭨', 'deung'], ['᭣', 'dung'], ['᭤', 'dang'], ['᭧', 'daing']]

export const CHART_TEXT = {
  id: {
    metaTitle: 'Daftar Aksara Bali Lengkap: Hanacaraka, Pangangge, Gantungan, Angka',
    metaDesc: 'Tabel lengkap aksara Bali: 18 aksara wresastra, swalalita, aksara suara, pangangge, gantungan, angka, tanda baca, singkatan lontar, dan aturan ejaan.',
    title: 'Daftar aksara Bali',
    lede: 'Semua huruf dan tanda dalam satu halaman, dengan nama tradisionalnya. Klik satu aksara untuk menyalinnya.',
    copied: (g) => `${g} tersalin`,
    contents: 'Isi halaman',
    sections: {
      wresastra: ['Wresastra: 18 aksara dasar', 'Dipakai untuk bahasa Bali sehari-hari. Setiap huruf dibaca dengan bunyi /a/ sampai ada tanda yang mengubahnya. Ha merangkap sebagai a.'],
      swalalita: ['Swalalita: aksara kata serapan', 'Untuk kata serapan Sanskerta dan Kawi. Bunyinya kini sama dengan padanan wresastranya, tetapi ejaannya dipertahankan.'],
      swara: ['Aksara suara', 'Vokal yang berdiri sendiri, tanpa konsonan di depannya. Vokal panjang hanya muncul dalam kata serapan.'],
      pangangge: ['Pangangge suara: tanda vokal', 'Tanda yang mengganti bunyi /a/, dicontohkan pada huruf ka.'],
      tengenan: ['Pangangge tengenan: penutup suku kata', 'Ulu candra dan ulu ricem hanya dipakai untuk aksara suci (modre) dan kata keramat.'],
      ardhaswara: ['Pangangge ardhaswara: semivokal', 'Bunyi y, r, l, dan w yang menyelip di antara konsonan dan vokal.'],
      gantungan: ['Gantungan dan gempelan', 'Bentuk yang menempel di bawah atau di samping huruf lain untuk mematikan vokalnya. Adeg-adeg biasanya tidak dipakai di tengah kata; gantunganlah gantinya. Contoh: pada huruf ka.'],
      angka: ['Angka', 'Beberapa angka serupa dengan huruf, misalnya 2 (᭒) dengan la lenga (ᬍ). Karena itu angka di tengah kalimat diapit carik: ᬢᬗ᭄ᬕᬮ᭄᭞᭒᭓᭞ berarti "tanggal 23".'],
      tanda: ['Tanda baca', 'Teks tradisional ditulis tanpa spasi. Jeda ditunjukkan oleh tanda berikut.'],
      ejaan: ['Aturan ejaan', null],
      singkatan: ['Singkatan dalam lontar', 'Disebut aksara anceng, selalu diapit carik.'],
      modre: ['Modre: aksara suci', 'Dipakai dalam upacara, mantra, dan rajah.'],
      asing: ['Bunyi asing', 'Huruf Latin tanpa padanan ditulis menurut pelafalan setempat.'],
      sasak: ['Aksara Sasak', 'Huruf tambahan untuk bunyi serapan Arab, terutama dalam naskah Sasak dan Jawa di Lombok.'],
      dingdong: ['Notasi ding-dong', 'Notasi gamelan dan tembang yang dibuat I Wayan Djirna dan I Wayan Ruma pada 1939. Deung dan daing tidak dipakai dalam tangga nada lima nada.'],
      sejarah: ['Asal-usul singkat', null],
    },
    marks: [['᭞', 'carik siki', 'seperti koma'], ['᭟', 'carik kalih (pareren)', 'seperti titik'], ['᭝', 'carik pamungkah', 'seperti titik dua'], ['᭠', 'pameneng', 'kata terpotong di akhir baris'], ['᭚', 'panti', 'pembuka teks atau bait'], ['᭛', 'pamada', 'pembuka teks atau bait'], ['᭟᭜᭟', 'pasalinan', 'penutup teks'], ['᭛᭜᭛', 'carik agung', 'pembuka teks atau pergantian tembang']],
    rules: [
      ['Ra repa dan la lenga wajib', 'Ra + pepet selalu ditulis ᬋ, bukan ᬭᭂ. La + pepet selalu ditulis ᬍ, bukan ᬮᭂ.'],
      ['Pasang pageh', 'Kata serapan dieja menurut asalnya, bukan menurut bunyinya. Desa ditulis ᬤᬾᬰ (deśa). Ejaan juga membedakan kata yang bunyinya sama: ᬧᬤ (pada, bumi), ᬧᬵᬤ (pāda, kaki), ᬧᬥ (padha, sama).'],
      ['Penyesuaian konsonan', 'Huruf mati menyesuaikan diri dengan gantungannya: n + ca menjadi ᬜ᭄ᬘ, n + ja menjadi ᬜ᭄ᬚ, n + ḍa menjadi ᬡ᭄ᬟ, n + ba menjadi ᬫ᭄ᬩ, s + ca menjadi ᬰ᭄ᬘ.'],
      ['Maduita', 'Dahulu konsonan setelah surang digandakan: karma ditulis ᬓᬃᬫ᭄ᬫ. Sejak Pasamuhan Agung Kecil 1963 cukup ᬓᬃᬫ.'],
      ['Singkatan modern', 'Dieja menurut nama hurufnya: SMA menjadi ᬏᬲ᭄ᬏᬫ᭄ᬅ (es-em-a).'],
    ],
    abbr: [['᭞ᬗ᭞', 'nga', 'ngaran, namanya'], ['᭞ᬫ᭞', 'ma', 'mantra'], ['᭞ᬩᬸ᭞', 'bu', 'Buddha'], ['᭞ᬭᬸ᭞', 'ru', 'rupiah'], ['᭞ᬉ᭞', 'u', 'Umanis'], ['᭞ᬧ᭄ᬯ᭞', 'pwa', 'Pon']],
    modre: [['ᬒᬁ', 'ong', 'eka aksara, suku kata suci'], ['ᬅᬁ᭞ᬅᬄ', 'ang-ah', 'dwi aksara, lambang rwa bhinneda'], ['ᬅᬁ᭞ᬉᬁ᭞ᬫᬁ', 'ang-ung-mang', 'tri aksara, lambang Brahma, Wisnu, dan Siwa']],
    foreign: [['ᬓᬧᬾ', 'kafe', 'f menjadi p'], ['ᬧᬶᬢᬫᬶᬦ᭄', 'vitamin', 'v menjadi p'], ['ᬓ᭄ᬯᬦ᭄ᬢᬸᬫ᭄', 'quantum', 'q menjadi k'], ['ᬢᬓ᭄ᬱᬶ', 'taxi', 'x menjadi ks'], ['ᬳᬶᬚᬲᬄ', 'ijazah', 'z menjadi s'], ['ᬚᬫᬦ᭄', 'zaman', 'z menjadi j']],
    history: 'Aksara Bali berasal dari aksara Brahmi di India, lewat aksara Pallawa lalu aksara Kawi, dan dipakai di Bali sejak sekitar pertengahan abad ke-15. Kerabat terdekatnya adalah aksara Jawa. Bentuknya yang membulat berasal dari kebiasaan menggurat daun lontar dengan pisau kecil. Huruf cetak pertamanya dibuat untuk kamus Van der Tuuk (1897), dan aksara ini masuk Unicode 5.0 pada 2006. Sejak Peraturan Gubernur No. 80 Tahun 2018, papan nama sekolah, pura, kantor pemerintah, dan fasilitas umum di Bali wajib memuat aksara Bali.',
    sourceTitle: 'Sumber dan lisensi',
    source: ['Disusun ulang dan diringkas dari ', 'artikel "Aksara Bali" di Wikipedia bahasa Indonesia', ' karya para kontributor Wikipedia. Isi halaman ini tersedia dengan lisensi ', '. Untuk keperluan resmi atau upacara, mintalah pemeriksaan ahli aksara Bali.'],
    tools: ['Ubah tulisan Latin ke aksara Bali', 'Latihan menulis dan kuis'],
  },
  en: {
    metaTitle: 'Balinese Script Chart: All Letters, Vowel Signs, Conjuncts and Numbers',
    metaDesc: 'A complete Balinese script chart: the 18 basic letters, loanword letters, vowels, vowel signs, conjuncts, numbers, punctuation, manuscript abbreviations and spelling rules.',
    title: 'Balinese script chart',
    lede: 'Every letter and sign on one page, with its traditional name. Click a character to copy it.',
    copied: (g) => `${g} copied`,
    contents: 'On this page',
    sections: {
      wresastra: ['Wresastra: the 18 basic letters', 'Used for everyday Balinese. Each letter carries the vowel /a/ until a sign changes it. Ha doubles as a.'],
      swalalita: ['Swalalita: loanword letters', 'For Sanskrit and Kawi loanwords. They now sound like their basic counterparts, but the spelling is kept.'],
      swara: ['Independent vowels', 'Vowels that stand alone, with no consonant before them. Long vowels appear only in loanwords.'],
      pangangge: ['Vowel signs (pangangge suara)', 'Signs that replace the /a/, shown on the letter ka.'],
      tengenan: ['Syllable endings (pangangge tengenan)', 'Ulu candra and ulu ricem are kept for sacred letters (modre) and holy words.'],
      ardhaswara: ['Semivowels (pangangge ardhaswara)', 'The sounds y, r, l and w between a consonant and its vowel.'],
      gantungan: ['Conjuncts (gantungan and gempelan)', 'Forms attached below or beside another letter to silence its vowel. Adeg-adeg is not normally used inside a word; a conjunct takes its place. Shown on the letter ka.'],
      angka: ['Numbers', 'Some digits look like letters, such as 2 (᭒) and la lenga (ᬍ). Digits inside a sentence are therefore set between carik marks: ᬢᬗ᭄ᬕᬮ᭄᭞᭒᭓᭞ means "the 23rd".'],
      tanda: ['Punctuation', 'Traditional text has no spaces. These marks show the pauses.'],
      ejaan: ['Spelling rules', null],
      singkatan: ['Manuscript abbreviations', 'Called aksara anceng, always set between carik marks.'],
      modre: ['Modre: sacred letters', 'Used in ceremonies, mantras and ritual drawings.'],
      asing: ['Foreign sounds', 'Latin letters with no counterpart follow the local pronunciation.'],
      sasak: ['Sasak letters', 'Extra letters for Arabic loan sounds, mostly in Sasak and Javanese manuscripts from Lombok.'],
      dingdong: ['Ding-dong notation', 'Notation for gamelan and song, created by I Wayan Djirna and I Wayan Ruma in 1939. Deung and daing are not used in five-note scales.'],
      sejarah: ['A short history', null],
    },
    marks: [['᭞', 'carik siki', 'like a comma'], ['᭟', 'carik kalih (pareren)', 'like a full stop'], ['᭝', 'carik pamungkah', 'like a colon'], ['᭠', 'pameneng', 'word split at a line end'], ['᭚', 'panti', 'opens a text or stanza'], ['᭛', 'pamada', 'opens a text or stanza'], ['᭟᭜᭟', 'pasalinan', 'closes a text'], ['᭛᭜᭛', 'carik agung', 'opens a text or marks a change of metre']],
    rules: [
      ['Ra repa and la lenga are required', 'Ra + pepet is always written ᬋ, never ᬭᭂ. La + pepet is always ᬍ, never ᬮᭂ.'],
      ['Pasang pageh', 'Loanwords are spelled by origin, not by sound. Desa (village) is written ᬤᬾᬰ (deśa). Spelling also separates words that sound alike: ᬧᬤ (pada, earth), ᬧᬵᬤ (pāda, foot), ᬧᬥ (padha, same).'],
      ['Consonant assimilation', 'A silent consonant adapts to the letter below it: n + ca becomes ᬜ᭄ᬘ, n + ja becomes ᬜ᭄ᬚ, n + ḍa becomes ᬡ᭄ᬟ, n + ba becomes ᬫ᭄ᬩ, s + ca becomes ᬰ᭄ᬘ.'],
      ['Maduita', 'A consonant after surang used to be doubled: karma was written ᬓᬃᬫ᭄ᬫ. Since the Pasamuhan Agung Kecil of 1963, ᬓᬃᬫ is enough.'],
      ['Modern abbreviations', 'Spelled by letter name: SMA becomes ᬏᬲ᭄ᬏᬫ᭄ᬅ (es-em-a).'],
    ],
    abbr: [['᭞ᬗ᭞', 'nga', 'ngaran, its name'], ['᭞ᬫ᭞', 'ma', 'mantra'], ['᭞ᬩᬸ᭞', 'bu', 'Buddha'], ['᭞ᬭᬸ᭞', 'ru', 'rupiah'], ['᭞ᬉ᭞', 'u', 'Umanis'], ['᭞ᬧ᭄ᬯ᭞', 'pwa', 'Pon']],
    modre: [['ᬒᬁ', 'ong', 'eka aksara, the sacred syllable'], ['ᬅᬁ᭞ᬅᬄ', 'ang-ah', 'dwi aksara, the duality rwa bhinneda'], ['ᬅᬁ᭞ᬉᬁ᭞ᬫᬁ', 'ang-ung-mang', 'tri aksara, for Brahma, Wisnu and Siwa']],
    foreign: [['ᬓᬧᬾ', 'café', 'f becomes p'], ['ᬧᬶᬢᬫᬶᬦ᭄', 'vitamin', 'v becomes p'], ['ᬓ᭄ᬯᬦ᭄ᬢᬸᬫ᭄', 'quantum', 'q becomes k'], ['ᬢᬓ᭄ᬱᬶ', 'taxi', 'x becomes ks'], ['ᬳᬶᬚᬲᬄ', 'ijazah', 'z becomes s'], ['ᬚᬫᬦ᭄', 'zaman', 'z becomes j']],
    history: 'Balinese script descends from the Brahmi script of India, through Pallava and then Kawi, and has been used in Bali since about the middle of the 15th century. Its closest relative is Javanese script. Its rounded shapes come from incising palm leaves with a small knife. The first printing type was made for Van der Tuuk’s dictionary (1897), and the script joined Unicode 5.0 in 2006. Since Governor’s Regulation No. 80 of 2018, signs at schools, temples, government offices and public facilities in Bali must include Balinese script.',
    sourceTitle: 'Source and licence',
    source: ['Rewritten and condensed from ', 'the "Aksara Bali" article on Indonesian Wikipedia', ' by Wikipedia contributors. The content of this page is available under ', '. For official or ceremonial use, have an expert in Balinese script check your text.'],
    tools: ['Convert Latin text to Balinese script', 'Writing practice and quizzes'],
  },
}
