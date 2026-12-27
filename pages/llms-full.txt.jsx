// /llms-full.txt: the site's reference text in one file for language models.
// The short index is public/llms.txt.
import { query } from '../utils/db'
import {
  ANGKA, ARDHASWARA, CHART_TEXT, DINGDONG, GANTUNGAN, PANGANGGE, SASAK, SWALALITA, SWARA, TENGENAN, WIKI, WRESASTRA,
} from '../utils/aksaraChart'

const BASE = 'https://aksarabali.org'
const rows = (items) => items.map(cells => `- ${cells.join(' | ')}`).join('\n')

function chart() {
  const t = CHART_TEXT.id
  const body = {
    wresastra: rows(WRESASTRA), swalalita: rows(SWALALITA), swara: rows(SWARA), pangangge: rows(PANGANGGE),
    tengenan: rows(TENGENAN), ardhaswara: rows(ARDHASWARA), gantungan: rows(GANTUNGAN), angka: rows(ANGKA),
    tanda: rows(t.marks), ejaan: rows(t.rules), singkatan: rows(t.abbr), modre: rows(t.modre), asing: rows(t.foreign),
    sasak: rows(SASAK), dingdong: rows(DINGDONG), sejarah: t.history,
  }
  return Object.entries(t.sections)
    .map(([id, [title, intro]]) => [`### ${title}`, intro, body[id]].filter(Boolean).join('\n\n')).join('\n\n')
}

export async function getServerSideProps({ res }) {
  const [posts, faq] = await Promise.all([
    query('SELECT slug, title, excerpt, content FROM blog_posts WHERE published = 1 ORDER BY created_at DESC'),
    query('SELECT question, answer FROM faq_items WHERE published = 1 ORDER BY sort_order'),
  ]).catch((err) => { console.error('llms-full error:', err.message); res.statusCode = 503; return [[], []] })

  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  if (res.statusCode === 200) res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate')
  res.end([
    '# Aksara Bali: full text',
    `> Free Latin to Balinese script converter, Balinese dictionary and learning site. Index: ${BASE}/llms.txt`,
    `## Daftar aksara Bali\n\nURL: ${BASE}/aksara/\nSource: ${WIKI} (Wikipedia contributors, CC BY-SA 4.0)`,
    chart(),
    faq.length ? `## FAQ\n\nURL: ${BASE}/faq/` : '',
    ...faq.map(f => `### ${f.question}\n\n${f.answer}`),
    posts.length ? '## Artikel' : '',
    ...posts.map(p => `# ${p.title}\n\nURL: ${BASE}/blog/${p.slug}/\n\n${p.excerpt || ''}\n\n${p.content || ''}`),
  ].filter(Boolean).join('\n\n') + '\n')
  return { props: {} }
}

export default function LlmsFull() {
  return null
}
