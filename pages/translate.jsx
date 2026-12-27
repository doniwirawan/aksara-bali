import Head from 'next/head'
import { useState, useEffect, useMemo, useCallback } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { Search, Copy, Check, BookOpen, ExternalLink, Info, Plus, Flag } from 'lucide-react'
import { convertLatinToBalinese } from '../utils/balineseConverter'
import { createKamus } from '@aksara-bali/kamus'
import { applyChanges, entryKey } from '../utils/kamusChanges'
import { useAuth } from '../context/AuthContext'
import { errorText, responseError } from '../utils/errors'

const BASE = 'https://aksarabali.org'

// Speech-level columns as they appear in the source dictionary.
const LEVELS = [
  { key: 'a', id: 'Andap', en: 'Andap (everyday)', hint: { id: 'ragam biasa', en: 'ordinary register' } },
  { key: 's', id: 'Alus singgih', en: 'Alus singgih', hint: { id: 'menghormati lawan bicara', en: 'honouring the person addressed' } },
  { key: 'o', id: 'Alus sor', en: 'Alus sor', hint: { id: 'merendahkan diri sendiri', en: 'humbling oneself' } },
  { key: 'm', id: 'Mider', en: 'Mider', hint: { id: 'dipakai di semua ragam', en: 'used across registers' } },
]

