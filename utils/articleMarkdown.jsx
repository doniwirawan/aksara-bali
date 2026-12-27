// Footnotes: "[^1]" in the text, "[^1]: note" lines anywhere (by convention at
// the end). Markers become superscript links; the notes render after the body.
const FOOTNOTE_DEF = /^\[\^(\w+)\]:\s?(.*)$/

export function splitFootnotes(content) {
  const notes = []
  const body = content.split('\n').filter(line => {
    const m = line.match(FOOTNOTE_DEF)
    if (m) notes.push({ id: m[1], text: m[2] })
    return !m
  }).join('\n')
  return { body, notes }
}

export function inline(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background:var(--surface-2);padding:1px 5px;border-radius:3px;font-size:0.9em">$1</code>')
    .replace(/\[\^(\w+)\]/g, '<sup class="fn-ref"><a href="#fn-$1" id="fnref-$1">$1</a></sup>')
}

export function renderMarkdown(content) {
  // Simple markdown renderer
  const lines = content.split('\n')
  const elements = []
  let i = 0
  let tableBuffer = []

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('## ')) {
      elements.push(<h2 key={i} style={{ fontSize: '20px', fontWeight: '700', margin: '28px 0 12px', lineHeight: 1.3 }}>{line.slice(3)}</h2>)
    } else if (line.startsWith('### ')) {
      elements.push(<h3 key={i} style={{ fontSize: '16px', fontWeight: '600', margin: '20px 0 8px' }}>{line.slice(4)}</h3>)
    } else if (line.startsWith('**') && line.endsWith('**')) {
      elements.push(<p key={i} style={{ margin: '8px 0', fontWeight: '600' }}>{line.slice(2, -2)}</p>)
    } else if (line.startsWith('- ') || line.startsWith('1. ') || line.match(/^\d+\. /)) {
      const isOrdered = line.match(/^\d+\. /)
      const text = line.replace(/^[-\d]+\.? /, '')
      elements.push(
        <li key={i} style={{ margin: '4px 0', lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{
            __html: inline(text)
          }}
        />
      )
    } else if (line.startsWith('|')) {
      tableBuffer.push(line)
      // Check if next line is also a table line
      if (!lines[i + 1]?.startsWith('|')) {
        // Render table
        const rows = tableBuffer.filter(r => !r.match(/^\|[-| ]+\|$/))
        elements.push(
          <div key={i} style={{ overflowX: 'auto', margin: '16px 0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <tbody>
                {rows.map((row, ri) => {
                  const cells = row.split('|').filter(c => c.trim())
                  const Tag = ri === 0 ? 'th' : 'td'
                  return (
                    <tr key={ri}>
                      {cells.map((cell, ci) => (
                        <Tag key={ci} style={{
                          padding: '8px 12px', border: '1px solid var(--line)',
                          background: ri === 0 ? 'var(--accent-tint)' : 'transparent',
                          // The header fill is a themed token, so its text follows the theme too.
                          color: ri === 0 ? 'var(--ink)' : 'inherit',
                          fontWeight: ri === 0 ? '600' : 'normal',
                          textAlign: 'left',
                        }}>
                          {cell.trim()}
                        </Tag>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
        tableBuffer = []
      }
    } else if (line.trim() === '') {
      // Skip empty lines
    } else {
      elements.push(
        <p key={i} style={{ margin: '10px 0', lineHeight: 1.7 }}
          dangerouslySetInnerHTML={{
            __html: inline(line)
          }}
        />
      )
    }
    i++
  }

  return elements
}
