import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { chromium } from 'playwright';

for (const [name, width, height] of [['standard', 94.9, 56.8], ['square', 71, 71]]) {
  const svg = await readFile(`public/templates/${name}.svg`);
  await sharp(svg, { density: 144 }).resize(Math.round(width * 300 / 25.4), Math.round(height * 300 / 25.4))
    .png().withMetadata({ density: 300 })
    .toFile(`public/templates/${name}-guide-300dpi.png`);
}

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:19248/design/', { waitUntil: 'networkidle' });
  const cards = page.locator('#dz-grid .dz-card');
  for (const [i, name] of ['classic', 'midnight', 'band', 'minimal'].entries()) {
    const data = await cards.nth(i).locator('canvas').evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]);
    const preview = await sharp(Buffer.from(data, 'base64')).resize({ width: 600 }).webp({ quality: 85 }).toBuffer();
    await writeFile(`public/templates/preview-${name}.webp`, preview);
  }
} finally {
  await browser.close();
}
