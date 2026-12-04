// Build web derivatives from the separately supplied original artwork.
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const source = process.argv[2];
if (!source) throw new Error('Supply the original artwork directory as the first argument.');
const destination = 'public/sticker-artwork';
const groups = {
  product: '01_Product_Labels', waterproof: '02_Waterproof_Labels',
  jar: '03_Jar_Labels', bottle: '04_Bottle_Labels', soap: '05_Soap_Labels',
  cosmetic: '06_Cosmetic_Labels', coffee: '07_Coffee_Bag_Labels',
  candle: 'Candle', chocolate: 'Chocolate', envelope: 'Envelope',
  skincare: 'Skincare', wedding: 'Wedding', wine: 'Wine',
};
const excluded = { envelope: [4, 6], wedding: [1, 6] };
const materials = [
  '128g铜板不干胶.png', '157克铜版纸不干胶.png', '艾利不干胶.png',
  '浅色牛皮纸不干胶.png', '深色牛皮纸不干胶.png', '书写纸不干胶.png',
  '米白草香纸不干胶.png', null, '深黄草香纸不干胶.png', '树纹纸不干胶.png',
  '布纹纸超白不干胶.png', '珠光超白不干胶.png', '刚古水纹超白不干胶.png',
  '美纹纸不干胶.png', '大红洒金不干胶.png', '美纹洒金不干胶.png',
  '流金珠光不干胶.png', '厚底PP合成纸.png.png', '5丝透明.png', '5丝哑银.png',
];
const extras = {
  sheet: 'banna图.png', square: '直角.png', rounded: '圆角.png',
  circle: '圆形.png', custom: '任意形状.png',
  logo: '不干胶分类图/logo贴纸.png', packaging: '不干胶分类图/包装贴纸.png',
  gift: '不干胶分类图/伴手礼贴纸.png', gift2: '不干胶分类图/伴手礼贴纸2.png',
  seal: '不干胶分类图/信封logo贴纸.png', weddingSeal: '不干胶分类图/结婚请柬贴纸.png',
  address: '不干胶分类图/信封回邮贴纸.png', address2: '不干胶分类图/信封回邮贴纸1.png',
  address3: '不干胶分类图/信封回邮贴纸2.png', address4: '不干胶分类图/回邮贴纸4.png',
  clearBottle: '不干胶分类图/精油透明贴纸.png', clearEnvelope: '不干胶分类图/信封透明贴纸.png',
  candleSet: '不干胶分类图/蜡烛精油包装组合贴纸.jpg',
};

await mkdir(destination, { recursive: true });
async function convert(file, name) {
  await sharp(path.join(source, file))
    .rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 }).toFile(path.join(destination, `${name}.webp`));
}
for (const [group, dir] of Object.entries(groups)) {
  const files = (await readdir(path.join(source, '不干胶分类图', dir))).filter(f => /^\d\d_.*\.jpg$/i.test(f)).sort();
  if (files.length !== 6) throw new Error(`Expected six original images in ${dir}`);
  for (const [index, file] of files.entries()) {
    if (!excluded[group]?.includes(index + 1)) await convert(path.join('不干胶分类图', dir, file), `${group}-${index + 1}`);
  }
}
for (const [index, file] of materials.entries()) if (file) await convert(file, `material-${index}`);
for (const [name, file] of Object.entries(extras)) await convert(file, name);
console.log('Sticker artwork derivatives created; originals were not modified.');