const T = {
  id: {
    title: 'Kamus Bahasa Bali',
    subtitle: 'Cari kata bahasa Indonesia atau bahasa Bali, lihat padanannya menurut tingkatan bahasa, lengkap dengan aksara Bali.',
    placeholder: 'Ketik kata, misalnya "rumah" atau "umah"...',
    resultsFor: (n, q) => `${n} hasil untuk "${q}"`,
    empty: 'Kata itu belum ada di kamus ini. Coba kata dasarnya, atau cari di BASAbali Wiki.',
    start: 'Mulai mengetik untuk mencari kata.',
    loading: 'Memuat kamus...',
    stats: (entries, forms) => `${entries.toLocaleString('id-ID')} entri · ${forms.toLocaleString('id-ID')} bentuk kata bahasa Bali`,
    indonesian: 'Indonesia',
    copy: 'Salin aksara',
    copied: 'Tersalin',
    levelsTitle: 'Tentang tingkatan bahasa',
    levelsBody: 'Bahasa Bali mengenal anggah-ungguh basa: pilihan kata berubah menurut siapa yang diajak bicara. Kamus ini menampilkan bentuk andap (biasa), alus singgih, alus sor, dan mider bila tersedia. Pilih yang sesuai konteks — bukan sekadar yang pertama muncul.',
    sourceTitle: 'Sumber dan rujukan lain',
    sourceBody: 'Data kamus diambil dari Kamus Anggah-Ungguh Kruna Bali–Indonesia, Kamus Indonesia–Bali (Singaraja, 1975), dan Kamus Bali–Indonesia edisi ke-3 (Badan Pengembangan dan Pembinaan Bahasa, 2016; lisensi CC BY-NC 4.0). Untuk pencarian yang lebih luas, kamus komunitas, dan contoh kalimat, gunakan rujukan berikut:',
    convNote: 'Ingin mengubah tulisan Latin menjadi aksara Bali? Gunakan',
    convLink: 'konverter aksara Bali',
    tabWord: 'Cari kata',
    tabSentence: 'Bantu kalimat',
    tabKuno: 'Bali Kuno',
    kunoPlaceholder: 'Cari kata Bali Kuno atau artinya, misalnya "wuri" atau "ayam"...',
    kunoNote: 'Bahasa Bali Kuno dari prasasti abad ke-9 sampai ke-14, bukan bahasa Bali sehari-hari. Entri dari Kamus Bahasa Bali Kuno–Indonesia (Pusat Pembinaan dan Pengembangan Bahasa, 1985; CC BY-NC 4.0), dibaca otomatis dari pindaian; hanya entri yang lolos pemeriksaan yang ditampilkan.',
    kunoStats: (n) => `${n.toLocaleString('id-ID')} entri Bali Kuno`,
    sentencePlaceholder: 'Tulis kalimat bahasa Indonesia, misalnya "saya belajar aksara bali di rumah"...',
    sentenceWarn: 'Ini penggantian kata per kata, bukan terjemahan. Urutan kata bahasa Bali bisa berbeda, dan pilihan kata bergantung pada lawan bicara. Pakai hasilnya sebagai titik awal, lalu periksa bersama penutur asli.',
    levelPick: 'Ragam bahasa',
    levelAndap: 'Andap (biasa)',
    levelAlus: 'Alus (hormat)',
    resultBali: 'Bahasa Bali (kata per kata)',
    resultScript: 'Aksara Bali',
    unmatched: 'Kata bergaris bawah belum ada di kamus dan dibiarkan apa adanya.',
    sentenceStart: 'Tulis kalimat untuk melihat padanan katanya.',
    contribTitle: 'Usulkan kata',
    contribBody: 'Kamus ini belum lengkap, dan Anda yang menuturkan bahasanya jauh lebih tahu. Kirimkan kata yang belum ada atau perbaikan untuk yang keliru — usulan akan ditinjau sebelum ditambahkan.',
    contribOpen: 'Kirim usulan kata',
    contribClose: 'Tutup formulir',
    fId: 'Kata bahasa Indonesia',
    fAndap: 'Andap (biasa)',
    fSinggih: 'Alus singgih',
    fSor: 'Alus sor',
    fMider: 'Mider',
    fNote: 'Catatan (contoh kalimat, sumber, atau konteks pemakaian)',
    fName: 'Nama Anda (opsional)',
    fSubmit: 'Kirim usulan',
    fSending: 'Mengirim...',
    fThanks: 'Terima kasih — usulan Anda sudah masuk dan akan ditinjau.',
    fNeedId: 'Isi dulu kata bahasa Indonesianya.',
    fNeedBali: 'Isi setidaknya satu bentuk bahasa Bali.',
    retry: 'Coba lagi',
    flag: 'Sunting / laporkan',
    community: { kontributor: 'Ditambahkan oleh', suntingan: 'Disunting oleh', guest: 'kontributor tanpa nama' },
    creditAs: 'Usulan ini dicatat atas nama',
    creditNone: 'akun Anda. Isi nama tampilan di dashboard agar nama Anda tercantum',
    contribMore: 'Riwayat perubahan dan para kontributor',
    flagTitle: 'Sunting entri ini',
    flagBody: 'Perbaiki langsung kolom yang keliru, lalu jelaskan alasannya. Kalau tidak yakin bentuk yang benar, cukup tulis apa yang salah. Pengelola akan meninjau sebelum perubahan tampil.',
    flagPlaceholder: 'Alasan atau sumber, contoh: salah baca, di kamus cetak tertulis ...',
    flagSubmit: 'Kirim suntingan',
    flagThanks: 'Terima kasih! Suntingan Anda menunggu ditinjau.',
    flagNeedNote: 'Tuliskan dulu alasannya.',
    flagCancel: 'Batal',
    disclaimer: 'Kamus ini disusun otomatis dari sumber cetak, jadi mungkin ada salah baca. Untuk keperluan resmi, cetak, atau upacara, mintalah pemeriksaan penutur asli.',
  },
  en: {
    title: 'Balinese Dictionary',
    subtitle: 'Search an Indonesian or Balinese word and see its equivalents by speech level, together with Balinese script.',
    placeholder: 'Type a word, e.g. "rumah" or "umah"...',
    resultsFor: (n, q) => `${n} results for "${q}"`,
    empty: 'That word is not in this dictionary yet. Try its root form, or search BASAbali Wiki.',
    start: 'Start typing to search.',
    loading: 'Loading dictionary...',
    stats: (entries, forms) => `${entries.toLocaleString('en-US')} entries · ${forms.toLocaleString('en-US')} Balinese word forms`,
    indonesian: 'Indonesian',
    copy: 'Copy script',
    copied: 'Copied',
    levelsTitle: 'About speech levels',
    levelsBody: 'Balinese has anggah-ungguh basa: word choice changes with who you are speaking to. This dictionary shows the andap (everyday), alus singgih, alus sor, and mider forms where they exist. Pick the one that fits the situation, not simply the first one listed.',
    sourceTitle: 'Sources and further reference',
    sourceBody: 'Entries come from the Kamus Anggah-Ungguh Kruna Bali–Indonesia, the Kamus Indonesia–Bali (Singaraja, 1975) and the Kamus Bali–Indonesia, 3rd edition (Badan Pengembangan dan Pembinaan Bahasa, 2016; licensed CC BY-NC 4.0). For broader search, community dictionaries, and example sentences, use these:',
    convNote: 'Want to turn Latin text into Balinese script? Use the',
    convLink: 'Balinese script converter',
    tabWord: 'Word search',
    tabSentence: 'Sentence helper',
    tabKuno: 'Old Balinese',
    kunoPlaceholder: 'Search an Old Balinese word or its meaning, e.g. "wuri" or "ayam"...',
    kunoNote: 'Old Balinese is the language of 9th–14th century inscriptions, not everyday Balinese. Entries come from the Kamus Bahasa Bali Kuno–Indonesia (Pusat Pembinaan dan Pengembangan Bahasa, 1985; CC BY-NC 4.0), read automatically from the scan; only entries that passed checking are shown.',
    kunoStats: (n) => `${n.toLocaleString('en-US')} Old Balinese entries`,
    sentencePlaceholder: 'Write an Indonesian sentence, e.g. "saya belajar aksara bali di rumah"...',
    sentenceWarn: 'This is word-by-word substitution, not translation. Balinese word order can differ, and word choice depends on who you are addressing. Treat the result as a starting point and check it with a native speaker.',
    levelPick: 'Register',
    levelAndap: 'Andap (everyday)',
    levelAlus: 'Alus (respectful)',
    resultBali: 'Balinese (word by word)',
    resultScript: 'Balinese script',
    unmatched: 'Underlined words are not in the dictionary and were left as they are.',
    sentenceStart: 'Write a sentence to see the word equivalents.',
    contribTitle: 'Suggest a word',
    contribBody: 'This dictionary is incomplete, and speakers of the language know it far better than a parser does. Send a missing word or a correction — suggestions are reviewed before they are added.',
    contribOpen: 'Submit a word',
    contribClose: 'Close the form',
    fId: 'Indonesian word',
    fAndap: 'Andap (everyday)',
    fSinggih: 'Alus singgih',
    fSor: 'Alus sor',
    fMider: 'Mider',
    fNote: 'Note (example sentence, source, or usage context)',
    fName: 'Your name (optional)',
    fSubmit: 'Send suggestion',
    fSending: 'Sending...',
    fThanks: 'Thank you — your suggestion has been received and will be reviewed.',
    fNeedId: 'Please fill in the Indonesian word first.',
    fNeedBali: 'Please provide at least one Balinese form.',
    retry: 'Try again',
    flag: 'Edit / report',
    community: { kontributor: 'Added by', suntingan: 'Edited by', guest: 'an unnamed contributor' },
    creditAs: 'This will be credited to',
    creditNone: 'your account. Set a public name on your dashboard to be listed',
    contribMore: 'Change history and contributors',
    flagTitle: 'Edit this entry',
    flagBody: 'Correct the wrong fields directly, then say why. If you are not sure of the right form, just describe what is wrong. A maintainer reviews every edit before it appears.',
    flagPlaceholder: 'Reason or source, for example: misread, the printed dictionary says ...',
    flagSubmit: 'Send edit',
    flagThanks: 'Thank you! Your edit is waiting for review.',
    flagNeedNote: 'Please give a reason first.',
    flagCancel: 'Cancel',
    disclaimer: 'This dictionary was parsed automatically from a printed source, so misreadings are possible. For official, printed, or ceremonial use, have a native speaker check it.',
  },
}

