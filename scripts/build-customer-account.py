"""Refresh account pages without rebuilding unrelated website content."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
for route, template, title in [('account/login', 'login', 'Sign in'), ('account', 'dashboard', 'Your account')]:
    path = root / 'public' / route / 'index.html'
    page = path.read_text()
    main = (root / 'snippets/account' / f'{template}.html').read_text().strip()
    page, count = re.subn(r'<main\b.*?</main>', lambda _: main, page, count=1, flags=re.S)
    if count != 1:
        raise ValueError(f'Expected one main element in {path}')
    page = re.sub(r'<title>.*?</title>', f'<title>{title} | Lacquera</title>', page, count=1)
    page = re.sub(r'(<meta name="description" content=")[^"]*', r'\1Manage your Lacquera orders, requests and saved references.', page, count=1)
    page = re.sub(r'<script src="/account-preview\.js(?:\?[^"]*)?" defer></script>', '', page)
    if '/customer-account.css' not in page:
        page = page.replace('</head>', '<link rel="stylesheet" href="/customer-account.css?v=2"></head>', 1)
    page = re.sub(r'/customer-account\.css\?v=\d+', '/customer-account.css?v=4', page)
    if '/customer-account.js' not in page:
        page = page.replace('</body>', '<script src="/customer-account.js?v=3" defer></script></body>', 1)
    page = re.sub(r'/customer-account\.js\?v=\d+', '/customer-account.js?v=5', page)
    path.write_text(page)
