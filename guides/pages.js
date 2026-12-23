import { games } from './games.js'

const origin = 'https://savedrop.ru'
const homeLastmod = '2026-12-23'
const guideListTitle = 'Инструкции по играм'
const path = game => `/guides/${game.slug}/`
const cover = game => `/assets/games/${game.id}.webp`
const dimensions = game => game.id === 'fortnite' ? 'width="246" height="369"'
  : game.id === 'finals' ? 'width="300" height="399"' : 'width="496" height="660"'

function pageMetadata(game) {
  const url = origin + (game ? path(game) : '/')
  const title = game ? `${game.title} | SaveDrop` : 'SaveDrop — перенос настроек игр между компьютерами'
  const description = game ? game.description
    : 'Программа для Windows сохраняет настройки управления, прицела и графики. На другом ПК их можно загрузить из ZIP-архива или по коду.'
  const image = game ? cover(game) : '/assets/save-1.3.2.webp'
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'SaveDrop', url: origin + '/' }
  const structuredData = game ? {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: guideListTitle, item: site.url + '#guide-list' },
      { '@type': 'ListItem', position: 2, name: game.name, item: url }
    ]
  } : site
  return `<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:site_name" content="${site.name}">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${game ? 'article' : 'website'}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${origin}${image}">
  <script type="application/ld+json">${JSON.stringify(structuredData)}</script>`
}

function directory(current) {
  const links = `<section class="guide-index" aria-labelledby="guide-list" data-nosnippet>
    <h2 id="guide-list">${guideListTitle}</h2>
    <ul>${games.map(game => `<li><a href="${path(game)}"${game === current ? ' aria-current="page"' : ''}>${game.name}</a></li>`).join('\n')}</ul>
  </section>`
  // На главной индексируется весь каталог. В инструкциях это сквозная навигация.
  return current ? `<!--noindex-->${links}<!--/noindex-->` : links
}

function guideBody(game, download) {
  const name = game.short || game.name
  const graphics = game.graphics || 'По умолчанию разрешение экрана и качество графики на втором ПК останутся прежними. Чтобы перенести их из копии, сними флажок «Оставить графику этого ПК»'
  const steps = [
    ['Подготовь игру', game.prepare],
    ['Сохрани настройки на первом ПК', `В SaveDrop на вкладке «Сохранить» выбери ${game.name}. Для переноса через флешку нажми «Сохранить архив» и запиши на неё ZIP. Для переноса по коду нажми «Сохранить в облако» и придумай отдельный код длиной от 8 до 64 символов. Никому его не сообщай`],
    ['Открой копию на другом ПК', `Запусти ${name} хотя бы один раз и закрой игру. В SaveDrop открой вкладку «Загрузить». Введи код и нажми «Загрузить» или выбери «Загрузить из архива» и открой ZIP. Отметь ${game.name} в списке игр`],
    ['Проверь настройки графики', `${graphics}. Нажми «Применить настройки»`],
    ['Проверь результат в игре', game.verify]
  ]
  const faq = [
    ...game.faq,
    [`Что делать, если SaveDrop не видит ${name}?`, 'Запусти игру под своей учётной записью Windows, сохрани настройки и выйди из игры. Нажми «Обновить» в SaveDrop. Проверь, что игра создала файлы в папке, указанной выше'],
    ['Как вернуть прежние настройки после игры?', 'Закрой игру до выхода из сеанса Windows. В SaveDrop открой вкладку «Загрузить». Если видишь список игр из копии, нажми «Другая копия». Выбери «Вернуть прежние настройки», проверь список и нажми «Восстановить». Изменения в этих файлах после последнего переноса будут потеряны']
  ]
  return `<main class="game-guide">
    <div class="opening">
      <div class="sky" aria-hidden="true"><div class="still"></div></div>
      <section class="guide-hero wrap" aria-labelledby="headline">
        <div class="guide-intro">
          <a class="home-link" href="/"><span aria-hidden="true">←</span> На главную</a>
          <h1 id="headline">Как перенести настройки <span>${name}</span></h1>
          <p>${game.lead}</p>
          <div class="actions" data-nosnippet>
            ${download}
            <a class="guide-jump" href="#steps">К инструкции <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div class="guide-art" aria-hidden="true">
          <div class="frame"><img src="${cover(game)}" alt="" ${dimensions(game)} fetchpriority="high"></div>
          <img class="floating-w" src="/assets/w.webp" alt="">
          <img class="floating-aim" src="/assets/aim-lime.webp" alt="">
        </div>
      </section>
    </div>
    <section class="guide-row wrap" id="steps">
      <h2>Перенос <span>по шагам</span></h2>
      <ol class="guide-steps">${steps.map(([heading, copy]) =>
        `<li><h3>${heading}</h3><p>${copy}</p></li>`).join('\n')}</ol>
    </section>
    <section class="guide-row wrap" id="files">
      <h2>Где лежат <span>настройки</span></h2>
      <div class="file-list">
        <p>Путь к папке с настройками ${name} в Windows</p>
        <pre><code>${game.folder}</code></pre>
        ${game.folderNote ? `<p class="folder-note">${game.folderNote}</p>` : ''}
        <dl>${game.files.map(([file, info]) =>
          `<div><dt><code>${file}</code></dt><dd>${info}</dd></div>`).join('\n')}</dl>
      </div>
    </section>
    <section class="guide-row wrap" id="faq">
      <h2>Частые <span>вопросы</span></h2>
      <div class="answers">${faq.map(([question, answer]) =>
        `<details><summary>${question}</summary><p>${answer}</p></details>`).join('\n')}</div>
    </section>
  </main>`
}