const LINKS = [
  { href: 'https://repositori.kemendikdasmen.go.id/2854/', label: 'Kamus Bahasa Bali Kuno–Indonesia (1985)', note: { id: 'Pusat Bahasa, CC BY-NC 4.0', en: 'Pusat Bahasa, CC BY-NC 4.0' } },
  { href: 'https://repositori.kemendikdasmen.go.id/16215/', label: 'Kamus Bali–Indonesia (2016)', note: { id: 'Badan Bahasa, edisi ke-3, CC BY-NC 4.0', en: 'Badan Bahasa, 3rd edition, CC BY-NC 4.0' } },
  { href: 'https://commons.wikimedia.org/wiki/File:Kamus_Indonesia-Bali.pdf', label: 'Kamus Indonesia–Bali (1975)', note: { id: 'pindaian di Wikimedia Commons', en: 'scan on Wikimedia Commons' } },
  { href: 'https://dictionary.basabali.org/', label: 'BASAbali Wiki', note: { id: 'kamus dan korpus bahasa Bali', en: 'Balinese dictionary and corpus' } },
  { href: 'https://ban.wikipedia.org/', label: 'Wikipedia Basa Bali', note: { id: 'ensiklopedia berbahasa Bali', en: 'Balinese-language encyclopedia' } },
  { href: 'https://ban.wikisource.org/', label: 'Wikisource Basa Bali', note: { id: 'naskah dan teks berbahasa Bali', en: 'Balinese texts and manuscripts' } },
  { href: 'https://www.instagram.com/banwikipedia/', label: '@banwikipedia', note: { id: 'komunitas Wikipedia Basa Bali di Instagram', en: 'the Balinese Wikipedia community on Instagram' } },
]

