#!/usr/bin/env python3
import re
import unittest
from pathlib import Path
from urllib.parse import unquote

PUBLIC = Path(__file__).resolve().parent.parent / 'public'
REGIONS = ('', 'fr', 'en-us', 'en-gb', 'en-au', 'en-ca')


class ReadyStockTest(unittest.TestCase):
    def test_preview_is_enquiry_only_and_regional(self):
        for region in REGIONS:
            with self.subTest(region=region):
                page = (PUBLIC / region / 'ready-stock/index.html').read_text()
                main = re.search(r'<main\b.*?</main>', page, re.S)[0]
                self.assertEqual(main.count('<article class="ready-card"'), 32)
                self.assertEqual(main.count('href="mailto:'), 32)
                self.assertEqual(len(set(re.findall(r'<p class="ready-sku">([^<]+)', main))), 32)
                self.assertNotRegex(main, r'(?i)<(?:form|img)\b|add.to.cart|checkout|stock.qty|ships today|[$€£]\s*\d')
                cards = re.findall(r'<article class="ready-card".*?</article>', main, re.S)
                self.assertTrue(all(not re.search(r'<(?:button|input)\b', card) for card in cards))
                self.assertIn('prix restent à confirmer' if region == 'fr' else 'pricing are subject to confirmation', main)
                self.assertIn('Aucune commande ni paiement' if region == 'fr' else 'Online ordering and payment are not available', main)
                for code in re.findall(r'<p class="ready-sku">([^<]+)', main):
                    self.assertIn(code, unquote(main))
                home = (PUBLIC / region / 'index.html').read_text()
                link = '/' + (region + '/' if region else '') + 'ready-stock/'
                self.assertIn(f'href="{link}"', home)
                for target in re.findall(r'href="([^"]+)" hreflang="(?:en|fr|en-gb|en-au|en-ca)"', page):
                    self.assertTrue((PUBLIC / target.lstrip('/') / 'index.html').exists(), target)


if __name__ == '__main__':
    unittest.main()
