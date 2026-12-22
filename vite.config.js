import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import Typograf from 'typograf'

// Keep technical strings (Windows 11 x64, versions) intact. Use the Russian
// short-word list so abbreviations like ПК can end a line.
const tp = new Typograf({
  locale: 'ru',
  disableRule: ['common/number/times', 'common/number/fraction', 'ru/number/comma', 'common/nbsp/afterShortWord'],
  enableRule: ['common/html/processingAttrs']
})
tp.setSetting('common/html/processingAttrs', 'attrs', ['title', 'alt', 'placeholder', 'aria-label'])

const typography = {
  name: 'savedrop-typography',
  enforce: 'post',
  transformIndexHtml: html => tp.execute(html),
  // Vite has already converted JSX text to string literals. Process those
  // at build time, without shipping Typograf or touching the live DOM.
  transform(code, id) {
    if (!id.endsWith('.jsx') || id.includes('/node_modules/')) return
    const edits = []
    function visit(node) {
      if (!node || typeof node !== 'object') return
      if (node.type === 'Literal' && typeof node.value === 'string' && /[а-яё]/i.test(node.value)) {
        const text = tp.execute(node.value)
        if (text !== node.value) edits.push({start: node.start, end: node.end, text})
        return
      }
      Object.values(node).forEach(visit)
    }
    visit(this.parse(code))
    if (!edits.length) return
    for (const {start, end, text} of edits.sort((a, b) => b.start - a.start)) {
      code = code.slice(0, start) + JSON.stringify(text) + code.slice(end)
    }
    return {code, map: null}
  }
}

export default defineConfig({
  plugins: [tailwindcss(), typography],
  esbuild: { jsx: 'automatic' },
})
