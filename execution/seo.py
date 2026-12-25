"""SEO head, structured data, sitemap and robots for all pages. Used by generate_pages.py.

Only confirmed company facts are used here. No ratings, prices or opening hours.
"""
import json
import re
from datetime import date

SITE_URL = 'https://parkettheidt.de'  # final address of the site; change here if it goes live elsewhere
NAME = 'Parkett Heidt'
PHONE = '+4917673553961'
EMAIL = 'support@parkett-heidt.de'
DEFAULT_IMAGE = '/img/home/raumlange_massivholzdielen.jpg'
AREA = ['Haan', 'Hilden', 'Solingen', 'Erkrath', 'Mettmann', 'Düsseldorf', 'Wuppertal', 'Langenfeld', 'Ratingen',
        'Leverkusen', 'Monheim', 'Remscheid', 'Velbert', 'Wülfrath', 'Heiligenhaus', 'Essen', 'Köln', 'Krefeld',
        'Duisburg', 'Neuss', 'Mülheim an der Ruhr', 'Hagen', 'Ennepetal']
BUSINESS_ID = SITE_URL + '/#betrieb'

TOP = {
    'index.html': ('Parkett schleifen und verlegen in Haan | Parkett Heidt',
                   'Parkett Heidt aus Haan: Parkett schleifen, Böden verlegen und Treppen renovieren für Privat- und Gewerbekunden in Haan und Umgebung. Jetzt Angebot anfordern.'),
    'leistungen.html': ('Parkett, Dielen, Vinyl und Treppen in Haan | Parkett Heidt',
                        'Alle Leistungen von Parkett Heidt in Haan und Umgebung: Parkett verlegen und schleifen, Dielen, Vinyl, Laminat, Treppen und Terrassen. Jetzt Angebot anfordern.'),
    'referenzen.html': ('Referenzen: Parkett- und Bodenprojekte | Parkett Heidt Haan',
                        'Abgeschlossene Projekte von Parkett Heidt für Privat- und Gewerbekunden in Haan und Umgebung. Ähnliches Projekt direkt online anfragen.'),
    'ueber-uns.html': ('Über uns: Parkett- und Bodenleger in Haan | Parkett Heidt',
                       'Parkett Heidt ist Ihr Meisterbetrieb in Haan für das Verlegen und Aufbereiten hochwertiger Böden. Beratung, Planung und Ausführung aus einer Hand.'),
    'kontakt.html': ('Kontakt und Anfahrt | Parkett Heidt in Haan',
                     'Parkett Heidt, Zur alten Gesenkschmiede 8, 42781 Haan. Rufen Sie an unter 0176 73553961, schreiben Sie per WhatsApp oder fordern Sie online Ihr Angebot an.'),
    'konfigurator.html': ('Angebot für Parkett und Boden anfordern | Parkett Heidt Haan',
                          'In wenigen Minuten zum kostenlosen und unverbindlichen Angebot: Beschreiben Sie Ihr Bodenprojekt online. Parkett Heidt, Meisterbetrieb in Haan.'),
    'parkett-oberflaechen.html': ('Parkett: Lack, Öl oder Hartwachs? | Parkett Heidt Haan',
                                  'Lack, Öl oder Hartwachs für Ihr Parkett? Die Unterschiede einfach erklärt, auch 1- und 2-Komponenten-Lack, Loba Invisible und Loba Supra.'),
    'impressum.html': ('Impressum und Datenschutz | Parkett Heidt Haan',
                       'Impressum und Datenschutzerklärung von Parkett Heidt, Zur alten Gesenkschmiede 8, 42781 Haan.'),
}


def esc(text):
    return text.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')


def plain(text):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', text)).replace('&amp;', '&').strip()


def url_for(path):
    return SITE_URL + ('/' if path == 'index.html' else '/' + path)


def business(full=False):
    data = {
        '@type': 'HomeAndConstructionBusiness',
        '@id': BUSINESS_ID,
        'name': NAME,
        'url': SITE_URL + '/',
        'telephone': PHONE,
    }
    if full:
        data.update({
            'email': EMAIL,
            'image': SITE_URL + DEFAULT_IMAGE,
            'description': 'Parkett- und Bodenleger in Haan: Parkett schleifen, Böden verlegen und Treppen renovieren für Privat- und Gewerbekunden.',
            'address': {'@type': 'PostalAddress', 'streetAddress': 'Zur alten Gesenkschmiede 8', 'postalCode': '42781',
                        'addressLocality': 'Haan', 'addressRegion': 'Nordrhein-Westfalen', 'addressCountry': 'DE'},
            'areaServed': [{'@type': 'City', 'name': c} for c in AREA],
            'sameAs': ['https://www.instagram.com/parkettheidt'],
        })
    return data


