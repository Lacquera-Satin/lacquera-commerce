#!/usr/bin/env python3
"""Build the FAQ and editorial pages from content/ sources."""
from __future__ import annotations

import html
import importlib.util
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
CONTENT = ROOT / 'content'
SITE = 'https://lacqueras.com'
SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'
sys.path.insert(0, str(ROOT / 'scripts'))

spec = importlib.util.spec_from_file_location('build_shop', ROOT / 'scripts' / 'build-shop.py')
if spec is None or spec.loader is None:
    raise RuntimeError('Could not load the existing static page builder.')
shop = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shop)


ARTICLE_TARGETS = {
    'letterpress-printing-explained': ('/business-cards/letterpress/', 'Cotton cardstock + letterpress'),
    'cotton-business-cards': ('/materials/cotton/', 'Cotton cardstock'),
    'letterpress-vs-foil-vs-blind-deboss': ('/business-cards/letterpress/', 'Letterpress business cards'),
    'letterpress-artwork-preparation': ('/business-cards/cotton-letterpress/', 'Cotton letterpress business cards'),
    'business-card-size-and-thickness': ('/business-cards/cotton-letterpress/', 'Cotton letterpress business cards'),
    'letterpress-business-card-cost-factors': ('/business-cards/cotton-letterpress/', 'Cotton letterpress business cards'),
    'buying-letterpress-business-cards-online': ('/business-cards/cotton-letterpress/', 'Cotton letterpress business cards'),
    'business-card-sample-kit-guide': ('/sample-kit/', 'Free business card sample kit'),
    'painted-edge-and-duplex-business-cards': ('/business-cards/painted-edge/', 'Painted edge business cards'),
    'wedding-invitations-cotton-letterpress-foil': ('/sleeves-envelopes-invitations/wedding-invitations/', 'Wedding invitations'),
    'template-vs-custom-letterpress': ('/business-cards/letterpress/', 'Letterpress business cards'),
    'checking-print-proofs-and-colour': ('/guide/', 'Artwork preparation guide'),
    'qr-codes-on-textured-business-cards': ('/business-cards/cotton-letterpress/', 'Cotton letterpress business cards'),
}


def parse_frontmatter(markdown: str) -> tuple[dict[str, str], str]:
    if not markdown.startswith('---\n'):
        raise ValueError('Editorial source is missing YAML frontmatter.')
    _, raw, body = markdown.split('---', 2)
    values = {}
    for line in raw.strip().splitlines():
        key, sep, value = line.partition(':')
        if not sep:
            continue
        value = value.strip()
        if value.startswith('"') and value.endswith('"'):
            value = json.loads(value)
        values[key.strip()] = value
    return values, body.lstrip()


def inline(markdown: str) -> str:
    links: list[str] = []

    def preserve_link(match: re.Match[str]) -> str:
        links.append(
            '<a href="' + html.escape(match.group(2), quote=True) + '">'
            + html.escape(match.group(1)) + '</a>'
        )
        return f'EDITORIALLINK{len(links) - 1}TOKEN'

    escaped = html.escape(re.sub(r'\[([^\]]+)\]\(([^)]+)\)', preserve_link, markdown), quote=False)
    escaped = re.sub(r'`([^`]+)`', r'<code>\1</code>', escaped)
    escaped = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', escaped)
    escaped = re.sub(r'\*([^*]+)\*', r'<em>\1</em>', escaped)

    def link_plain_url(match: re.Match[str]) -> str:
        url = match.group(0)
        safe_url = html.escape(url, quote=True)
        return f'<a href="{safe_url}">{url}</a>'

    escaped = re.sub(r'https://lacqueras\.com(?:/[^\s<>()\[\]\"\'.,;!?]*)?', link_plain_url, escaped)
    for index, link in enumerate(links):
        escaped = escaped.replace(f'EDITORIALLINK{index}TOKEN', link)
    return escaped


def is_table_row(line: str) -> bool:
    stripped = line.strip()
    return stripped.startswith('|') and stripped.endswith('|')


def table_cells(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip('|').split('|')]


def is_block_start(lines: list[str], index: int) -> bool:
    line = lines[index]
    return (re.match(r'^#{1,6}\s+', line) is not None
            or re.match(r'^\s*[-*]\s+', line) is not None
            or re.match(r'^\s*\d+\.\s+', line) is not None
            or is_table_row(line))


