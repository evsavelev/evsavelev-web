const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../dist');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const must = (condition, message) => {
  if (!condition) {
    console.error('PRODUCTION QA FAILED:', message);
    process.exitCode = 1;
  }
};

const home = read('index.html');
const projects = read('projects/index.html');
const robots = read('robots.txt');
const sitemap = read('sitemap.xml');
const notFound = read('404.html');


// 2GIS review: authentic source, unchanged featured projects, both navigations and CTA destinations.
const reviewUrl = 'https://2gis.ru/nizhnevartovsk/firm/70000001118870070/tab/reviews';
must(home.includes('class="editorial-grid"'), 'featured real project thumbnails preserved');
must(home.includes('id="reviews"'), 'reviews section');
must(home.indexOf('id="projects"') < home.indexOf('id="reviews"') &&
  home.indexOf('id="reviews"') < home.indexOf('id="process"'), 'reviews immediately after featured projects');
must(home.includes('Андрей Савельев') && home.includes('Биток-консалтинг'), 'verified author and client project');
must(home.includes('Результатом очень доволен!'), 'real verified review excerpt');
must(home.includes('class="review-stars" role="img" aria-label="Оценка 5 из 5 звёзд"'), 'accessible 5-star review');
must(home.includes('Читать отзывы на 2ГИС') && home.includes('Оставить отзыв'), 'both review CTAs');
must(home.split(reviewUrl).length - 1 === 2, 'both review CTAs lead to the public 2GIS reviews page');
must(home.includes('<a href="#reviews">Отзывы</a>') &&
  home.includes('<a href="#reviews">Отзывы <span>↗</span></a>'), 'home desktop/mobile review navigation');
must(projects.includes('<a href="../#reviews">Отзывы</a>') &&
  projects.includes('<a href="../#reviews">Отзывы <span>↗</span></a>'), 'projects desktop/mobile review navigation');

must(home.includes('<link rel="canonical" href="https://evsavelev.ru/">'), 'home canonical');
must(home.includes('<meta property="og:url" content="https://evsavelev.ru/">'), 'home og:url');
must(home.includes('https://evsavelev.ru/assets/brand/social-preview.jpg'), 'home og:image');
must(home.includes('"@id":"https://evsavelev.ru/#person"'), 'Schema.org person id');
must(home.includes('"url":"https://evsavelev.ru/"'), 'Schema.org person url');

must(projects.includes('<link rel="canonical" href="https://evsavelev.ru/projects/">'), 'projects canonical');
must(projects.includes('<meta property="og:url" content="https://evsavelev.ru/projects/">'), 'projects og:url');
must(projects.includes('https://evsavelev.ru/assets/brand/social-preview.jpg'), 'projects og:image');
const stylesVersion = home.match(/href="styles\.css\?v=([\d-]+)"/)?.[1];
const appVersion = home.match(/src="app\.js\?v=([\d-]+)"/)?.[1];
must(stylesVersion && projects.includes(`../styles.css?v=${stylesVersion}`), 'shared CSS cache bust');
must(appVersion && projects.includes(`../app.js?v=${appVersion}`), 'shared app JS cache bust');
must(/src="request\.js\?v=[\d-]+"/.test(home), 'home request JS cache bust');
must(home.includes('kinder-party-dom-nizhnevartovsk-720.webp?v=20260925-6'), 'Kinder Party thumbnail cache bust');
must(home.includes('loading="eager"'), 'eager portfolio image loading present');

for (const [name, html] of [['home', home], ['projects', projects]]) {
  must(html.includes("mc.yandex.ru/metrika/tag.js?id=113000419"), name + ' Yandex Metrika loader');
  must(html.includes("ym(113000419, 'init'"), name + ' Yandex Metrika init');
  must(html.includes('mc.yandex.ru/watch/113000419'), name + ' Yandex Metrika noscript');
  must(!html.includes('evsavelev.github.io/evsavelev-web'), name + ' has no old GitHub Pages production URL');
  must(!html.includes('name="robots" content="noindex'), name + ' is indexable in production');
  must(!html.includes('<!-- ANALYTICS_HEAD -->'), name + ' analytics placeholder resolved');
  must(!html.includes('<!-- ANALYTICS_BODY -->'), name + ' analytics body placeholder resolved');
}

