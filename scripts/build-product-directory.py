#!/usr/bin/env python3
"""Build the all-products directory from the shared navigation catalog."""
from pathlib import Path
import re
from site_navigation import E, HOME_PRODUCT_NAV, NAV_VERSION, visitor_header

public = Path(__file__).resolve().parent.parent / 'public'
template = (public / 'business-cards' / 'index.html').read_text()
footer = re.search(r'<footer\b.*?</footer>', template, re.S)
if not footer:
    raise ValueError('Missing shared shop footer')

groups = []
for label, hub, sections, image, alt in HOME_PRODUCT_NAV:
    columns = []
    for heading, items in sections:
        product_items = [(name, url) for name, url in items if url not in ('/craft/', '/samples/')]
        if product_items:
            links = ''.join(f'<a href="{E(url)}">{E(name)}</a>' for name, url in product_items)
            columns.append(f'<div class="directory-column"><h3>{E(heading)}</h3>{links}</div>')
    groups.append(
        f'<section class="directory-group"><div class="directory-group-heading">'
        f'<div><h2>{E(label)}</h2><a href="{E(hub)}">{E("View all " + label.lower())} →</a></div>'
        f'<img src="{E(image)}" alt="{E(alt)}" loading="lazy"></div>'
        f'<div class="directory-columns">{"".join(columns)}</div></section>'
    )

page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#121831"><title>All products | Lacquera</title>
<meta name="description" content="Explore our printing products by category.">
<link rel="canonical" href="https://lacqueras.com/products/">
<link rel="icon" type="image/svg+xml" href="/icons/crane-blue.svg?v=13">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Manrope:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/shop/shop.css?v=43"><link rel="stylesheet" href="/product-directory.css">
<link rel="stylesheet" href="/site-navigation.css?v={NAV_VERSION}"></head><body class="lqx">
<a class="lqx-skip" href="#main">Skip to content</a>{visitor_header()}
<main id="main" class="directory"><div class="directory-intro"><p>All products</p><h1>Explore our products</h1>
<p>Explore our printing products by category.</p></div>{"".join(groups)}</main>
{footer[0]}<script src="/home-navigation.js?v={NAV_VERSION}" defer></script></body></html>'''
output = public / 'products' / 'index.html'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(page)