def render_markdown(markdown: str, *, skip_first_h1: bool = False) -> str:
    lines = markdown.splitlines()
    output = []
    index = 0
    skipped_h1 = False
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            index += 1
            continue
        heading = re.match(r'^(#{1,6})\s+(.+)$', line)
        if heading:
            if skip_first_h1 and not skipped_h1 and len(heading[1]) == 1:
                skipped_h1 = True
            else:
                level = len(heading[1])
                output.append(f'<h{level}>{inline(heading[2])}</h{level}>')
            index += 1
            continue
        if is_table_row(line) and index + 1 < len(lines) and re.match(r'^\s*\|?[\s:|-]+\|?\s*$', lines[index + 1]):
            headers = table_cells(line)
            index += 2
            rows = []
            while index < len(lines) and is_table_row(lines[index]):
                rows.append(table_cells(lines[index]))
                index += 1
            head = ''.join(f'<th scope="col">{inline(value)}</th>' for value in headers)
            body = ''.join('<tr>' + ''.join(f'<td>{inline(value)}</td>' for value in row) + '</tr>' for row in rows)
            output.append(f'<div class="editorial-table-wrap"><table class="editorial-table"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
            continue
        list_match = re.match(r'^\s*([-*]|\d+\.)\s+(.+)$', line)
        if list_match:
            ordered = list_match[1].endswith('.')
            tag = 'ol' if ordered else 'ul'
            items = []
            while index < len(lines):
                item = re.match(r'^\s*([-*]|\d+\.)\s+(.+)$', lines[index].strip())
                if not item or item[1].endswith('.') != ordered:
                    break
                items.append(f'<li>{inline(item[2])}</li>')
                index += 1
            output.append(f'<{tag}>' + ''.join(items) + f'</{tag}>')
            continue
        paragraph = [line]
        index += 1
        while index < len(lines) and lines[index].strip() and not is_block_start(lines, index):
            paragraph.append(lines[index].strip())
            index += 1
        output.append('<p>' + inline(' '.join(paragraph)) + '</p>')
    return ''.join(output)


def plain_text(markdown: str) -> str:
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', markdown)
    text = re.sub(r'[*`]', '', text)
    return html.unescape(re.sub(r'\s+', ' ', text)).strip()


def parse_faq(markdown: str) -> list[tuple[str, str]]:
    questions = []
    current_question = None
    answer = []
    in_faq = False

    def save() -> None:
        if current_question is not None:
            questions.append((current_question, ' '.join(answer).strip()))

    for line in markdown.splitlines():
        if re.match(r'^##\s+Frequently asked questions\s*$', line, re.I):
            in_faq = True
            continue
        if not in_faq:
            continue
        question = re.fullmatch(r'\*\*(.+?)\*\*', line.strip())
        if question:
            save()
            current_question = plain_text(question[1])
            answer = []
        elif line.strip() and current_question is not None:
            answer.append(line.strip())
    save()
    return questions


def render_article_faq(questions: list[tuple[str, str]]) -> str:
    if not questions:
        return ''
    details = ''.join(
        f'<details><summary>{html.escape(question)}</summary><p>{inline(answer)}</p></details>'
        for question, answer in questions
    )
    return '<section class="lqx-section editorial-faq" id="faq"><div class="lqx-wrap"><h2>Frequently asked questions</h2><div class="editorial-faq-list">' + details + '</div></div></section>'


def render_faq_source(markdown: str) -> tuple[str, list[tuple[str, str]]]:
    categories: list[tuple[str, list[tuple[str, str]]]] = []
    category = None
    current_question = None
    answer: list[str] = []
    questions: list[tuple[str, str]] = []

    def save() -> None:
        if current_question is not None:
            value = ' '.join(answer).strip()
            questions.append((current_question, value))
            categories[-1][1].append((current_question, value))

    for line in markdown.splitlines():
        heading = re.match(r'^(#{2,3})\s+(.+)$', line.strip())
        if heading and len(heading[1]) == 2:
            save()
            category = heading[2].strip()
            categories.append((category, []))
            current_question = None
            answer = []
        elif heading and len(heading[1]) == 3:
            if category is None:
                raise ValueError('FAQ question appears before a category heading.')
            save()
            current_question = heading[2].strip()
            answer = []
        elif line.strip() and current_question is not None:
            answer.append(line.strip())
    save()

    sections = []
    for name, items in categories:
        details = ''.join(
            f'<details><summary>{html.escape(question)}</summary><p>{inline(response)}</p></details>'
            for question, response in items
        )
        sections.append(f'<section class="lqx-section editorial-faq-group"><div class="lqx-wrap"><h2>{html.escape(name)}</h2><div class="editorial-faq-list">{details}</div></div></section>')
    return ''.join(sections), questions


def breadcrumb(items: list[tuple[str, str | None]]) -> tuple[str, dict]:
    links = ''.join(
        f'<li><a href="{html.escape(route, quote=True)}">{html.escape(label)}</a></li>'
        if route else f'<li aria-current="page">{html.escape(label)}</li>'
        for label, route in items
    )
    schema = {
        '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': position, 'name': label,
             **({'item': SITE + route} if route else {})}
            for position, (label, route) in enumerate(items, start=1)
        ],
    }
    return f'<nav class="lqx-crumbs editorial-crumbs" aria-label="Breadcrumb"><ol>{links}</ol></nav>', schema