const expectedCatalog = [
  ['business-card', 'Сайт-визитка', 'от 17 500 ₽'],
  ['landing', 'Разработка современного продающего лендинга', 'от 25 000 ₽'],
  ['corporate', 'Корпоративный сайт', 'от 50 000 ₽'],
  ['catalog', 'Сайт-каталог', 'от 65 000 ₽'],
  ['custom-project', 'Индивидуальный проект', 'от 80 000 ₽'],
  ['bug-fixes', 'Исправление ошибок на сайте', 'от 2 000 ₽'],
  ['support', 'Техническая поддержка сайта', 'от 3 000 ₽'],
  ['site-improvements', 'Доработка существующего сайта', 'от 3 000 ₽'],
  ['redesign', 'Редизайн сайта', 'от 15 000 ₽'],
  ['basic-seo', 'Базовая SEO-оптимизация', 'от 5 000 ₽'],
  ['telegram-bot', 'Чат-бот для Telegram', 'от 10 000 ₽'],
  ['hosting-migration', 'Перенос сайта на другой хостинг', 'от 3 000 ₽']
];
const priceItems = [...home.matchAll(/<article class="price-item"[^>]*>[\s\S]*?<\/article>/g)].map(([html]) => html);
must(priceItems.length === expectedCatalog.length, 'exactly 12 paid services');
must((home.match(/<section class="price-group"/g) || []).length === 6, 'six named service categories');
must((home.match(/<h1[\s>]/g) || []).length === 1, 'one home H1');
for (const [index, [id, name, price]] of expectedCatalog.entries()) {
  const card = priceItems[index] || '';
  must(card.includes(`id="service-${id}"`) && card.includes(`>${name}</h4>`) &&
    card.includes(`class="price-value">${price}</p>`) && card.includes(`data-service="${id}"`), `card and price for ${id}`);
  must(home.includes(`<option value="${id}" data-name="${name}">${name} — ${price}</option>`), `form option for ${id}`);
}
must(home.includes('<option value="demo" data-name="Бесплатное демо">Бесплатное демо — 0 ₽</option>'), 'free demo in form');
must(!/(?:скидк[аиу] 50|[−-]50%|31 декабря 2026|31\.12\.2026|от (30|35|60|100|130|160) 000 ₽|price-old)/iu.test(home), 'no expired promotion or obsolete prices');

must(robots.includes('User-agent: *'), 'robots user agent');
must(robots.includes('Allow: /'), 'robots allow');
must(robots.includes('Sitemap: https://evsavelev.ru/sitemap.xml'), 'robots sitemap');
must(sitemap.includes('<loc>https://evsavelev.ru/</loc>'), 'sitemap home');
must(sitemap.includes('<loc>https://evsavelev.ru/projects/</loc>'), 'sitemap projects');
must(!sitemap.includes('github.io'), 'sitemap has no GitHub Pages URL');
must(notFound.includes('href="/"'), '404 returns to production root');
for (const asset of ['logo.webp', 'favicon.png', 'apple-touch-icon.png', 'social-preview.jpg']) {
  must(fs.existsSync(path.join(root, 'assets', 'brand', asset)), `brand asset exists: ${asset}`);
}
for (const [name, html] of [['home', home], ['projects', projects], ['404', notFound]]) {
  must(html.includes('assets/brand/logo.webp'), `${name} brand logo`);
  must(html.includes('assets/brand/favicon.png'), `${name} brand favicon`);
  must(html.includes('assets/brand/apple-touch-icon.png'), `${name} Apple touch icon`);
  must(!html.includes('brand-monogram'), `${name} obsolete monogram removed`);
}
must(home.includes('id="hero-title" class="hero-title">Создание сайтов<br><em>для бизнеса</em>'), 'concise home title');
must(home.includes('class="hero-preview" href="projects/#case-bitok-consulting"'), 'front-page preview links to the project case');

const caseOrder = html => Array.from(html.matchAll(/<article\b[^>]*\bid="case-([^"]+)"/g), match => match[1]);
const [homeOrder, archiveOrder] = [caseOrder(home), caseOrder(projects)];
for (const [label, order] of [['home', homeOrder], ['archive', archiveOrder]]) {
  must(order[0] === 'bitok-consulting' && order[1] === 'international-business-settlements', label + ' has the requested first two cases');
}
must(!homeOrder.includes('tehnologiya-nizhnevartovsk'), 'Tekhnologiya is not featured on the homepage');
must(archiveOrder.at(-1) === 'tehnologiya-nizhnevartovsk' && archiveOrder.filter(slug => slug === 'tehnologiya-nizhnevartovsk').length === 1, 'Tekhnologiya appears once, last in the archive');