export default function TranslatePage({ locale, setLocale }) {
  const [darkMode, setDarkMode] = useState(false)
  const [entries, setEntries] = useState(null)
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState('')
  const [mode, setMode] = useState('word')
  const [sentence, setSentence] = useState('')
  const [kuno, setKuno] = useState(null)
  const [kunoQuery, setKunoQuery] = useState('')
  const [level, setLevel] = useState('andap')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState({ indonesian: '', andap: '', singgih: '', sor: '', mider: '', note: '', contributor: '', website: '' })
  const [formState, setFormState] = useState('idle')
  const [flagFor, setFlagFor] = useState(null)
  const [flagNote, setFlagNote] = useState('')
  const [flagWords, setFlagWords] = useState({})
  const { user } = useAuth()
  const [flagState, setFlagState] = useState('idle')
  const [formError, setFormError] = useState('')
  const [flagError, setFlagError] = useState('')
  // Which dictionary failed to load ('word' or 'kuno'), and a counter to load again.
  const [loadFailed, setLoadFailed] = useState('')
  const [attempt, setAttempt] = useState(0)
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]

  useEffect(() => {
    const saved = localStorage.getItem('aksara-dark-mode')
    if (saved !== null) setDarkMode(saved === 'true')
  }, [])

  useEffect(() => {
    // The printed dictionary still works when the community changes cannot load.
    const changes = fetch('/api/kamus-changes/').then(r => (r.ok ? r.json() : [])).catch(() => [])
    fetch('/data/kamus-bali.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`kamus ${r.status}`))))
      .then(async d => setEntries(applyChanges(d.entries || [], await changes)))
      .catch(() => setLoadFailed('word'))
  }, [attempt])

  // Old Balinese is a separate dictionary, loaded only when its tab opens.
  useEffect(() => {
    if (mode !== 'kuno' || kuno) return
    fetch('/data/kamus-bali-kuno.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`kamus kuno ${r.status}`))))
      .then(d => setKuno(d.entries || []))
      .catch(() => setLoadFailed('kuno'))
  }, [mode, kuno, attempt])

  const kunoKamus = useMemo(() => createKamus(kuno || [], { fields: ['k', 'i'] }), [kuno])
  const kunoResults = useMemo(() => (kuno ? kunoKamus.search(kunoQuery) : []), [kunoKamus, kuno, kunoQuery])

  const kamus = useMemo(() => createKamus(entries || []), [entries])
  const results = useMemo(() => (entries ? kamus.search(query) : []), [kamus, entries, query])

  // A row can carry four registers, and some list alternates — so the number of
  // words is much larger than the number of entries.
  const formCount = useMemo(() => (entries ? kamus.forms().size : 0), [kamus, entries])

  const sentenceParts = useMemo(
    () => (mode === 'sentence' && sentence.trim() ? kamus.sentence(sentence, { level }) : []),
    [kamus, sentence, level, mode]
  )
  const sentenceBali = sentenceParts.map(p => p.out).join('')
  const sentenceScript = sentenceBali.trim() ? convertLatinToBalinese(sentenceBali) : ''

  const submitSuggestion = useCallback(async (e) => {
    e.preventDefault()
    setFormError('')
    if (!form.indonesian.trim()) { setFormError(t.fNeedId); return }
    if (!(form.andap || form.singgih || form.sor || form.mider).trim?.()) { setFormError(t.fNeedBali); return }
    setFormState('sending')
    const res = await fetch('/api/dictionary-suggestions/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null)
    if (!res?.ok) {
      setFormError(await responseError(res, lang))
      setFormState('idle')
      return
    }
    setFormState('done')
    setForm({ indonesian: '', andap: '', singgih: '', sor: '', mider: '', note: '', contributor: '', website: '' })
  }, [form, t, lang])

  const submitFlag = useCallback(async (entry) => {
    if (!flagNote.trim()) { setFlagState('need-note'); return }
    setFlagState('sending')
    const res = await fetch('/api/dictionary-suggestions/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Changed words make it an edit; a note alone is a report.
          kind: entryKey(flagWords) === entryKey(entry) ? 'flag' : 'edit',
          target: entryKey(entry),
          indonesian: flagWords.i,
          andap: flagWords.a,
          singgih: flagWords.s,
          sor: flagWords.o,
          mider: flagWords.m,
          note: flagNote,
          reportedEntry: [entry.a, entry.s, entry.o, entry.m].filter(Boolean).join(' / '),
        }),
      }).catch(() => null)
    if (!res?.ok) {
      setFlagError(await responseError(res, lang))
      setFlagState('failed')
      return
    }
    setFlagState('done')
    setFlagNote('')
    setTimeout(() => { setFlagFor(null); setFlagState('idle') }, 1800)
  }, [flagNote, flagWords, lang])

  const copy = useCallback(async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied('failed')
      setTimeout(() => setCopied(''), 5000)
    }
  }, [])

  const bg = 'var(--ground)'
  const cardBg = 'var(--surface)'
  const textColor = darkMode ? 'var(--ink)' : 'var(--ink)'
  const borderColor = darkMode ? 'var(--line)' : 'var(--line)'
  const mutedColor = 'var(--mute)'

  const pageTitle = lang === 'en'
    ? 'Balinese Dictionary — Indonesian to Balinese with Speech Levels'
    : 'Kamus Bahasa Bali — Indonesia ke Bali dengan Tingkatan Bahasa'
  const pageDesc = lang === 'en'
    ? 'Search Indonesian or Balinese words and see andap, alus singgih, alus sor, and mider forms, each written in Balinese script.'
    : 'Cari kata bahasa Indonesia atau Bali dan lihat bentuk andap, alus singgih, alus sor, dan mider, lengkap dengan aksara Balinya.'

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDesc} />
        <meta name="keywords" content="kamus bahasa bali, translate bahasa indonesia ke bahasa bali, terjemahan bahasa bali, anggah-ungguh basa, alus singgih, aksara bali" />
        <meta key="og:title" property="og:title" content={pageTitle} />
        <meta key="og:description" property="og:description" content={pageDesc} />
        <meta key="og:type" property="og:type" content="website" />
        <meta key="og:url" property="og:url" content={`${BASE}/translate/`} />
        <meta name="robots" content="index, follow" />
        <link key="canonical" rel="canonical" href={`${BASE}/translate/`} />
      </Head>

      <div style={{ minHeight: '100vh', background: bg, color: textColor, fontFamily: 'var(--font-sans)' }}>
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={() => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', n) }}
          locale={locale || 'id'}
          onToggleLocale={() => setLocale && setLocale(locale === 'id' ? 'en' : 'id')}
        />

        <main style={{ maxWidth: 860, margin: '0 auto', padding: '32px 16px 80px' }}>
          <h1 className="page-title" style={{ marginBottom: 12 }}>{t.title}</h1>
          <p style={{ color: mutedColor, margin: '0 0 8px', lineHeight: 1.6, fontSize: 15 }}>{t.subtitle}</p>
          {entries && (
            <p style={{ color: mutedColor, margin: '0 0 24px', fontSize: 13, opacity: 0.85 }}>
              {t.stats(entries.length, formCount)}
            </p>
          )}

          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {[['word', t.tabWord], ['sentence', t.tabSentence], ['kuno', t.tabKuno]].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setMode(key)}
                style={{
                  padding: '8px 16px', borderRadius: 0, fontSize: 14, cursor: 'pointer',
                  fontWeight: mode === key ? 600 : 400,
                  border: `1px solid ${mode === key ? 'var(--accent)' : borderColor}`,
                  background: mode === key ? 'var(--accent)' : 'transparent',
                  color: mode === key ? '#fff' : mutedColor,
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'sentence' && (
            <div style={{ marginBottom: 28 }}>
              <textarea
                value={sentence}
                onChange={e => setSentence(e.target.value)}
                placeholder={t.sentencePlaceholder}
                rows={3}
                style={{
                  width: '100%', padding: 14, fontSize: 16, borderRadius: 0,
                  border: `1px solid ${borderColor}`, background: cardBg, color: textColor,
                  outline: 'none', resize: 'vertical', fontFamily: 'inherit',
                }}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: mutedColor }}>{t.levelPick}:</span>
                {[['andap', t.levelAndap], ['alus', t.levelAlus]].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setLevel(key)}
                    style={{
                      padding: '5px 12px', borderRadius: 0, fontSize: 13, cursor: 'pointer',
                      border: `1px solid ${level === key ? 'var(--accent)' : borderColor}`,
                      background: level === key ? 'var(--surface-2)' : 'transparent',
                      color: level === key ? 'var(--accent)' : mutedColor,
                      fontWeight: level === key ? 600 : 400,
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <p style={{
                fontSize: 12.5, lineHeight: 1.7, color: mutedColor, margin: '0 0 14px',
                padding: '10px 12px', borderRadius: 0,
                background: 'var(--warn-tint)',
                border: '1px solid var(--turmeric)',
              }}>
                {t.sentenceWarn}
              </p>

              {!sentence.trim() && <p style={{ color: mutedColor, fontSize: 14 }}>{t.sentenceStart}</p>}

              {sentence.trim() && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 16 }}>
                    <div style={{ fontSize: 12, color: mutedColor, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                      {t.resultBali}
                    </div>
                    <p style={{ margin: 0, fontSize: 17, lineHeight: 1.7 }}>
                      {sentenceParts.map((p, i) => (
                        <span key={i} style={p.matched === false
                          ? { textDecoration: 'underline dotted', textUnderlineOffset: 3, opacity: 0.75 }
                          : undefined}>
                          {p.out}
                        </span>
                      ))}
                    </p>
                    <p style={{ margin: '10px 0 0', fontSize: 11.5, color: mutedColor }}>{t.unmatched}</p>
                  </div>

                  <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: mutedColor, textTransform: 'uppercase', letterSpacing: 1 }}>
                        {t.resultScript}
                      </span>
                      <button
                        onClick={() => copy(sentenceScript, 'sentence')}
                        style={{
                          marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontSize: 12, padding: '5px 10px', borderRadius: 0, cursor: 'pointer',
                          border: `1px solid ${borderColor}`, background: 'transparent', color: mutedColor,
                        }}
                      >
                        {copied === 'sentence' ? <Check size={13} /> : <Copy size={13} />}
                        {copied === 'sentence' ? t.copied : t.copy}
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: 24, lineHeight: 1.9 }}>{sentenceScript}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {copied === 'failed' && (
            <p role="alert" style={{ position: 'fixed', left: 16, right: 16, bottom: 16, zIndex: 50, maxWidth: 480, margin: '0 auto', padding: '12px 16px', fontSize: 14, background: 'var(--danger-tint)', color: 'var(--danger)', border: '1px solid var(--danger)' }}>
              {errorText('copy', lang)}
            </p>
          )}

          {(mode === 'kuno' ? loadFailed === 'kuno' : loadFailed === 'word') && (
            <p role="alert" style={{ color: 'var(--danger)', fontSize: 14, margin: '0 0 20px' }}>
              {errorText('dictionary', lang)}
              <button type="button" onClick={() => { setLoadFailed(''); setAttempt(n => n + 1) }} style={{ marginLeft: 12, padding: '6px 12px', fontSize: 13, fontWeight: 600, borderRadius: 0, border: '1px solid var(--line-strong)', background: 'transparent', color: 'var(--ink)', cursor: 'pointer' }}>{t.retry}</button>
            </p>
          )}

          {mode === 'kuno' && (
            <div style={{ marginBottom: 28 }}>
              <p style={{
                fontSize: 12.5, lineHeight: 1.7, color: mutedColor, margin: '0 0 14px',
                padding: '10px 12px', background: 'var(--surface-2)', border: `1px solid ${borderColor}`,
              }}>
                {t.kunoNote}
              </p>
              {kuno && <p style={{ color: mutedColor, margin: '0 0 12px', fontSize: 13 }}>{t.kunoStats(kuno.length)}</p>}
              <div style={{ position: 'relative', marginBottom: 20 }}>
                <Search size={18} style={{ position: 'absolute', left: 14, top: 15, color: mutedColor }} />
                <input
                  value={kunoQuery}
                  onChange={e => setKunoQuery(e.target.value)}
                  placeholder={t.kunoPlaceholder}
                  aria-label={t.kunoPlaceholder}
                  style={{
                    width: '100%', padding: '14px 14px 14px 44px', fontSize: 16, borderRadius: 0,
                    border: `1px solid ${borderColor}`, background: cardBg, color: textColor, outline: 'none',
                  }}
                />
              </div>
              {kunoQuery.trim().length >= 2 && kuno && (
                <>
                  <p style={{ fontSize: 13, color: mutedColor, margin: '0 0 12px' }}>{t.resultsFor(kunoResults.length, kunoQuery.trim())}</p>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {kunoResults.map((e, idx) => {
                      const script = convertLatinToBalinese(e.k)
                      const key = `kuno-${idx}`
                      return (
                        <div key={key} style={{ background: cardBg, border: `1px solid ${borderColor}`, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 17 }}>{e.k}</span>
                          <span style={{ fontFamily: 'var(--font-balinese)', fontSize: 22, lineHeight: 1.6 }} lang="ban-Bali">{script}</span>
                          <span style={{ color: mutedColor, flex: '1 1 220px' }}>{e.i}</span>
                          <button
                            onClick={() => copy(script, key)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '5px 10px',
                              borderRadius: 0, cursor: 'pointer', border: `1px solid ${borderColor}`, background: 'transparent', color: mutedColor,
                            }}
                          >
                            {copied === key ? <Check size={13} /> : <Copy size={13} />}
                            {copied === key ? t.copied : t.copy}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {mode === 'word' && (
          <>
          <div style={{ position: 'relative', marginBottom: 20 }}>
            <Search size={18} style={{ position: 'absolute', left: 14, top: 15, color: mutedColor }} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              style={{
                width: '100%', padding: '14px 14px 14px 44px', fontSize: 16,
                borderRadius: 0, border: `1px solid ${borderColor}`,
                background: cardBg, color: textColor, outline: 'none',
              }}
            />
          </div>

          {entries === null && loadFailed !== 'word' && <p style={{ color: mutedColor }}>{t.loading}</p>}

          {entries !== null && query.trim().length < 2 && (
            <p style={{ color: mutedColor }}>{t.start}</p>
          )}

          {entries !== null && query.trim().length >= 2 && (
            <>
              <p style={{ color: mutedColor, fontSize: 13, margin: '0 0 12px' }}>
                {t.resultsFor(results.length, query.trim())}
              </p>

              {results.length === 0 && (
                <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 20, color: mutedColor }}>
                  {t.empty}
                </div>
              )}

              <div style={{ display: 'grid', gap: 12 }}>
                {results.map((e, idx) => (
                  <div key={idx} style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 16 }}>
                    <div style={{ fontSize: 12, color: mutedColor, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                      {t.indonesian}
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>{e.i}</div>
                    {e.src === 'kbi2016' && (
                      <div style={{ fontSize: 12.5, color: mutedColor, margin: '-6px 0 12px', lineHeight: 1.5 }}>
                        {lang === 'en'
                          ? 'From the Kamus Bali–Indonesia (Badan Bahasa, 2016), read automatically from the scan. Report it if something looks wrong.'
                          : 'Dari Kamus Bali–Indonesia (Badan Bahasa, 2016), dibaca otomatis dari pindaian. Laporkan bila ada yang keliru.'}
                        {e.n ? ` · ${e.n}` : ''}
                      </div>
                    )}
                    {e.src === 'kib' && (
                      <div style={{ fontSize: 12.5, color: mutedColor, margin: '-6px 0 12px', lineHeight: 1.5 }}>
                        {lang === 'en'
                          ? 'From the Kamus Indonesia–Bali (Singaraja, 1975), read automatically from the scan. The book does not mark speech levels. Report it if something looks wrong.'
                          : 'Dari Kamus Indonesia–Bali (Singaraja, 1975), dibaca otomatis dari pindaian. Buku ini tidak menandai tingkat tutur. Laporkan bila ada yang keliru.'}
                      </div>
                    )}
                    {e.src === 'komunitas' && (
                      <div style={{ fontSize: 12.5, color: mutedColor, margin: '-6px 0 12px', lineHeight: 1.5 }}>
                        {lang === 'en'
                          ? 'Community addition from a thread on Balinese words falling out of use; not from the printed dictionary.'
                          : 'Tambahan dari komunitas (utas kata Bali yang mulai jarang dipakai), bukan dari kamus cetak.'}
                        {e.n ? ` · ${e.n}` : ''}
                      </div>
                    )}

                    {t.community[e.src] && (
                      <div style={{ fontSize: 12.5, color: mutedColor, margin: '-6px 0 12px', lineHeight: 1.5 }}>
                        {t.community[e.src]} {e.by || t.community.guest}
                      </div>
                    )}

                    <div style={{ display: 'grid', gap: 8 }}>
                      {LEVELS.filter(l => e[l.key]).map(l => {
                        const word = e[l.key]
                        const script = convertLatinToBalinese(word)
                        const key = `${idx}-${l.key}`
                        return (
                          <div key={l.key} style={{
                            display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                            padding: '8px 10px', borderRadius: 0,
                            background: 'var(--surface-2)',
                          }}>
                            <span style={{
                              fontSize: 11, fontWeight: 600, color: 'var(--accent)',
                              background: 'var(--surface-2)', padding: '3px 8px', borderRadius: 0, whiteSpace: 'nowrap',
                            }} title={l.hint[lang]}>
                              {l[lang === 'en' ? 'en' : 'id']}
                            </span>
                            <span style={{ fontWeight: 600 }}>{word}</span>
                            <span style={{ fontSize: 22, lineHeight: 1.6 }}>{script}</span>
                            <button
                              onClick={() => copy(script, key)}
                              style={{
                                marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6,
                                fontSize: 12, padding: '5px 10px', borderRadius: 0, cursor: 'pointer',
                                border: `1px solid ${borderColor}`, background: 'transparent', color: mutedColor,
                              }}
                            >
                              {copied === key ? <Check size={13} /> : <Copy size={13} />}
                              {copied === key ? t.copied : t.copy}
                            </button>
                          </div>
                        )
                      })}
                    </div>

                    {flagFor === idx ? (
                      <div style={{ marginTop: 12, padding: 12, borderRadius: 0, background: 'var(--warn-tint)', border: '1px solid var(--turmeric)' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{t.flagTitle}</div>
                        <p style={{ fontSize: 12.5, color: mutedColor, margin: '0 0 8px', lineHeight: 1.6 }}>{t.flagBody}</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginBottom: 8 }}>
                          {[['i', t.indonesian], ...LEVELS.map(l => [l.key, l[lang]])].map(([key, label]) => (
                            <label key={key} style={{ display: 'grid', gap: 3, fontSize: 12.5, color: mutedColor }}>
                              {label}
                              <input
                                value={flagWords[key] || ''}
                                onChange={ev => setFlagWords(w => ({ ...w, [key]: ev.target.value }))}
                                maxLength={200}
                                style={{ width: '100%', padding: '8px 10px', fontSize: 14, borderRadius: 0, border: `1px solid ${borderColor}`, background: cardBg, color: textColor }}
                              />
                            </label>
                          ))}
                        </div>
                        <textarea
                          value={flagNote}
                          aria-label={t.flagPlaceholder}
                          onChange={ev => { setFlagNote(ev.target.value); if (flagState === 'need-note') setFlagState('idle') }}
                          placeholder={t.flagPlaceholder}
                          rows={2}
                          style={{
                            width: '100%', padding: '8px 10px', fontSize: 14, borderRadius: 0,
                            border: `1px solid ${borderColor}`, background: cardBg, color: textColor,
                            outline: 'none', resize: 'vertical', fontFamily: 'inherit',
                          }}
                        />
                        {flagState === 'need-note' && <p style={{ color: 'var(--danger)', fontSize: 12, margin: '6px 0 0' }}>{t.flagNeedNote}</p>}
                        {flagState === 'failed' && <p role="alert" style={{ color: 'var(--danger)', fontSize: 13, margin: '6px 0 0' }}>{flagError}</p>}
                        {flagState === 'done' && <p style={{ color: 'var(--ok)', fontSize: 12, margin: '6px 0 0' }}>{t.flagThanks}</p>}
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <button
                            onClick={() => submitFlag(e)}
                            disabled={flagState === 'sending'}
                            style={{ fontSize: 13, fontWeight: 600, padding: '6px 14px', borderRadius: 0, border: 'none', background: 'var(--accent)', color: '#fff', cursor: 'pointer' }}
                          >
                            {flagState === 'sending' ? t.fSending : t.flagSubmit}
                          </button>
                          <button
                            onClick={() => { setFlagFor(null); setFlagNote(''); setFlagState('idle') }}
                            style={{ fontSize: 13, padding: '6px 14px', borderRadius: 0, border: `1px solid ${borderColor}`, background: 'transparent', color: mutedColor, cursor: 'pointer' }}
                          >
                            {t.flagCancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setFlagFor(idx); setFlagNote(''); setFlagWords({ i: e.i, a: e.a, s: e.s, o: e.o, m: e.m }); setFlagState('idle') }}
                        style={{
                          marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 5,
                          fontSize: 12, padding: 0, border: 'none', background: 'transparent',
                          color: mutedColor, cursor: 'pointer', textDecoration: 'underline',
                          textUnderlineOffset: 3, opacity: 0.75,
                        }}
                      >
                        <Flag size={12} /> {t.flag}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          </>
          )}

          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 18, marginTop: 28 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Plus size={16} /> {t.contribTitle}
            </h2>
            <p style={{ color: mutedColor, fontSize: 14, lineHeight: 1.7, margin: '0 0 12px' }}>{t.contribBody}</p>

            {formState === 'done' && (
              <p style={{ fontSize: 14, color: 'var(--ok)', margin: '0 0 12px' }}>{t.fThanks}</p>
            )}

            <button
              onClick={() => setFormOpen(o => !o)}
              style={{
                fontSize: 14, fontWeight: 600, padding: '9px 16px', borderRadius: 0, cursor: 'pointer',
                border: 'none', background: 'var(--accent)', color: '#fff',
              }}
            >
              {formOpen ? t.contribClose : t.contribOpen}
            </button>
            <a href="/contribute/" style={{ color: 'var(--accent)', fontSize: 14, marginLeft: 16 }}>{t.contribMore}</a>

            {formOpen && (
              <form onSubmit={submitSuggestion} style={{ marginTop: 16, display: 'grid', gap: 10 }}>
                {[
                  ['indonesian', t.fId, true],
                  ['andap', t.fAndap, false],
                  ['singgih', t.fSinggih, false],
                  ['sor', t.fSor, false],
                  ['mider', t.fMider, false],
                  ...(user ? [] : [['contributor', t.fName, false]]),
                ].map(([key, label, required]) => (
                  <label key={key} style={{ display: 'grid', gap: 4, fontSize: 13, color: mutedColor }}>
                    {label}{required ? ' *' : ''}
                    <input
                      value={form[key]}
                      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                      style={{
                        padding: '10px 12px', fontSize: 15, borderRadius: 0,
                        border: `1px solid ${borderColor}`, background: bg, color: textColor, outline: 'none',
                      }}
                    />
                  </label>
                ))}

                <label style={{ display: 'grid', gap: 4, fontSize: 13, color: mutedColor }}>
                  {t.fNote}
                  <textarea
                    value={form.note}
                    onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                    rows={3}
                    style={{
                      padding: '10px 12px', fontSize: 15, borderRadius: 0, resize: 'vertical',
                      border: `1px solid ${borderColor}`, background: bg, color: textColor,
                      outline: 'none', fontFamily: 'inherit',
                    }}
                  />
                </label>

                {user && (
                  <p style={{ fontSize: 13, color: mutedColor, margin: 0 }}>
                    {t.creditAs} {user.displayName ? <strong style={{ color: textColor }}>{user.displayName}</strong> : <a href="/dashboard/#kontribusi" style={{ color: 'var(--accent)' }}>{t.creditNone}</a>}.
                  </p>
                )}

                {/* honeypot */}
                <input
                  value={form.website}
                  onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                  tabIndex={-1} autoComplete="off" aria-hidden="true"
                  style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }}
                />

                {formError && <p role="alert" style={{ color: 'var(--danger)', fontSize: 13, margin: 0 }}>{formError}</p>}

                <button
                  type="submit"
                  disabled={formState === 'sending'}
                  style={{
                    justifySelf: 'start', fontSize: 14, fontWeight: 600, padding: '10px 18px',
                    borderRadius: 0, border: 'none', background: 'var(--accent)', color: '#fff',
                    cursor: formState === 'sending' ? 'default' : 'pointer',
                    opacity: formState === 'sending' ? 0.7 : 1,
                  }}
                >
                  {formState === 'sending' ? t.fSending : t.fSubmit}
                </button>
              </form>
            )}
          </div>

          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 18, marginTop: 28 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={16} /> {t.levelsTitle}
            </h2>
            <p style={{ color: mutedColor, fontSize: 14, lineHeight: 1.7, margin: 0 }}>{t.levelsBody}</p>
          </div>

          <div style={{ background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 0, padding: 18, marginTop: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={16} /> {t.sourceTitle}
            </h2>
            <p style={{ color: mutedColor, fontSize: 14, lineHeight: 1.7, margin: '0 0 12px' }}>{t.sourceBody}</p>
            <div style={{ display: 'grid', gap: 8 }}>
              {LINKS.map(l => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', textDecoration: 'none', fontSize: 14 }}>
                  <ExternalLink size={14} />
                  <span style={{ fontWeight: 600 }}>{l.label}</span>
                  <span style={{ color: mutedColor }}>— {l.note[lang]}</span>
                </a>
              ))}
            </div>
            <p style={{ color: mutedColor, fontSize: 13, lineHeight: 1.7, margin: '14px 0 0' }}>
              {t.convNote} <a href="/" style={{ color: 'var(--accent)' }}>{t.convLink}</a>.
            </p>
            <p style={{ color: mutedColor, fontSize: 12, lineHeight: 1.7, margin: '10px 0 0' }}>{t.disclaimer}</p>
          </div>
        </main>

        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