def faq_schema(questions: list[tuple[str, str]], url: str) -> dict:
    return {
        '@type': 'FAQPage',
        '@id': url + '#faq',
        'mainEntity': [
            {
                '@type': 'Question',
                'name': question,
                'acceptedAnswer': {'@type': 'Answer', 'text': plain_text(answer)},
            }
            for question, answer in questions
        ],
    }


def load_articles() -> list[dict]:
    articles = []
    for source in sorted((CONTENT / 'blog').glob('*.md')):
        fields, markdown = parse_frontmatter(source.read_text())
        required = ('title', 'slug', 'meta_description', 'category', 'published', 'updated')
        if any(not fields.get(key) for key in required):
            raise ValueError(f'{source}: missing required article metadata.')
        if not re.fullmatch(r'[a-z0-9-]+', fields['slug']):
            raise ValueError(f'{source}: invalid article slug.')
        if fields['slug'] not in ARTICLE_TARGETS:
            raise ValueError(f'{source}: article has no verified related page.')
        h1 = re.search(r'^#\s+(.+)$', markdown, re.M)
        if not h1:
            raise ValueError(f'{source}: missing article H1.')
        sections = re.split(r'^##\s+Frequently asked questions\s*$', markdown, maxsplit=1, flags=re.M | re.I)
        content = sections[0].strip()
        content = re.sub(r'^#\s+.+\n?', '', content, count=1, flags=re.M).strip()
        capsule = re.match(r'\*\*(.+?)\*\*', content.splitlines()[0]) if content else None
        if not capsule:
            raise ValueError(f'{source}: missing bold answer capsule.')
        capsule_text = capsule[1]
        content = re.sub(r'^\*\*.+?\*\*\s*', '', content, count=1, flags=re.S)
        questions = parse_faq(markdown)
        articles.append({
            **fields,
            'h1': h1[1].strip(),
            'capsule': capsule_text,
            'body': render_markdown(content),
            'faq': questions,
            'source': source,
        })
    slugs = [article['slug'] for article in articles]
    if len(set(slugs)) != len(slugs) or set(slugs) != set(ARTICLE_TARGETS):
        raise ValueError('Article sources must have unique slugs matching the verified related pages.')
    return articles


def editorial_css_link() -> str:
    return '<link rel="stylesheet" href="/editorial-content.css?v=1">'