for (const token of ['<!-- HOME_PROJECTS -->','<!-- PRICING -->','<!-- SERVICE_OPTIONS -->','<!-- ALL_PROJECTS -->','{{PAGE_VERSION}}', '<!-- HERO_PROJECT -->','{{DEMO_PRICE}}']) {
  must(!home.includes(token) && !projects.includes(token), 'build placeholder resolved: ' + token);
}

if (!process.exitCode) console.log('Production package QA: OK');

const localPage = read('sozdanie-sajtov-nizhnevartovsk/index.html');
must(sitemap.includes('<loc>https://evsavelev.ru/sozdanie-sajtov-nizhnevartovsk/</loc>'), 'sitemap includes local service page');
must(home.includes('href="sozdanie-sajtov-nizhnevartovsk/"'), 'local service page is linked from the homepage');
must(localPage.includes('rel="canonical" href="https://evsavelev.ru/sozdanie-sajtov-nizhnevartovsk/"'), 'local page canonical is set');
must(!localPage.includes('noindex') && !localPage.includes('{{'), 'local production page is indexable with resolved fields');
must(localPage.includes("ym(113000419, 'init'"), 'local page uses the existing Metrika counter');
must(!/<form\b|tel:/i.test(localPage), 'the local page needs no form or call');
for (const host of ['https://t.me/', 'https://max.ru/', 'https://wa.me/']) {
  must(localPage.includes('href="' + host), 'local page contains direct messenger link ' + host);
}


for (const route of ['lending-nizhnevartovsk', 'dorabotka-sajta-nizhnevartovsk']) {
  const page = read(route + '/index.html');
  must(sitemap.includes('<loc>https://evsavelev.ru/' + route + '/</loc>'), route + ' is in sitemap');
  must(page.includes('rel="canonical" href="https://evsavelev.ru/' + route + '/"'), route + ' canonical');
  must(!page.includes('noindex') && !page.includes('{{'), route + ' is indexable with prices resolved');
  must(localPage.includes('../' + route + '/'), route + ' discovered from local page');
  must(page.includes('ev-goals.js') && page.includes('ym(113000419'), route + ' uses click measurement');
}
for (const html of [home, projects, localPage]) must(html.includes('ev-goals.js'), 'click measurement is loaded on all entry points');
must(read('assets/ev-goals.js').includes('ev_messenger_click') && read('assets/ev-goals.js').includes('ev_demo_click'), 'click goals are deployed');

const funnelRoutes = ['sozdanie-sajtov-nizhnevartovsk', 'lending-nizhnevartovsk', 'dorabotka-sajta-nizhnevartovsk', 'korporativnyj-sajt-nizhnevartovsk', 'sajt-katalog-nizhnevartovsk'];
for (const route of funnelRoutes) {
  const page = read(route + '/index.html');
  must(sitemap.includes('<loc>https://evsavelev.ru/' + route + '/</loc>'), route + ' in sitemap');
  must(home.includes('href="' + route + '/"') && projects.includes('href="../' + route + '/"'), route + ' linked from homepage and archive');
  must(page.includes('rel="canonical" href="https://evsavelev.ru/' + route + '/"'), route + ' is canonical');
  must(page.includes('"@type":"BreadcrumbList"') && !page.includes('{{') && !page.includes('noindex'), route + ' is ready for indexing');
  for (const id of ['formats','local-cases','napisat']) must(page.includes('href="#' + id + '"') && page.includes('id="' + id + '"'), route + ' has a working section link: ' + id);
  for (const [url, label] of [['https://t.me/','Telegram'],['https://max.ru/','MAX'],['https://wa.me/','WhatsApp']]) must(page.includes('href="' + url) && page.includes(label), route + ' direct channel: ' + label);
  for (const other of funnelRoutes.filter(x=>x!==route)) must(page.includes('href="../' + other + '/"'), route + ' related to ' + other);
}
