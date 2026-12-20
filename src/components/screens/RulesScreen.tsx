import { useMemo } from 'react'
import rulesMarkdown from '../../../rules.md?raw'

interface Props {
  onBack: () => void
}

const renderMarkdown = (md: string) => {
  const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')

  const lines = md.split('\n')
  let html = ''
  let inList = false
  let tableRows: string[] = []

  const closeList = () => {
    if (inList) {
      html += '</ul>'
      inList = false
    }
  }

  const renderTable = (rows: string[]) => {
    if (rows.length < 2) return
    const isHeaderSeparator = (row: string) => row.trim().match(/^\|[\s\-\|:]+\|$/)
    let hasHeader = rows.length > 1 && isHeaderSeparator(rows[1])
    let tableHtml = '<table class="rules-table">'
    if (hasHeader) {
      tableHtml += '<thead><tr>'
      const cells = rows[0].split('|').slice(1, -1).map(c => c.trim())
      cells.forEach(cell => tableHtml += `<th>${inline(cell)}</th>`)
      tableHtml += '</tr></thead><tbody>'
      for (let i = 2; i < rows.length; i++) {
        tableHtml += '<tr>'
        const cells = rows[i].split('|').slice(1, -1).map(c => c.trim())
        cells.forEach(cell => tableHtml += `<td>${inline(cell)}</td>`)
        tableHtml += '</tr>'
      }
      tableHtml += '</tbody>'
    } else {
      tableHtml += '<tbody>'
      rows.forEach(row => {
        tableHtml += '<tr>'
        const cells = row.split('|').slice(1, -1).map(c => c.trim())
        cells.forEach(cell => tableHtml += `<td>${inline(cell)}</td>`)
        tableHtml += '</tr>'
      })
      tableHtml += '</tbody>'
    }
    tableHtml += '</table>'
    html += `<div class="rules-table-wrapper">${tableHtml}</div>`
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      closeList()
      if (tableRows.length > 0) {
        renderTable(tableRows)
        tableRows = []
      } else {
        html += '<p class="rules-para"></p>'
      }
      continue
    }

    if (line.trim().startsWith('|')) {
      closeList()
      tableRows.push(line)
      continue
    } else {
      if (tableRows.length > 0) {
        renderTable(tableRows)
        tableRows = []
      }
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
    if (headingMatch) {
      closeList()
      const level = Math.min(6, headingMatch[1].length)
      html += `<h${level} class="rules-h${level}">${inline(headingMatch[2])}</h${level}>`
      continue
    }

    const listMatch = line.match(/^[-*+]\s+(.*)$/)
    if (listMatch) {
      if (!inList) {
        inList = true
        html += '<ul class="rules-list">'
      }
      html += `<li class="rules-li">${inline(listMatch[1])}</li>`
      continue
    }

    closeList()
    html += `<p class="rules-para">${inline(line)}</p>`
  }

  closeList()
  if (tableRows.length > 0) {
    renderTable(tableRows)
  }
  return html
}

export default function RulesScreen({ onBack }: Props) {
  const rulesHtml = useMemo(() => renderMarkdown(rulesMarkdown), [])

  return (
    <div className="screen rules-screen">
      <header className="screen-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>Règles du jeu</h2>
      </header>

      <main className="rules-main">
        <div className="rules-content" dangerouslySetInnerHTML={{ __html: rulesHtml }} />
      </main>
    </div>
  )
}