def article_page(article: dict) -> None:
    slug = article['slug']
    url = f'{SITE}/blog/{slug}/'
    crumb_html, crumb_ld = breadcrumb([('Home', '/'), ('Journal', '/blog/'), (article['h1'], None)])
    target_path, target_label = ARTICLE_TARGETS[slug]
    related = (
        '<aside class="editorial-service-link"><h2>Explore the service</h2>'
        f'<a href="{target_path}">{html.escape(target_label)} <span aria-hidden="true">→</span></a>'
        '</aside>'
    )
    faq_html = render_article_faq(article['faq'])
    body = (
        '<div class="lqx-wrap editorial-shell">' + crumb_html
        + '<article class="editorial-article">'
        + f'<p class="editorial-category">{html.escape(article["category"])}</p>'
        + f'<h1>{inline(article["h1"])}</h1>'
        + f'<p class="editorial-capsule"><strong>{inline(article["capsule"])}</strong></p>'
        + f'<p class="editorial-byline">By the Lacquera studio · Updated {html.escape(article["updated"])}</p>'
        + article['body'] + related
        + '</article></div>' + faq_html
    )
    article_ld = {
        '@type': 'Article',
        '@id': url + '#article',
        'headline': article['h1'],
        'description': article['meta_description'],
        'datePublished': article['published'],
        'dateModified': article['updated'],
        'author': {'@id': SITE + '/#organization'},
        'publisher': {'@id': SITE + '/#organization'},
        'mainEntityOfPage': url,
    }
    schema = [crumb_ld, article_ld]
    if article['faq']:
        schema.append(faq_schema(article['faq'], url))
    shop.page(
        f'/blog/{slug}/',
        article['title'],
        article['meta_description'],
        body,
        ld=schema,
        extra_head=editorial_css_link() + f'<meta property="article:published_time" content="{article["published"]}">',
        og_type='article',
    )


def blog_index(articles: list[dict]) -> None:
    url = SITE + '/blog/'
    crumb_html, crumb_ld = breadcrumb([('Home', '/'), ('Journal', None)])
    cards = ''.join(
        '<article class="editorial-card">'
        f'<p class="editorial-category">{html.escape(article["category"])}</p>'
        f'<h2><a href="/blog/{article["slug"]}/">{html.escape(article["title"])}</a></h2>'
        f'<p>{html.escape(article["meta_description"])}</p>'
        f'<a class="editorial-read-link" href="/blog/{article["slug"]}/">Read article <span aria-hidden="true">→</span></a>'
        '</article>'
        for article in articles
    )
    body = (
        '<div class="lqx-wrap editorial-shell">' + crumb_html
        + '<header class="editorial-index-heading"><p class="editorial-category">From the studio</p>'
        + '<h1>Print, paper and finishing guides</h1>'
        + '<p>Practical notes on letterpress, cotton cardstock, artwork, proof checking, QR codes and printed stationery.</p>'
        + '</header><div class="editorial-card-grid">' + cards + '</div></div>'
    )
    item_list = {
        '@type': 'ItemList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': position, 'url': f'{SITE}/blog/{article["slug"]}/',
             'name': article['h1']}
            for position, article in enumerate(articles, start=1)
        ],
    }
    shop.page(
        '/blog/',
        'Lacquera Journal: Print, Paper & Finishing Guides',
        'Guides to letterpress, cotton cards, artwork preparation, print proofs, QR codes, samples, finishes and invitations.',
        body,
        ld=[crumb_ld, item_list],
        extra_head=editorial_css_link(),
    )


def faq_page() -> None:
    source = (CONTENT / 'faq.md').read_text()
    body_html, questions = render_faq_source(source)
    if not questions or len({question for question, _ in questions}) != len(questions) or any(not answer for _, answer in questions):
        raise ValueError('FAQ entries must have unique questions and non-empty answers.')
    title = 'Lacquera FAQ: Cards, Letterpress, Samples & Quotes'
    description = 'Answers about cotton business cards, letterpress, foil, artwork, the free sample kit, pricing, delivery and other print products.'
    crumb_html, crumb_ld = breadcrumb([('Home', '/'), ('FAQ', None)])
    body = (
        '<div class="lqx-wrap editorial-shell">' + crumb_html
        + '<header class="editorial-index-heading"><p class="editorial-category">Help &amp; information</p>'
        + '<h1>Lacquera frequently asked questions</h1>'
        + f'<p>{len(questions)} answers about paper, finishes, artwork, proofs, QR codes, samples, prices and orders.</p>'
        + '<p><a href="/faq.md">Read the FAQ in plain-text Markdown</a></p>'
        + '</header></div>' + body_html
    )
    shop.page(
        '/faq/',
        title,
        description,
        body,
        ld=[crumb_ld, faq_schema(questions, SITE + '/faq/')],
        extra_head=editorial_css_link(),
    )
    (PUBLIC / 'faq.md').write_text(source)