def crumbs(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': name, 'item': url_for(path)} for i, (name, path) in enumerate(items, 1)]}


def service_meta(href, page):
    title = plain(page['title'])
    seo_title = f'{title} in Haan und Umgebung | {NAME}'
    if len(seo_title) > 60:
        seo_title = f'{title} in Haan | {NAME}'
    desc = plain(page['hero_desc']).rstrip('.') + f'. {NAME}, Meisterbetrieb in Haan.'
    if len(desc) < 125:
        desc += ' Jetzt Angebot anfordern.'
    path = 'leistungen/' + href
    graph = [
        business(),
        {'@type': 'Service', 'name': title, 'serviceType': title, 'description': plain(page['hero_desc']),
         'url': url_for(path), 'provider': {'@id': BUSINESS_ID},
         'areaServed': [{'@type': 'City', 'name': c} for c in AREA[:9]]},
        crumbs([('Startseite', 'index.html'), ('Leistungen', 'leistungen.html'), (title, path)]),
    ]
    if page.get('faqs'):
        graph.append({'@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': plain(f['q']), 'acceptedAnswer': {'@type': 'Answer', 'text': plain(f['a'])}}
            for f in page['faqs']]})
    return path, seo_title, desc, page['image'], graph


def top_meta(name, pages):
    title, desc = TOP[name]
    graph = [business(full=name in ('index.html', 'kontakt.html', 'ueber-uns.html'))]
    if name == 'index.html':
        graph.append({'@type': 'WebSite', '@id': SITE_URL + '/#website', 'url': SITE_URL + '/', 'name': NAME,
                      'inLanguage': 'de', 'publisher': {'@id': BUSINESS_ID}})
    else:
        label = title.split(' | ')[0].split(':')[0]
        graph.append(crumbs([('Startseite', 'index.html'), (label, name)]))
    if name == 'leistungen.html':
        graph.append({'@type': 'ItemList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': plain(p['title']), 'url': url_for('leistungen/' + href)}
            for i, (href, p) in enumerate(pages.items(), 1)]})
    return name, title, desc, DEFAULT_IMAGE, graph


def set_head(content, path, title, desc, image, graph):
    """Replace title, description, canonical, share tags and structured data of one page."""
    for pattern in (r'[ \t]*<title>.*?</title>\n?', r'[ \t]*<meta name="description"[^>]*>\n?',
                    r'[ \t]*<link rel="canonical"[^>]*>\n?', r'[ \t]*<meta (?:property="og:|name="twitter:|name="robots"|name="theme-color")[^>]*>\n?',
                    r'[ \t]*<script type="application/ld\+json">.*?</script>\n?', r'[ \t]*<link rel="icon"[^>]*>\n?',
                    r'[ \t]*<!-- Google Fonts -->\n?', r'[ \t]*<link rel="preconnect"[^>]*>\n?',
                    r'[ \t]*<link href="https://fonts\.googleapis\.com[^>]*>\n?'):
        content = re.sub(pattern, '', content, flags=re.S)
    url = url_for(path)
    img = image if image.startswith('http') else SITE_URL + image
    ld = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, separators=(',', ':'))
    block = f'''    <title>{esc(title)}</title>
    <meta name="description" content="{esc(desc)}">
    <link rel="canonical" href="{url}">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="theme-color" content="#d9480f">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="de_DE">
    <meta property="og:site_name" content="{NAME}">
    <meta property="og:title" content="{esc(title)}">
    <meta property="og:description" content="{esc(desc)}">
    <meta property="og:url" content="{url}">
    <meta property="og:image" content="{img}">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">{ld}</script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
'''
    return re.sub(r'([ \t]*<meta name="viewport"[^>]*>\n)', lambda m: m.group(1) + block, content, count=1)


def sitemap(paths):
    today = date.today().isoformat()
    rows = '\n'.join(
        f'  <url><loc>{url_for(p)}</loc><lastmod>{today}</lastmod><priority>{"1.0" if p == "index.html" else ("0.8" if p.startswith("leistungen") else "0.5")}</priority></url>'
        for p in paths)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}\n</urlset>\n'


def robots():
    return f'User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n'
