#!/usr/bin/env python3
"""Verify archive generation and preservation of existing references."""
import json
import re
import unittest
from pathlib import Path
from work_library import PHOTOS, refresh_data, refresh_work

ROOT=Path(__file__).resolve().parent.parent
PUBLIC=ROOT/'public'

class ArchiveTest(unittest.TestCase):
    def test_existing_and_supplied_photos_are_preserved(self):
        text=(PUBLIC/'work/index.html').read_text()
        ids=lambda s:re.findall(r'data-photo-id="([^"]+)"',s)
        published=json.JSONDecoder().raw_decode((PUBLIC/'library-data.js').read_text().removeprefix('window.LacqueraPhotos='))[0]
        original={p['id'] for p in published}-{p['id'] for p in PHOTOS}
        self.assertEqual(len(ids(text)),43)
        self.assertEqual(len(ids(text)),len(set(ids(text))))
        self.assertEqual(set(ids(text)),original|{p['id'] for p in PHOTOS})
        self.assertEqual(refresh_work(text),text)
        self.assertIn('data-library-filter="edges"',text)
        self.assertEqual(text.count('id="library-pagination"'),1)
        for photo in PHOTOS:
            self.assertTrue((PUBLIC/photo['src'].lstrip('/')).is_file())

    def test_data_and_region_copies(self):
        text=(PUBLIC/'library-data.js').read_text()
        self.assertEqual(refresh_data(text),text)
        photos=json.JSONDecoder().raw_decode(text.removeprefix('window.LacqueraPhotos='))[0]
        self.assertEqual(len(photos),43)
        for region in ('en-us','en-gb','en-au','en-ca'):
            regional=(PUBLIC/region/'work/index.html').read_text()
            self.assertEqual(re.findall(r'data-photo-id="([^"]+)"',regional),
                             re.findall(r'data-photo-id="([^"]+)"',(PUBLIC/'work/index.html').read_text()))
            self.assertIn('/expansion.js?v=38',regional)

if __name__=='__main__':
    unittest.main()
