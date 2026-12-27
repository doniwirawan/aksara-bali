'use client'
import React, { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import {
    Copy,
    Download,
    RotateCcw,
    BookOpen,
    Info,
    CheckCircle,
    AlertTriangle,
    Share2,
    ExternalLink,
    Globe,
    ArrowLeftRight,
    RefreshCw,
    Zap,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Volume2,
    Keyboard as KeyboardIcon
} from 'lucide-react'
import { apiFetch } from '../utils/api'
import { trackEvent } from '../utils/analytics'
import { useEmailGate } from './EmailGate'
import { speak, canSpeak } from '../utils/speak'
import { errorText } from '../utils/errors'
import { FIXED_SPELLINGS, convertBalineseToLatin, convertLatinToBalinese } from '../utils/balineseConverter'
import ReportScript from './ReportScript'
import BalineseKeyboard from './practice/BalineseKeyboard'
import {
    Page, Workbench, BenchSeam, BenchPane, BenchInput, BenchOutput, BenchTools,
    BenchKey, BenchChip, BenchIcon, BenchActions, BenchAction, BenchFlip,
} from '@aksara-bali/react'

const translations = {
    en: {
        appTitle: 'Balinese Script Converter',
        appSubtitle: 'Latin to Aksara Bali with Sanskrit Support',
        darkMode: 'Dark Mode',
        lightMode: 'Light Mode',
        madeWith: 'Made with passion for preserving Balinese culture',
        openSource: 'Open source • Educational • Cultural preservation',
        footerNote: 'This tool is created for educational purposes and cultural preservation. Based on traditional Balinese script conventions with enhanced Sanskrit support.',

        title: 'Latin to Balinese Script Converter',
        subtitle: 'Convert Latin text to beautiful Balinese script (Aksara Bali) with Sanskrit support and V=W equivalency',

        reverseMode: 'Reverse Mode (Balinese → Latin)',
        normalMode: 'Normal Mode (Latin → Balinese)',
        switchToReverse: 'Switch to Reverse',
        switchToNormal: 'Switch to Normal',
        swapTexts: 'Swap Texts',

        transliterationMode: 'Transliteration Mode',
        traditional: 'Traditional spelling',
        traditionalHint: 'pasang aksara',
        basic: 'Basic letters',
        basicHint: 'no Sanskrit letters',
        modeDescription: 'Traditional spelling follows the rules for final h, r and ng. {count} words, mostly from Sanskrit and Kawi, are written with their own fixed spelling, such as desa and dharma. Balinese has more of these, so check important text with someone who writes the script.',

        latinInput: 'Latin Text Input',
        balineseInput: 'Balinese Script Input',
        placeholder: 'Type your text in Latin script here... (converts in real-time with Sanskrit detection and V=W support)',
        balineseplaceholder: 'Paste or type Balinese script here... (ᬅᬓ᭄ᬱᬭ ᬩᬮᬶ)',
        reset: 'Reset',
        realtimeConversion: 'Real-time conversion with Sanskrit detection & V=W support',
        realtimeReverse: 'Real-time reverse conversion from Balinese script',

        balineseOutput: 'Balinese Script Output',
        latinOutput: 'Latin Text Output',
        outputPlaceholder: 'Balinese script will appear here automatically as you type...',
        latinOutputPlaceholder: 'Latin text will appear here automatically as you type...',

        copy: 'Copy',
        copied: 'Copied!',
        download: 'Download',
        share: 'Share',
        examples: 'Examples (Try different modes and V/W variants!)',
        tryExample: 'Try this example',
        rulesAndGuide: 'Transliteration Rules & Sanskrit Database',
        showGuide: 'Show Guide',
        hideGuide: 'Hide Guide',
        basicRules: 'Basic Rules:',
        charMapping: 'Character Mapping Examples:',
        equivalencyExamples: 'V=W Equivalency Examples:',
        databaseCategories: 'Sanskrit Database Categories:',
        importantNotes: 'Important Notes',
        fontNote: 'Make sure you have Balinese fonts installed for proper display',
        educationalNote: 'The tool is designed for educational and cultural preservation purposes',
        deities: 'Deities',
        philosophy: 'Philosophy',
        scriptures: 'Scriptures',
        characters: 'Characters',
        sages: 'Sages',
        places: 'Places',
        mantras: 'Mantras',
        general: 'General'
    },
    id: {
        appTitle: 'Konverter Aksara Bali',
        appSubtitle: 'Latin ke Aksara Bali dengan Dukungan Sansekerta',
        darkMode: 'Mode Gelap',
        lightMode: 'Mode Terang',
        madeWith: 'Dibuat dengan semangat untuk melestarikan budaya Bali',
        openSource: 'Sumber terbuka • Edukasi • Pelestarian budaya',
        footerNote: 'Alat ini dibuat untuk tujuan pendidikan dan pelestarian budaya. Berdasarkan konvensi aksara Bali tradisional dengan dukungan Sansekerta yang disempurnakan.',

        title: 'Konverter Aksara Bali',
        subtitle: 'Ubah teks Latin ke aksara Bali yang indah dengan dukungan Sansekerta dan ekuivalensi V=W',

        reverseMode: 'Mode Terbalik (Aksara Bali → Latin)',
        normalMode: 'Mode Normal (Latin → Aksara Bali)',
        switchToReverse: 'Beralih ke Mode Terbalik',
        switchToNormal: 'Beralih ke Mode Normal',
        swapTexts: 'Tukar Teks',

        transliterationMode: 'Mode Transliterasi',
        traditional: 'Ejaan tradisional',
        traditionalHint: 'pasang aksara',
        basic: 'Huruf dasar',
        basicHint: 'tanpa huruf Sansekerta',
        modeDescription: 'Ejaan tradisional mengikuti aturan h, r, dan ng di akhir suku kata. {count} kata, kebanyakan dari bahasa Sansekerta dan Kawi, ditulis dengan ejaan tetapnya sendiri, misalnya desa dan dharma. Kata seperti ini masih banyak lagi, jadi periksakan teks penting kepada penulis aksara Bali.',

        latinInput: 'Input Teks Latin',
        balineseInput: 'Input Aksara Bali',
        placeholder: 'Ketik teks Anda dalam aksara Latin di sini... (dikonversi secara real-time dengan deteksi Sansekerta dan dukungan V=W)',
        balineseplaceholder: 'Tempel atau ketik aksara Bali di sini... (ᬅᬓ᭄ᬱᬭ ᬩᬮᬶ)',
        reset: 'Atur Ulang',
        realtimeConversion: 'Konversi real-time dengan deteksi Sansekerta & dukungan V=W',
        realtimeReverse: 'Konversi terbalik real-time dari aksara Bali',

        balineseOutput: 'Output Aksara Bali',
        latinOutput: 'Output Teks Latin',
        outputPlaceholder: 'Aksara Bali akan muncul di sini secara otomatis saat Anda mengetik...',
        latinOutputPlaceholder: 'Teks Latin akan muncul di sini secara otomatis saat Anda mengetik...',

        copy: 'Salin',
        copied: 'Tersalin!',
        download: 'Unduh',
        share: 'Bagikan',
        examples: 'Contoh (Coba mode dan varian V/W yang berbeda!)',
        tryExample: 'Coba contoh ini',
        rulesAndGuide: 'Aturan Transliterasi & Database Sansekerta',
        showGuide: 'Tampilkan Panduan',
        hideGuide: 'Sembunyikan Panduan',
        basicRules: 'Aturan Dasar:',
        charMapping: 'Contoh Pemetaan Karakter:',
        equivalencyExamples: 'Contoh Ekuivalensi V=W:',
        databaseCategories: 'Kategori Database Sansekerta:',
        importantNotes: 'Catatan Penting',
        fontNote: 'Pastikan Anda telah menginstal font Bali untuk tampilan yang benar',
        educationalNote: 'Alat ini dirancang untuk tujuan pendidikan dan pelestarian budaya',
        deities: 'Dewa-Dewi',
        philosophy: 'Filsafat',
        scriptures: 'Kitab Suci',
        characters: 'Tokoh',
        sages: 'Resi',
        places: 'Tempat',
        mantras: 'Mantra',
        general: 'Umum'
    }
}

const LatinBalineseConverter = ({ locale: propLocale, setLocale: propSetLocale, darkMode }) => {
    const [latinText, setLatinText] = useState('')
    const [balineseText, setBalineseText] = useState('')
    const [showGuide, setShowGuide] = useState(false)
    const [copySuccessLeft, setCopySuccessLeft] = useState(false)
    const [copySuccessRight, setCopySuccessRight] = useState(false)
    const [transliterationMode, setTransliterationMode] = useState('traditional')
    const [isReverseMode, setIsReverseMode] = useState(false)
    const [problem, setProblem] = useState('') // error code shown under the converter
    const [keyboardOpen, setKeyboardOpen] = useState(true)
    const inputRef = useRef(null)
    const caretRef = useRef(null)

    // On-screen keys edit at the caret, like a real keyboard.
    const typeKey = (edit) => {
        const { selectionStart: from, selectionEnd: to, value } = inputRef.current
        const [next, caret] = edit(value, from, to)
        caretRef.current = caret
        setBalineseText(next)
    }
    const insertKey = (char) => typeKey((v, from, to) => [v.slice(0, from) + char + v.slice(to), from + char.length])
    const deleteKey = () => typeKey((v, from, to) => {
        const start = from === to ? Math.max(0, from - 1) : from
        return [v.slice(0, start) + v.slice(to), start]
    })
    useLayoutEffect(() => {
        if (caretRef.current === null) return
        inputRef.current?.setSelectionRange(caretRef.current, caretRef.current)
        caretRef.current = null
    }, [balineseText])

    const { requireEmail } = useEmailGate()

    // Word-art styling + PNG export (Latin → Balinese)
    const [styleFontSize, setStyleFontSize] = useState(64)
    const [styleAlign, setStyleAlign] = useState('center')
    const [styleTextColor, setStyleTextColor] = useState('#17140F')
    const [styleBgColor, setStyleBgColor] = useState('#ffffff')
    const [styleTransparent, setStyleTransparent] = useState(false)

    const downloadStyledImage = async () => {
        const text = balineseText
        if (!text) return
        if (!await requireEmail('converter-image')) return
        const fs = styleFontSize * 2 // upscale for a crisp export
        try { await document.fonts.load(`${fs}px "Noto Sans Balinese"`) } catch { /* continue */ }
        const W = 1080, pad = 80
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        ctx.font = `${fs}px "Noto Sans Balinese", serif`
        const words = text.split('​')
        const maxW = W - pad * 2
        const lines = []
        let line = ''
        for (const w of words) {
            const test = line ? line + '​' + w : w
            if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = w }
            else line = test
        }
        if (line) lines.push(line)
        const lineH = fs * 1.6
        const H = Math.max(Math.round(W * 0.6), pad * 2 + lines.length * lineH)
        canvas.width = W; canvas.height = H
        if (!styleTransparent) { ctx.fillStyle = styleBgColor; ctx.fillRect(0, 0, W, H) }
        ctx.font = `${fs}px "Noto Sans Balinese", serif`
        ctx.fillStyle = styleTextColor
        ctx.textBaseline = 'middle'
        const startY = H / 2 - (lines.length - 1) * lineH / 2
        lines.forEach((ln, i) => {
            const y = startY + i * lineH
            let x = W / 2
            if (styleAlign === 'left') { ctx.textAlign = 'left'; x = pad }
            else if (styleAlign === 'right') { ctx.textAlign = 'right'; x = W - pad }
            else ctx.textAlign = 'center'
            ctx.fillText(ln, x, y)
        })
        canvas.toBlob((blob) => {
            if (!blob) return
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url; a.download = 'aksara-bali.png'; a.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
        }, 'image/png')
    }

    const [internalLocale, setInternalLocale] = useState('en')

    const locale = propLocale || internalLocale
    const setLocale = propSetLocale || setInternalLocale

    useEffect(() => {
        if (!propLocale && typeof window !== 'undefined') {
            const savedLocale = localStorage.getItem('balinese-converter-locale')
            if (savedLocale && (savedLocale === 'en' || savedLocale === 'id')) {
                setInternalLocale(savedLocale)
            } else {
                const browserLang = navigator.language || navigator.languages?.[0] || 'en'
                const detectedLocale = browserLang.startsWith('id') ? 'id' : 'en'
                setInternalLocale(detectedLocale)
                localStorage.setItem('balinese-converter-locale', detectedLocale)
            }
        }
    }, [propLocale])

    const t = translations[locale] || translations.en

    const convertToBalinese = useCallback((text) => convertLatinToBalinese(text, { plain: transliterationMode === 'plain' }), [transliterationMode])

    useEffect(() => {
        if (isReverseMode) {
            const converted = convertBalineseToLatin(balineseText)
            setLatinText(converted)
        } else {
            const converted = convertToBalinese(latinText)
            setBalineseText(converted)
        }
    }, [latinText, balineseText, convertToBalinese, isReverseMode])

    // Debounced conversion logging — fires 2s after user stops typing
    useEffect(() => {
        const inputText = isReverseMode ? balineseText : latinText
        const outputText = isReverseMode ? latinText : balineseText
        if (!inputText || inputText.length < 3) return
        const timer = setTimeout(() => {
            apiFetch('/api/conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    inputText,
                    outputLength: outputText.length,
                    mode: isReverseMode ? 'bali_to_latin' : 'latin_to_bali',
                    locale,
                }),
            }).catch(() => {})
        }, 2000)
        return () => clearTimeout(timer)
    }, [latinText, balineseText, isReverseMode, locale])

    const handleModeSwitch = () => {
        trackEvent('converter-mode-switch')
        setIsReverseMode(!isReverseMode)
    }

    const handleSwapTexts = () => {
        const tempLatin = latinText
        const tempBalinese = balineseText
        setLatinText(tempBalinese)
        setBalineseText(tempLatin)
        setIsReverseMode(!isReverseMode)
    }

    const handleCopyLeft = async () => {
        try {
            trackEvent('converter-copy')
            const textToCopy = isReverseMode ? balineseText : latinText
            await navigator.clipboard.writeText(textToCopy)
            setProblem('')
            setCopySuccessLeft(true)
            setTimeout(() => setCopySuccessLeft(false), 2000)
        } catch (err) {
            console.error('Failed to copy text: ', err)
            setProblem('copy')
        }
    }

    const handleCopyRight = async () => {
        try {
            trackEvent('converter-copy-result')
            const textToCopy = isReverseMode ? latinText : balineseText
            await navigator.clipboard.writeText(textToCopy)
            setProblem('')
            setCopySuccessRight(true)
            setTimeout(() => setCopySuccessRight(false), 2000)
        } catch (err) {
            console.error('Failed to copy text: ', err)
            setProblem('copy')
        }
    }

    // Speak the Latin reading aloud (that's how the Balinese output is pronounced).
    const handleListen = async () => {
        const words = getWordsFromText(latinText)
        if (!words.length) return
        trackEvent('converter-listen')
        setProblem(await speak(latinText) ? '' : 'noVoice')
    }

    // Share the result via the Web Share API, falling back to copying.
    const handleShare = async () => {
        const shareText = isReverseMode ? latinText : balineseText
        if (!shareText) return
        trackEvent('converter-share')
        try {
            if (navigator.share) {
                await navigator.share({ title: 'Aksara Bali', text: shareText })
            } else {
                await navigator.clipboard.writeText(shareText)
                setCopySuccessRight(true)
                setTimeout(() => setCopySuccessRight(false), 2000)
            }
        } catch (err) {
            // AbortError: the visitor closed the share sheet.
            if (err?.name !== 'AbortError') setProblem('copy')
        }
    }

    const handleDownloadLeft = async () => {
        if (!await requireEmail('converter-text')) return
        trackEvent('converter-download')
        const element = document.createElement('a')
        const textToDownload = isReverseMode ? balineseText : latinText
        const filename = isReverseMode ? 'balinese_text.txt' : 'latin_text.txt'
        const file = new Blob([textToDownload], { type: 'text/plain;charset=utf-8' })
        element.href = URL.createObjectURL(file)
        element.download = filename
        document.body.appendChild(element)
        element.click()
        document.body.removeChild(element)
    }

    const handleDownloadRight = async () => {
        if (!await requireEmail('converter-text-result')) return
        trackEvent('converter-download-result')
        const element = document.createElement('a')
        const textToDownload = isReverseMode ? latinText : balineseText
        const filename = isReverseMode ? 'latin_text.txt' : 'balinese_text.txt'
        const file = new Blob([textToDownload], { type: 'text/plain;charset=utf-8' })
        element.href = URL.createObjectURL(file)
        element.download = filename
        document.body.appendChild(element)
        element.click()
        document.body.removeChild(element)
    }

    const handleReset = () => {
        trackEvent('converter-reset')
        setLatinText('')
        setBalineseText('')
    }

    const inputValue = isReverseMode ? balineseText : latinText
    const outputValue = isReverseMode ? latinText : balineseText

    return (
        <Page title={t.title} lede={t.subtitle}>
            <Workbench pulled={!!outputValue} key={isReverseMode ? 'rev' : 'fwd'}>
                <BenchPane
                    data-tour="conv-input"
                    label={isReverseMode ? t.balineseInput : t.latinInput}
                    labelFor="bench-input"
                    aside={
                        <span className="bench__mini">
                            <span className="bench__count">{(inputValue || '').length}</span>
                            <BenchIcon
                                onClick={handleCopyLeft}
                                disabled={isReverseMode ? !balineseText : !latinText}
                                aria-label={copySuccessLeft ? t.copied : t.copy}
                                title={copySuccessLeft ? t.copied : t.copy}
                            >
                                {copySuccessLeft ? <CheckCircle size={16} /> : <Copy size={16} />}
                            </BenchIcon>
                            <BenchIcon
                                onClick={handleDownloadLeft}
                                disabled={isReverseMode ? !balineseText : !latinText}
                                aria-label={t.download}
                                title={t.download}
                            >
                                <Download size={16} />
                            </BenchIcon>
                            <BenchIcon
                                onClick={handleReset}
                                disabled={!latinText && !balineseText}
                                aria-label={t.reset}
                                title={t.reset}
                            >
                                <RotateCcw size={16} />
                            </BenchIcon>
                        </span>
                    }
                >
                    <BenchInput
                        id="bench-input"
                        ref={inputRef}
                        className={isReverseMode && keyboardOpen ? 'has-keyboard' : undefined}
                        script={isReverseMode}
                        value={inputValue}
                        onChange={(e) => isReverseMode ? setBalineseText(e.target.value) : setLatinText(e.target.value)}
                        placeholder={isReverseMode ? t.balineseplaceholder : t.placeholder}
                        rows="6"
                    />
                    <BenchTools>
                        {!isReverseMode && ['ā', 'ī', 'ū', 'ě', 'ṇ'].map(ch => (
                            <BenchKey
                                key={ch}
                                onClick={() => setLatinText(latinText + ch)}
                                aria-label={`${locale === 'id' ? 'Sisipkan' : 'Insert'} ${ch}`}
                            >
                                {ch}
                            </BenchKey>
                        ))}
                        {isReverseMode && (
                            <BenchChip onClick={() => setKeyboardOpen(o => !o)} aria-expanded={keyboardOpen} aria-controls="aksara-keyboard">
                                <KeyboardIcon size={16} /> {locale === 'id' ? 'Keyboard aksara Bali' : 'Balinese keyboard'}
                            </BenchChip>
                        )}
                        {isReverseMode && (
                            <a href="/aksara/" className="bench__chip" style={{ textDecoration: 'none' }}>
                                {locale === 'id' ? 'Daftar aksara' : 'Letter chart'}
                            </a>
                        )}
                    </BenchTools>
                    {isReverseMode && keyboardOpen && (
                        // Keeps focus where it is: the caret stays put and phones do not open their own keyboard.
                        <div id="aksara-keyboard" style={{ padding: '0 20px 16px' }} onMouseDown={e => e.preventDefault()}>
                            <BalineseKeyboard
                                onKeyPress={insertKey}
                                onBackspace={deleteKey}
                                onSpace={() => insertKey(' ')}
                                onClear={() => setBalineseText('')}
                                darkMode={darkMode}
                                locale={locale}
                            />
                        </div>
                    )}
                </BenchPane>

                <BenchSeam />

                <BenchPane
                    script
                    data-tour="conv-output"
                    label={isReverseMode ? t.latinOutput : t.balineseOutput}
                    aside={
                        <BenchFlip
                            onClick={handleModeSwitch}
                            data-tour="conv-switch"
                            title={isReverseMode ? t.switchToNormal : t.switchToReverse}
                        >
                            <ArrowLeftRight size={14} />
                            {isReverseMode ? t.switchToNormal : t.switchToReverse}
                        </BenchFlip>
                    }
                >
                    <BenchOutput
                        value={outputValue}
                        latin={isReverseMode}
                        lang="ban-Bali"
                        placeholder={isReverseMode ? t.latinOutputPlaceholder : t.outputPlaceholder}
                    />
                    <BenchActions>
                        <BenchAction
                            primary
                            onClick={handleCopyRight}
                            disabled={isReverseMode ? !latinText : !balineseText}
                        >
                            {copySuccessRight ? <CheckCircle size={17} /> : <Copy size={17} />}
                            {copySuccessRight ? t.copied : t.copy}
                        </BenchAction>
                        <BenchAction
                            onClick={handleDownloadRight}
                            disabled={isReverseMode ? !latinText : !balineseText}
                        >
                            <Download size={17} />
                            {t.download}
                        </BenchAction>
                        {canSpeak() && (
                            <BenchAction
                                onClick={handleListen}
                                disabled={!latinText}
                                title={locale === 'id' ? 'Dengar pengucapan' : 'Hear pronunciation'}
                                data-tour="conv-listen"
                            >
                                <Volume2 size={17} />
                                {locale === 'id' ? 'Dengar' : 'Listen'}
                            </BenchAction>
                        )}
                        <BenchAction
                            onClick={handleShare}
                            disabled={isReverseMode ? !latinText : !balineseText}
                            title={t.share}
                        >
                            <Share2 size={17} />
                            {t.share}
                        </BenchAction>
                    </BenchActions>
                </BenchPane>
            </Workbench>

            {outputValue && <ReportScript key={isReverseMode ? 'report-rev' : 'report-fwd'} text={inputValue} convert={isReverseMode ? convertBalineseToLatin : convertToBalinese} locale={locale} />}
            {problem && (
                <p role="alert" className="bench-note" style={{ marginTop: 12, color: 'var(--danger)' }}>{errorText(problem, locale)}</p>
            )}
            <div className="bench-below">
                {!isReverseMode ? (
                    <>
                        <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.transliterationMode}</span>
                        <div className="modes" role="radiogroup" aria-label={t.transliterationMode}>
                            {[
                                ['traditional', t.traditional, t.traditionalHint],
                                ['plain', t.basic, t.basicHint],
                            ].map(([value, name, hint]) => (
                                <div className="mode" key={value}>
                                    <input
                                        type="radio"
                                        name="transliterationMode"
                                        id={value}
                                        value={value}
                                        checked={transliterationMode === value}
                                        onChange={(e) => setTransliterationMode(e.target.value)}
                                    />
                                    <label htmlFor={value}><b>{name}</b> ({hint})</label>
                                </div>
                            ))}
                        </div>
                        <p className="bench-note">
                            {t.modeDescription.replace('{count}', Object.keys(FIXED_SPELLINGS).length)}
                        </p>
                    </>
                ) : (
                    <span><Zap size={14} style={{ verticalAlign: '-2px' }} /> {t.realtimeReverse}</span>
                )}
            </div>

            {!isReverseMode && (
                <section className="panel" aria-labelledby="wordart-title">
                    <div className="panel__head">
                        <h2 className="panel__title" id="wordart-title">
                            {locale === 'id' ? 'Gaya Kata & Unduh PNG' : 'Word Art & Download PNG'}
                        </h2>
                        <button className="btn btn-primary" onClick={downloadStyledImage} disabled={!balineseText}>
                            <Download size={16} className="me-2" />
                            {locale === 'id' ? 'Unduh PNG' : 'Download PNG'}
                        </button>
                    </div>
                    <div className="panel__body wordart">
                        <div
                            className="wordart__stage"
                            style={{
                                textAlign: styleAlign,
                                background: styleTransparent
                                    ? 'repeating-conic-gradient(#e6e3db 0% 25%, #fff 0% 50%) 50% / 20px 20px'
                                    : styleBgColor,
                            }}
                        >
                            <span key={balineseText} style={{ display: 'inline-block', fontFamily: 'var(--font-balinese)', fontSize: `${styleFontSize}px`, color: styleTextColor, lineHeight: 1.6, wordBreak: 'break-word', animation: 'aksaraIn 0.35s var(--ease-out)' }}>
                                {balineseText || 'ᬳᬓ᭄ᬱᬭᬩᬮᬶ'}
                            </span>
                        </div>
                        <div className="wordart__controls">
                            <label className="wordart__row" style={{ margin: 0 }}>
                                <span className="wordart__label">{locale === 'id' ? 'Ukuran' : 'Size'}</span>
                                <input type="range" min="24" max="120" value={styleFontSize} onChange={(e) => setStyleFontSize(Number(e.target.value))} style={{ flex: 1 }} />
                            </label>
                            <div className="wordart__row">
                                <span className="wordart__label">{locale === 'id' ? 'Rata' : 'Align'}</span>
                                <div className="seg" role="group">
                                    {[['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]].map(([a, Icon]) => (
                                        <button key={a} type="button" aria-label={a} aria-pressed={styleAlign === a} className={styleAlign === a ? 'is-on' : ''} onClick={() => setStyleAlign(a)}>
                                            <Icon size={16} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="wordart__row">
                                <span className="wordart__label">{locale === 'id' ? 'Warna teks' : 'Text color'}</span>
                                {['#17140F', '#ffffff', '#B4232B', '#E2A41C', '#d8a84e', '#2B5C9E', '#0f766e'].map(c => (
                                    <button key={c} type="button" aria-label={`text ${c}`} aria-pressed={styleTextColor === c} onClick={() => setStyleTextColor(c)}
                                        className={`swatch${styleTextColor === c ? ' is-on' : ''}`} style={{ background: c }} />
                                ))}
                            </div>
                            <div className="wordart__row">
                                <span className="wordart__label">{locale === 'id' ? 'Latar' : 'Background'}</span>
                                {['#ffffff', '#151411', '#B4232B', '#E2A41C', '#d8a84e', '#2B5C9E', '#0f766e'].map(c => (
                                    <button key={c} type="button" aria-label={`bg ${c}`} aria-pressed={styleBgColor === c} disabled={styleTransparent} onClick={() => setStyleBgColor(c)}
                                        className={`swatch${styleBgColor === c ? ' is-on' : ''}`} style={{ background: c }} />
                                ))}
                            </div>
                            <div className="form-check form-switch m-0">
                                <input className="form-check-input" type="checkbox" id="transparentBg" checked={styleTransparent} onChange={(e) => setStyleTransparent(e.target.checked)} />
                                <label className="form-check-label" htmlFor="transparentBg" style={{ fontSize: '14px' }}>
                                    {locale === 'id' ? 'Latar transparan' : 'Transparent background'}
                                </label>
                            </div>
                        </div>
                    </div>
                </section>
            )}
        </Page>
    )
}

export default LatinBalineseConverter