export function renderPage(template, game) {
  const html = template
    .replace('<!-- page-metadata -->', pageMetadata(game))
    .replace('<!-- game-guides -->', directory(game))
  if (!game) {
    return html.replace('<!-- game-posters -->', games.map(item => `<figure>
      <a class="game-cover" href="${path(item)}" target="_blank" rel="noopener noreferrer"
        aria-label="Настройки ${item.name} в новой вкладке">
        <img src="${cover(item)}" alt="${item.name}" ${dimensions(item)} loading="lazy">
      </a>
      <figcaption>${item.name}</figcaption>
    </figure>`).join('\n'))
  }

  // Reuse the landing page's navigation, release link, legal dialog and footer.
  const download = html.match(/<span class="download-slot">.*?<\/span>/)[0]
  return html
    .replaceAll('class="brand" href="#top"', 'class="brand" href="/"')
    .replace(/<nav id="navigation"[^>]*>[\s\S]*?<\/nav>/, `<nav id="navigation" aria-label="Разделы инструкции">
      <a href="#steps">Перенос по шагам</a>
      <a href="#files">Файлы настроек</a>
      <a href="#faq">Вопросы</a>
    </nav>`)
    .replace(/<main>[\s\S]*?<\/main>/, guideBody(game, download))
}

// Vite supplies the final script and stylesheet URLs in the transformed HTML.
// Emit a complete document for every URL, including for visitors without JS.
export function gamePages(typograf) {
  let template
  return {
    name: 'savedrop-guides',
    enforce: 'post',
    transformIndexHtml(html, context) {
      if (context.bundle) template = html
      const route = (context.originalUrl || context.path).split('?')[0].replace(/index\.html$/, '')
      const current = games.find(game => path(game) === route)
      return typograf.execute(renderPage(html, current))
    },
    generateBundle: {
      order: 'post',
      handler() {
        for (const game of games) {
          this.emitFile({
            type: 'asset', fileName: path(game).slice(1) + 'index.html',
            source: typograf.execute(renderPage(template, game))
          })
        }
        const urls = games.map(game => {
          const date = game.lastmod ? `<lastmod>${game.lastmod}</lastmod>` : ''
          return `  <url><loc>${origin}${path(game)}</loc>${date}</url>`
        })
        this.emitFile({
          type: 'asset', fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc><lastmod>${homeLastmod}</lastmod></url>
${urls.join('\n')}
</urlset>`
        })
      }
    }
  }
}
