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
        self.assertEqual(len(ids(text)),len(original)+len(PHOTOS))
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
        self.assertEqual(len(photos),len({p['id'] for p in photos}))
        for region in ('en-us','en-gb','en-au','en-ca'):
            regional=(PUBLIC/region/'work/index.html').read_text()
            self.assertEqual(re.findall(r'data-photo-id="([^"]+)"',regional),
                             re.findall(r'data-photo-id="([^"]+)"',(PUBLIC/'work/index.html').read_text()))
            self.assertIn('/expansion.js?v=38',regional)

    def test_selected_photographs_link_to_unique_studies(self):
        studies=[s for s in json.loads((ROOT/'case-studies.json').read_text()) if s.get('homepage')]
        supplied={p['id']:p for p in PHOTOS}
        sources=[supplied[s['newPhotos'][0]]['src'] for s in studies]
        self.assertEqual(len(sources),len(set(sources)))
        for region in ('','en-us','en-gb','en-au','en-ca','fr'):
            home=(PUBLIC/region/'index.html').read_text()
            moments=re.search(r'<section id="moments".*?</section>',home,re.S)[0]
            self.assertEqual(re.findall(r'<img src="([^"]+)"',moments),sources)
            self.assertEqual(len(re.findall(r'class="sc-card ',moments)),len(studies))
            for study,source in zip(studies,sources):
                prefix='/'+region if region and region!='fr' else ''
                self.assertIn('href="'+prefix+'/cases/'+study['id']+'/"',moments)
                self.assertTrue((PUBLIC/source.lstrip('/')).is_file())
            if region=='fr':
                continue
            cases=(PUBLIC/region/'cases/index.html').read_text()
            grid=re.search(r'<section id="case-studies".*?</section>',cases,re.S)[0]
            for study,source in zip(studies,sources):
                self.assertEqual(grid.count('src="'+source+'"'),1)
                page=(PUBLIC/region/'cases'/study['id']/'index.html').read_text()
                self.assertIn('data-gallery-image="'+source+'"',page)
                self.assertIn('data-gallery-alt="'+study['description']+'"',page)
                self.assertNotIn('data-social="xiaohongshu"',page)

if __name__=='__main__':
    unittest.main()
