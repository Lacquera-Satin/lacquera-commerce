"""Verify the integrated FAQ and journal without rebuilding unrelated pages."""
import hashlib
import json
import re
import subprocess
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'


class EditorialTest(unittest.TestCase):
    def test_published_content_and_discovery(self):
        articles = sorted((PUBLIC / 'blog').glob('*/index.html'))
        self.assertEqual(len(articles), 11)
        sitemap = ET.fromstring((PUBLIC / 'sitemap.xml').read_text())
        urls = {node.text for node in sitemap.findall('.//{*}loc')}
        llms = (PUBLIC / 'llms.txt').read_text()
        for path in [PUBLIC / 'faq/index.html', PUBLIC / 'blog/index.html', *articles]:
            text = path.read_text()
            route = '/' + path.relative_to(PUBLIC).as_posix().removesuffix('index.html')
            self.assertIn('https://lacqueras.com' + route, urls)
            self.assertIn('https://lacqueras.com' + route, llms)
            self.assertEqual(len(re.findall(r'<h1\b', text)), 1)
            self.assertIn('href="/editorial-content.css?v=1"', text)
            graphs = [
                json.loads(raw)
                for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
            ]
            entities = [entity for graph in graphs for entity in graph['@graph']]
            if path in articles:
                self.assertEqual(sum(entity['@type'] == 'Article' for entity in entities), 1)
                self.assertIn('property="og:type" content="article"', text)
            if route == '/faq/':
                faq = next(entity for entity in entities if entity['@type'] == 'FAQPage')
                self.assertEqual(len(faq['mainEntity']), 44)
                main = re.search(r'<main\b[^>]*>(.*?)</main>', text, re.S)[1]
                self.assertEqual(len(re.findall(r'<details\b', main)), 44)
            for value in re.findall(r'(?:href|src)="([^"]+)"', text):
                url = urlsplit(value)
                if not value.startswith('/') or value.startswith('//') or url.path.startswith('/api/'):
                    continue
                target = PUBLIC / unquote(url.path).lstrip('/')
                if target.is_dir():
                    target /= 'index.html'
                self.assertTrue(target.is_file(), f'{route}: missing {value}')
        self.assertEqual((PUBLIC / 'faq.md').read_bytes(), (ROOT / 'content/faq.md').read_bytes())

    def test_scoped_generation_is_idempotent_and_preserves_transactions(self):
        paths = [
            path for path in PUBLIC.rglob('*')
            if path.is_file() and path.suffix in {'.html', '.js', '.css', '.xml', '.txt', '.md'}
        ]
        digest = lambda: {path: hashlib.sha256(path.read_bytes()).hexdigest() for path in paths}
        before = digest()
        subprocess.run([sys.executable, 'scripts/build-editorial-content.py'], cwd=ROOT, check=True)
        after = digest()
        self.assertEqual([str(path) for path in paths if before[path] != after[path]], [])


if __name__ == '__main__':
    unittest.main()
