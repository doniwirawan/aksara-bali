import React, { useState } from 'react'
import { Space, Delete, Trash2, Info, Grid3x3, Keyboard as KeyboardIcon } from 'lucide-react'
import { BALINESE_KEYBOARD } from '@aksara-bali/core'

const { groups: GROUPS, marks: MARKS } = BALINESE_KEYBOARD

// QWERTY layout mapped to base aksara. Keys without a Balinese equivalent
// (q, f, z, x) are shown dimmed so the familiar layout stays intact.
const QWERTY_ROWS = [
  [['q', null], ['w', 'ᬯ'], ['e', 'ᬏ'], ['r', 'ᬭ'], ['t', 'ᬢ'], ['y', 'ᬬ'], ['u', 'ᬉ'], ['i', 'ᬇ'], ['o', 'ᬑ'], ['p', 'ᬧ']],
  [['a', 'ᬅ'], ['s', 'ᬲ'], ['d', 'ᬤ'], ['f', null], ['g', 'ᬕ'], ['h', 'ᬳ'], ['j', 'ᬚ'], ['k', 'ᬓ'], ['l', 'ᬮ']],
  [['z', null], ['x', null], ['c', 'ᬘ'], ['v', 'ᬯ'], ['b', 'ᬩ'], ['n', 'ᬦ'], ['m', 'ᬫ']],
]