def update_sitemap(routes: list[str]) -> None:
    path = PUBLIC / 'sitemap.xml'
    text = path.read_text()
    root = ET.fromstring(text)
    existing = {
        element.text for element in root.findall(f'{{{SITEMAP_NS}}}url/{{{SITEMAP_NS}}}loc')
    }
    additions = []
    for route in routes:
        url = SITE + route
        if url in existing:
            continue
        additions.append(f'<url><loc>{html.escape(url)}</loc></url>\n')
        existing.add(url)
    if additions:
        if '</urlset>' not in text:
            raise ValueError(f'Missing urlset closing tag in {path}.')
        text = text.replace('</urlset>', ''.join(additions) + '</urlset>\n', 1).rstrip('\n') + '\n'
        path.write_text(text)


def update_llms(articles: list[dict]) -> None:
    path = PUBLIC / 'llms.txt'
    text = path.read_text()
    marker = '\n## Editorial resources\n'
    if marker in text:
        text = text.split(marker, 1)[0].rstrip()
    lines = [
        '## Editorial resources',
        '',
        'Lacquera is a printing studio, active since 2021, not a lacquerware or coating brand. '
        'Paper, finish compatibility, custom proof requirements, timing and delivery are confirmed for the written project specification. '
        'Educational examples are not fixed prices or scanning, colour-match or delivery guarantees.',
        '',
        f'- [Frequently asked questions]({SITE}/faq/): answers about paper, finishes, artwork, proof checks, QR codes, samples, pricing and delivery.',
        f'- [FAQ in Markdown]({SITE}/faq.md)',
        f'- [Journal]({SITE}/blog/): practical articles about letterpress, cotton cards, artwork, samples and invitations.',
    ]
    lines.extend(
        f'- [{article["title"]}]({SITE}/blog/{article["slug"]}/): {article["meta_description"]}'
        for article in articles
    )
    path.write_text(text + '\n\n' + '\n'.join(lines) + '\n')


def related_links(articles: list[dict]) -> None:
    by_target: dict[str, list[dict]] = {}
    for article in articles:
        target, label = ARTICLE_TARGETS[article['slug']]
        by_target.setdefault(target, []).append(article)

    for route, items in by_target.items():
        page_path = PUBLIC / route.strip('/') / 'index.html'
        if not page_path.is_file():
            raise FileNotFoundError(f'Related editorial route is missing: {page_path}')
        text = page_path.read_text()
        text = re.sub(
            r'<section class="lqx-section editorial-related" data-editorial-related>.*?</section>',
            '',
            text,
            flags=re.S,
        )
        links = ''.join(
            f'<li><a href="/blog/{item["slug"]}/">{html.escape(item["title"])}</a></li>'
            for item in items
        )
        section = (
            '<section class="lqx-section editorial-related" data-editorial-related><div class="lqx-wrap">'
            '<h2>Related reading</h2><ul>' + links + '</ul></div></section>'
        )
        if not re.search(r'</main>', text, re.I):
            raise ValueError(f'Missing main element for related links: {page_path}')
        text = re.sub(r'</main>', section + '</main>', text, count=1, flags=re.I)
        if '/editorial-content.css' not in text:
            text = text.replace('</head>', editorial_css_link() + '</head>', 1)
        page_path.write_text(text)


def add_entry_footer_links() -> None:
    for relative in (
        'index.html',
        'help/index.html',
        'guides/index.html',
    ):
        path = PUBLIC / relative
        if not path.is_file():
            continue
        text = path.read_text()
        footer = re.search(r'<footer\b.*?</footer>', text, re.S)
        if not footer or '/blog/' in footer[0] and '/faq/' in footer[0]:
            continue
        links = '<div class="footer-small editorial-footer-links"><a href="/faq/">Frequently asked questions</a><a href="/blog/">Journal</a></div>'
        text = text[:footer.end() - len('</footer>')] + links + text[footer.end() - len('</footer>'):]
        path.write_text(text)


def main() -> None:
    articles = load_articles()
    faq_page()
    blog_index(articles)
    for article in articles:
        article_page(article)
    related_links(articles)
    add_entry_footer_links()
    routes = ['/faq/', '/blog/'] + [f'/blog/{article["slug"]}/' for article in articles]
    update_sitemap(routes)
    update_llms(articles)
    print(f'Built FAQ and {len(articles)} articles with index.')


if __name__ == '__main__':
    main()
