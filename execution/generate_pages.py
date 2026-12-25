#!/usr/bin/env python3
"""
Builds the subpages of Parkett Heidt in the layout of the home page.

- Service pages (leistungen/*.html) and the overview (leistungen.html) get their
  <main> from execution/page_data.json.
- Every subpage gets the header and the phone bar of index.html, so the home
  page stays the single source for both.

Run: python3 execution/generate_pages.py
"""
import json
import os
import re

import seo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEISTUNGEN_DIR = os.path.join(ROOT, 'leistungen')
DATA_FILE = os.path.join(ROOT, 'execution', 'page_data.json')
TOP_PAGES = ['leistungen.html', 'ueber-uns.html', 'referenzen.html', 'kontakt.html', 'impressum.html', 'konfigurator.html', 'parkett-oberflaechen.html']

ARROW = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
CHECK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'
GROUP_TITLES = {
    'Hauptleistungen - Verlegung': ('Verlegen', 'Neue Böden, fachgerecht verlegt'),
    'Weitere Leistungen': ('Aufbereiten und mehr', 'Schleifen, Aufbereiten und weitere Arbeiten'),
    'Exklusivleistungen': ('Besonderes', 'Treppen, Massivholzdielen und Sonderlösungen'),
}


def read(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()


def write(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)


def quote_band(title, text, arbeiten=None, label='Angebot anfordern'):
    href = '/konfigurator.html' + (f'?arbeiten={arbeiten}' if arbeiten else '')
    return f'''      <section class="hv-quote hv-dark">
        <div class="hv-wrap hv-section">
          <div class="hv-quote__text">
            <p class="hv-eyebrow">Angebot anfordern</p>
            <h2>{title}</h2>
            <p class="hv-lead">{text}</p>
          </div>
          <div class="hv-choices">
            <a class="hv-choice" href="{href}">{label} {ARROW}</a>
            <button class="hv-choice" type="button" data-wa-open>Foto per WhatsApp schicken {ARROW}</button>
            <a class="hv-choice" href="tel:+4917673553961">Anrufen: 0176 73553961 {ARROW}</a>
          </div>
        </div>
      </section>'''


def tile(href, page):
    return f'''          <a class="hv-tile" href="/leistungen/{href}">
            <img src="{page["image"]}" alt="{page["title"]}" width="640" height="640" loading="lazy">
            <span class="hv-tile__text">
              <span class="hv-tile__title">{page["title"]}</span>
              <span class="hv-tile__desc">{page["short"]}</span>
              <span class="hv-tile__more">Mehr erfahren {ARROW}</span>
            </span>
          </a>'''


def table_html(table):
    if not table:
        return ''
    head = ''.join(f'<th scope="col">{c}</th>' for c in table['columns'])
    rows = []
    for row in table['rows']:
        cells = []
        for cell in row:
            if isinstance(cell, dict):
                cells.append(f'<td class="{cell.get("cls", "")}">{cell["val"]}</td>')
            else:
                cells.append(f'<td>{cell}</td>')
        rows.append(f'                <tr>{"".join(cells)}</tr>')
    nl = '\n'
    return f'''
      <section class="hv-wrap hv-section hv-section--flush">
        <div class="hv-head"><div><p class="hv-eyebrow">Im Vergleich</p><h2>{table.get("title", "Vergleich")}</h2></div></div>
        <div class="sp-table-wrap">
          <table class="sp-table">
            <thead><tr>{head}</tr></thead>
            <tbody>
{nl.join(rows)}
            </tbody>
          </table>
        </div>
      </section>
'''


def service_main(href, page, pages):
    arbeiten = page.get('arbeiten', 'beratung')
    note = ''
    if page.get('info_box'):
        note = f'''
          <aside class="sp-note">
            <p class="hv-eyebrow">Gut zu wissen</p>
            <p>{page["info_box"]}</p>
          </aside>'''
    intro2 = f'\n            <p>{page["intro2"]}</p>' if page.get('intro2') else ''
    benefits = '\n'.join(
        f'            <div class="sp-benefit"><span class="sp-benefit__icon">{CHECK}</span><h3>{b["title"]}</h3><p>{b["text"]}</p></div>'
        for b in page['benefits'])
    steps = '\n'.join(
        f'          <div class="hv-step"><div class="hv-step__num" aria-hidden="true">{i}</div><h3>{s["title"]}</h3><p>{s["text"]}</p></div>'
        for i, s in enumerate(page['process'], 1))
    faqs = '\n'.join(
        f'            <details><summary>{f["q"]}</summary><p>{f["a"]}</p></details>'
        for f in page['faqs'])
    same = [k for k, p in pages.items() if p['group'] == page['group']]
    i = same.index(href)
    related = [same[(i + n) % len(same)] for n in (1, 2, 3)]
    tiles = '\n'.join(tile(k, pages[k]) for k in related)
    cols = len(page['process'])

    return f'''    <main id="app">
      <section class="hv-wrap hv-hero sp-hero">
        <div class="hv-hero__text">
          <p class="sp-crumb"><a href="/">Startseite</a><span aria-hidden="true">/</span><a href="/leistungen.html">Leistungen</a><span aria-hidden="true">/</span><span>{page["title"]}</span></p>
          <h1>{page["title"]} <span class="sp-h1-sub">in Haan und Umgebung</span></h1>
          <p class="hv-lead">{page["hero_desc"]}</p>
          <div class="hv-cta">
            <a class="hv-btn" href="/konfigurator.html?arbeiten={arbeiten}">Angebot anfordern</a>
            <a class="hv-btn hv-btn--line" href="/referenzen.html">Unsere Projekte ansehen</a>
          </div>
          <ul class="hv-trust">
            <li>{CHECK}Kostenlose Vor-Ort-Beratung</li>
            <li>{CHECK}Unverbindliches Angebot</li>
            <li>{CHECK}Privat und Gewerbe</li>
          </ul>
        </div>
        <div class="hv-hero__media">
          <img class="hv-hero__photo" src="{page["image"]}" alt="{page["title"]}" width="640" height="640" fetchpriority="high">
        </div>
      </section>

      <section class="hv-wrap hv-section hv-section--flush sp-intro">
          <div class="sp-text">
            <p>{page["intro"]}</p>{intro2}
          </div>{note}
      </section>

      <section class="hv-soft">
        <div class="hv-wrap hv-section">
          <div class="hv-head"><div><p class="hv-eyebrow">Ihre Vorteile</p><h2>{page.get("benefits_title", "Ihre Vorteile")}</h2></div></div>
          <div class="hv-grid sp-benefits">
{benefits}
          </div>
        </div>
      </section>

      <section class="hv-wrap hv-section">
        <div class="hv-head"><div><p class="hv-eyebrow">So arbeiten wir</p><h2>{page.get("process_title", "Unser Ablauf")}</h2></div></div>
        <div class="hv-grid hv-steps sp-steps--{cols}">
{steps}
        </div>
      </section>
{table_html(page.get("table"))}
      <section class="hv-soft">
        <div class="hv-wrap hv-section sp-faq">
          <div class="sp-faq__head">
            <p class="hv-eyebrow">Häufige Fragen</p>
            <h2>Gut zu wissen, bevor es losgeht</h2>
            <p class="hv-lead">Ihre Frage ist nicht dabei? Schreiben Sie uns kurz per WhatsApp.</p>
            <button class="hv-btn hv-photo__btn" type="button" data-wa-open>Frage per WhatsApp stellen</button>
          </div>
          <div class="sp-faq__list">
{faqs}
          </div>
        </div>
      </section>

      <section class="hv-wrap hv-section sp-area">
        <div class="hv-head"><div><p class="hv-eyebrow">Einsatzgebiet</p><h2>{page["title"]} in Haan und Umgebung</h2></div></div>
        <p class="sp-area__text">Unser Betrieb sitzt in Haan. Von dort aus sind wir für Privat- und Gewerbekunden in der ganzen Region unterwegs, zum Beispiel in {", ".join(seo.AREA[1:9])} und {seo.AREA[9]}. Die Beratung bei Ihnen vor Ort ist kostenlos.</p>
        <a class="hv-more" href="/kontakt.html">Kontakt und Anfahrt {ARROW}</a>
      </section>

      <section class="hv-wrap hv-section hv-section--flush">
        <div class="hv-head">
          <h2>Das könnte Sie auch interessieren</h2>
          <a class="hv-more" href="/leistungen.html">Alle Leistungen {ARROW}</a>
        </div>
        <div class="hv-grid hv-tiles">
{tiles}
        </div>
      </section>

{quote_band(page.get("cta_title", "Jetzt kostenlose Beratung anfragen"), page.get("cta_text", "Kontaktieren Sie uns für ein unverbindliches Angebot."), arbeiten)}
    </main>'''


def overview_main(pages):
    groups = []
    for key, (eyebrow, title) in GROUP_TITLES.items():
        cards = '\n'.join(
            f'''          <a class="sp-card" href="/leistungen/{href}">
            <img src="{p["image"]}" alt="" width="640" height="640" loading="lazy">
            <span class="sp-card__body"><strong>{p["title"]}</strong><span>{p["short"]}</span><span class="sp-card__more">Mehr erfahren {ARROW}</span></span>
          </a>''' for href, p in pages.items() if p['group'] == key)
        groups.append(f'''      <section class="hv-wrap hv-section hv-section--flush">
        <div class="hv-head"><div><p class="hv-eyebrow">{eyebrow}</p><h2>{title}</h2></div></div>
        <div class="hv-grid sp-cards">
{cards}
        </div>
      </section>''')
    nl = '\n\n'
    return f'''    <main id="app">
      <section class="hv-wrap sp-top">
        <p class="hv-eyebrow">Unsere Leistungen</p>
        <h1>Alles für Ihren Boden aus einer Hand</h1>
        <p class="hv-lead">Maßgeschneiderte Lösungen für Ihre Böden und Wohnträume. Wählen Sie eine Leistung oder fragen Sie direkt Ihr Angebot an.</p>
        <div class="hv-cta">
          <a class="hv-btn" href="/konfigurator.html">Angebot anfordern</a>
          <a class="hv-btn hv-btn--line" href="/referenzen.html">Unsere Projekte ansehen</a>
        </div>
      </section>

{nl.join(groups)}

{quote_band("Nicht sicher, was Ihr Boden braucht?", "Beschreiben Sie Ihr Vorhaben in wenigen Schritten oder schicken Sie uns ein Foto. Wir melden uns mit einem unverbindlichen Angebot.")}
    </main>'''


def sync_chrome(content, header, bar, with_bar=True):
    """Header, fonts, stylesheets, body class and phone bar as on the home page."""
    content = re.sub(r'<header class="site-header[^"]*">.*?</header>', lambda m: header, content, count=1, flags=re.S)
    content = re.sub(r'<body[^>]*>', '<body class="home-v2 sub">', content, count=1)
    if '/subpage-styles.css' not in content:
        content = content.replace('</head>', '    <link rel="stylesheet" href="/subpage-styles.css">\n  </head>', 1)
    if '/home.css' not in content:
        content = content.replace('</head>', '    <link rel="stylesheet" href="/home.css">\n  </head>', 1)
    content = re.sub(r'\s*<div class="hv-bar">.*?</div>\n', '\n', content, flags=re.S)
    if with_bar:
        content = content.replace('</main>', '</main>\n\n    ' + bar, 1)
    content = re.sub(r"\s*<script>document\.querySelectorAll\('\.faq-question'\).*?</script>", '', content)
    return content


def replace_main(content, new_main):
    return re.sub(r'[ \t]*<main\b[^>]*>.*?</main>', lambda m: new_main, content, count=1, flags=re.S)


def main():
    pages = json.loads(read(DATA_FILE))
    home = read(os.path.join(ROOT, 'index.html'))
    header = re.search(r'<header class="site-header">.*?</header>', home, re.S).group(0)
    bar = re.search(r'<div class="hv-bar">.*?</div>', home, re.S).group(0)

    done = 0
    for href, page in pages.items():
        path = os.path.join(LEISTUNGEN_DIR, href)
        if not os.path.exists(path):
            print(f'  SKIP: {href} not found')
            continue
        content = replace_main(read(path), service_main(href, page, pages))
        content = seo.set_head(content, *seo.service_meta(href, page))
        write(path, sync_chrome(content, header, bar))
        done += 1

    for name in TOP_PAGES:
        path = os.path.join(ROOT, name)
        content = read(path)
        if name == 'leistungen.html':
            content = replace_main(content, overview_main(pages))
        content = seo.set_head(content, *seo.top_meta(name, pages))
        write(path, sync_chrome(content, header, bar, with_bar=(name != 'konfigurator.html')))
        done += 1

    write(os.path.join(ROOT, 'index.html'), seo.set_head(home, *seo.top_meta('index.html', pages)))
    paths = ['index.html'] + [n for n in TOP_PAGES] + ['leistungen/' + h for h in pages]
    write(os.path.join(ROOT, 'public', 'sitemap.xml'), seo.sitemap(paths))
    write(os.path.join(ROOT, 'public', 'robots.txt'), seo.robots())

    print(f'Done: {done} pages updated.')


if __name__ == '__main__':
    main()