export default function BalineseKeyboard({ onKeyPress, onBackspace, onSpace, onClear, darkMode, locale }) {
  const lang = locale === 'en' ? 'en' : 'id'
  const kbLabels = {
    id: { space: 'Spasi', del: 'Hapus', clear: 'Bersihkan', pangangge: 'Pangangge', gridMode: 'Aksara', qwertyMode: 'QWERTY',
      l0: 'Klik konsonan, lalu tanda vokal (pangangge). Untuk gantungan, klik adeg lalu konsonan berikutnya.',
      l1: 'Huruf suara mandiri — digunakan di awal kata atau setelah vokal.',
      l3: 'Angka Bali, lalu tanda baca: carik (koma), carik pareren (titik), carik pamungkah (titik dua) dan pameneng (pemenggalan).',
      lq: 'Tata letak QWERTY — tiap tombol memasukkan aksara dasarnya. Gunakan pangangge untuk vokal.',
    },
    en: { space: 'Space', del: 'Delete', clear: 'Clear', pangangge: 'Pangangge', gridMode: 'Aksara', qwertyMode: 'QWERTY',
      l0: 'Click a consonant, then a vowel mark (pangangge). To stack a consonant below, click adeg, then the next consonant.',
      l1: 'Independent vowels — used at the start of a word or after a vowel.',
      l3: 'Balinese numerals, then punctuation: carik (comma), carik pareren (full stop), carik pamungkah (colon) and pameneng (line-break hyphen).',
      lq: 'QWERTY layout — each key inserts its base aksara. Use the pangangge row for vowels.',
    },
  }
  const kb = kbLabels[lang]
  const [mode, setMode] = useState('grid') // 'grid' (aksara tabs) | 'qwerty'
  const [activeTab, setActiveTab] = useState(0)

  const currentKeys = GROUPS[activeTab].keys

  const keyBg = darkMode ? '#2d2d2d' : 'var(--surface-2)'
  const keyBorder = darkMode ? '#444' : 'var(--line)'
  const keyHover = darkMode ? '#3d3d3d' : '#e9ecef'
  const inkColor = darkMode ? 'var(--ink)' : 'var(--ink)'
  const subColor = darkMode ? 'var(--mute)' : 'var(--mute)'
  const accent = 'var(--accent)'

  const keyHoverOn = (e) => { e.currentTarget.style.background = keyHover; e.currentTarget.style.borderColor = accent }
  const keyHoverOff = (e) => { e.currentTarget.style.background = keyBg; e.currentTarget.style.borderColor = keyBorder }

  // A single aksara key (glyph + small latin label).
  const glyphKey = (char, label, key) => (
    <button
      key={key}
      onClick={() => onKeyPress(char)}
      title={label}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '4px 6px 6px', borderRadius: 0, border: `1px solid ${keyBorder}`,
        background: keyBg, cursor: 'pointer', transition: 'all 0.1s', minHeight: '60px', gap: '0',
      }}
      onMouseEnter={keyHoverOn}
      onMouseLeave={keyHoverOff}
      onMouseDown={e => { e.currentTarget.style.transform = 'scale(0.95)' }}
      onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
    >
      <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: '22px', lineHeight: 1.9, color: inkColor }}>{char}</span>
      <span style={{ fontSize: '10px', color: subColor, fontWeight: '500', letterSpacing: '0.3px', textAlign: 'center', lineHeight: 1.2 }}>{label}</span>
    </button>
  )

  return (
    <div style={{ fontFamily: 'var(--font-sans)' }}>
      {/* Mode toggle: Aksara grid vs QWERTY */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
        {[['grid', Grid3x3, kb.gridMode], ['qwerty', KeyboardIcon, kb.qwertyMode]].map(([m, Icon, label]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '7px 16px', borderRadius: 0, cursor: 'pointer', fontSize: '13px',
              fontWeight: mode === m ? '600' : '400',
              border: `1px solid ${mode === m ? accent : keyBorder}`,
              background: mode === m ? accent : 'transparent',
              color: mode === m ? '#fff' : (darkMode ? '#ccc' : 'var(--mute)'),
              transition: 'all 0.15s',
            }}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Pangangge row — above the consonants, kept on a single line */}
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '11px', color: subColor, fontWeight: 600, marginBottom: '4px', letterSpacing: '0.3px' }}>
          {kb.pangangge}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(62px, 1fr))', gap: '5px' }}>
          {MARKS.keys.map(({ char, label }) => (
            <button
              key={char}
              onClick={() => onKeyPress(char)}
              title={label}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                padding: '6px 2px', borderRadius: 0, border: `1px solid ${keyBorder}`,
                background: 'var(--accent-tint)', cursor: 'pointer', transition: 'all 0.1s', gap: '2px',
              }}
              onMouseEnter={keyHoverOn}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent-tint)'; e.currentTarget.style.borderColor = keyBorder }}
            >
              <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: '20px', lineHeight: 2, color: inkColor }}>{'◌' + char}</span>
              <span style={{ fontSize: '10px', color: subColor, fontWeight: '500' }}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === 'grid' ? (
        <>
          {/* Sub-tabs (pangangge is now a persistent row below, not a tab) */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '12px', flexWrap: 'wrap' }}>
            {GROUPS.map(({ id, label }, idx) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(idx)}
                style={{
                  padding: '6px 14px', borderRadius: 0, border: 'none', cursor: 'pointer', fontSize: '13px',
                  fontWeight: activeTab === idx ? '600' : '400',
                  background: activeTab === idx ? accent : keyBg,
                  color: activeTab === idx ? '#fff' : (darkMode ? '#ccc' : 'var(--mute)'),
                  transition: 'all 0.15s',
                  boxShadow: 'none',
                }}
              >
                {label[lang]}
              </button>
            ))}
          </div>

          {/* Keys grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: activeTab === 2 ? 'repeat(5, 1fr)' : 'repeat(auto-fill, minmax(72px, 1fr))',
            gap: '6px', marginBottom: '10px',
          }}>
            {currentKeys.map((key) => glyphKey(key.char, key.label, key.char + key.label))}
          </div>
        </>
      ) : (
        /* QWERTY layout */
        <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {QWERTY_ROWS.map((row, ri) => (
            <div key={ri} style={{ display: 'flex', gap: '5px', justifyContent: 'center', paddingLeft: ri === 1 ? '16px' : ri === 2 ? '32px' : 0 }}>
              {row.map(([letter, char]) => (
                <button
                  key={letter}
                  onClick={() => char && onKeyPress(char)}
                  disabled={!char}
                  title={letter}
                  style={{
                    flex: '1 1 0', minWidth: 0, maxWidth: '56px',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    padding: '8px 2px 6px', borderRadius: 0, border: `1px solid ${keyBorder}`,
                    background: keyBg, cursor: char ? 'pointer' : 'default', opacity: char ? 1 : 0.4,
                    transition: 'all 0.1s', minHeight: '52px', gap: '2px',
                  }}
                  onMouseEnter={e => { if (char) keyHoverOn(e) }}
                  onMouseLeave={e => { if (char) keyHoverOff(e) }}
                  onMouseDown={e => { if (char) e.currentTarget.style.transform = 'scale(0.95)' }}
                  onMouseUp={e => { if (char) e.currentTarget.style.transform = 'scale(1)' }}
                >
                  <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: '20px', lineHeight: 1, color: inkColor, minHeight: '20px' }}>{char || ''}</span>
                  <span style={{ fontSize: '11px', color: subColor, fontWeight: '600', textTransform: 'uppercase' }}>{letter}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Control keys */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <button
          onClick={() => onSpace?.()}
          style={{ flex: 2, padding: '10px', borderRadius: 0, border: `1px solid ${keyBorder}`, background: keyBg, cursor: 'pointer', fontSize: '13px', color: darkMode ? 'var(--mute)' : 'var(--mute)', minWidth: '80px' }}
          onMouseEnter={e => e.currentTarget.style.background = keyHover}
          onMouseLeave={e => e.currentTarget.style.background = keyBg}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Space size={15} /> {kb.space}</span>
        </button>
        <button
          onClick={() => onBackspace?.()}
          style={{ flex: 1, padding: '10px', borderRadius: 0, border: `1px solid ${keyBorder}`, background: keyBg, cursor: 'pointer', fontSize: '13px', color: darkMode ? 'var(--mute)' : 'var(--mute)', minWidth: '70px' }}
          onMouseEnter={e => e.currentTarget.style.background = keyHover}
          onMouseLeave={e => e.currentTarget.style.background = keyBg}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Delete size={15} /> {kb.del}</span>
        </button>
        <button
          onClick={() => onClear?.()}
          style={{ flex: 1, padding: '10px', borderRadius: 0, border: '1px solid var(--danger)', background: 'transparent', cursor: 'pointer', fontSize: '13px', color: 'var(--danger)', minWidth: '70px' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--danger)'; e.currentTarget.style.color = '#fff' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--danger)' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Trash2 size={15} /> {kb.clear}</span>
        </button>
      </div>

      {/* Legend */}
      <div style={{
        marginTop: '10px', padding: '8px 12px', borderRadius: 0,
        background: darkMode ? 'var(--accent-tint)' : 'var(--accent-tint)', fontSize: '12px',
        color: darkMode ? 'var(--mute)' : 'var(--mute)', display: 'flex', alignItems: 'flex-start', gap: '8px',
      }}>
        <Info size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
        <span>
          {mode === 'qwerty' ? kb.lq
            : activeTab === 0 ? kb.l0
            : activeTab === 1 ? kb.l1
            : kb.l3}
        </span>
      </div>
    </div>
  )
}
