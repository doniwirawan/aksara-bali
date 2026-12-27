// Dynamic XML sitemap — accessible at /sitemap.xml
// Includes hreflang alternates for id/en bilingual support

import { query } from '../utils/db'

const BASE_URL = 'https://aksarabali.org'

// Posts that live only in the hardcoded fallback in pages/blog/[slug].jsx,
// i.e. have no row in the database — keep them listed so they stay indexed.
const LEGACY_BLOG_POSTS = [
  { slug: 'upaya-pelestarian-aksara-bali-digital', date: '2026-02-15', priority: '0.7' },
]

async function fetchBlogPosts() {
  try {
    const data = await query('SELECT slug, updated_at, created_at FROM blog_posts WHERE published = 1')

    const posts = data.map(p => ({
      slug: p.slug,
      date: (p.updated_at || p.created_at || '').split('T')[0],
      priority: '0.7',
    }))
    return [...posts, ...LEGACY_BLOG_POSTS]
  } catch {
    return LEGACY_BLOG_POSTS
  }
}

function generateSitemap(BLOG_POSTS) {
  const staticPages = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    { url: '/practice/', priority: '0.9', changefreq: 'weekly' },
    { url: '/download/', priority: '0.8', changefreq: 'weekly' },
    { url: '/translate/', priority: '0.9', changefreq: 'weekly' },
    { url: '/aksara/', priority: '0.9', changefreq: 'monthly' },
    { url: '/contribute/', priority: '0.7', changefreq: 'daily' },
    { url: '/ai/', priority: '0.7', changefreq: 'monthly' },
    { url: '/developers/', priority: '0.6', changefreq: 'monthly' },
    { url: '/blog/', priority: '0.9', changefreq: 'weekly' },
    { url: '/faq/', priority: '0.8', changefreq: 'monthly' },
  ]

  const blogPages = BLOG_POSTS.map(p => ({
    url: `/blog/${p.slug}/`,
    priority: p.priority,
    changefreq: 'monthly',
    lastmod: p.date,
  }))

  const allPages = [...staticPages, ...blogPages]

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${allPages.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>${page.lastmod ? `
    <lastmod>${page.lastmod}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
    <xhtml:link rel="alternate" hreflang="id" href="${BASE_URL}${page.url}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${BASE_URL}${page.url}?lang=en"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${page.url}"/>
  </url>`).join('\n')}
</urlset>`
}

export async function getServerSideProps({ res }) {
  const sitemap = generateSitemap(await fetchBlogPosts())
  res.setHeader('Content-Type', 'text/xml')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate')
  res.write(sitemap)
  res.end()
  return { props: {} }
}

export default function Sitemap() {
  return null
}
