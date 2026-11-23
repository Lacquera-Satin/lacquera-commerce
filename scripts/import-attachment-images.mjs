import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const src = '/Users/m4/.copilot/attachments';
const out = path.join(root, 'public/shop/img');
await mkdir(out, { recursive: true });
const map = {
  'postcards': '08ab69a6-53d3-4a7c-ad28-0793fe2bf1bd-clipboard.png',
  'flyers': '0ab2ab93-d1eb-4a83-b9ce-ba83c01bfc5e-feddea24-4f2f-4f77-b92c-26b4d1863d63-clipboard.png',
  'cards': '0e34cbc6-1168-407f-9504-fecd29322f76-clipboard.png',
  'booklets': '128b2137-1b5e-40a7-9957-6c10287892b7-clipboard.png',
  'thank-you-cards': '18b83476-30a3-4a50-9272-02a5e4f4fdaf-clipboard.png',
  'custom-envelopes': '1a43639d-3a45-4c40-a930-87e9bef6f27e-clipboard.png',
  'invitation-fold': '3b61c343-2849-4a86-9d98-7da6b56c6a66-clipboard.png',
  'metal-card-detail': '358dda03-367f-46af-918f-2037fe443d02-7c1f22cf-2308-416d-b3c2-f940e20a2a55-clipboard.png',
  'letterpress-card': '395c89db-f789-406b-bcbb-a64d9a86ab35-clipboard.png',
  'foil-card': '4d29eb08-9347-479f-8ee5-891af6d294e3-clipboard.png',
  'paper-sleeve': '6896fc88-44bc-45fd-9f9c-7f54eef728ff-clipboard.png',
  'bookmark-flyer': '76cac501-6758-4d00-9202-4a390f2518dd-fcb51020-d229-4acc-9079-f9fc0f84ec11-clipboard.png',
  'sticker-sheet': 'a54828d5-2f5b-41a0-a12c-530a926659d5-e4997c77-4099-49df-a4bd-257fda33d9b8-clipboard.png',
  'menu-card': 'ac45fcca-7219-4a16-b48d-14729766f6ed-clipboard.png',
  'postcard-stack': 'ae0f56c5-4f00-4219-96f5-9f601fa97ff0-b2f3af0c-ae09-4010-b6d0-a2d9be51ef5a-clipboard.png',
  'label-card': 'b598ea98-6ff0-4456-9acf-ee47d6580e4f-clipboard.png',
};
const wedding = {
  'wedding-save-date-01': '56de0c60-caf1-4f30-95ea-c12ed4f745c7-be304d14-93c8-4e6d-b4f9-3e9971ee644d-clipboard.png',
  'wedding-save-date-02': 'fa0029b8-534c-46e9-aafb-c714e88c0408-95e9526b-96eb-48e5-983f-18a2513b42bf-clipboard.png',
  'wedding-save-date-03': '5de0a483-f188-484b-973b-ac0ae27262b8-ee031a78-72cc-4297-ba20-356a37050fbd-clipboard.png',
  'wedding-save-date-04': '11f07363-0075-4f79-a3b2-41d5d626e102-92b925da-3115-42af-8baa-8bd735a5766a-clipboard.png',
  'wedding-save-date-05': 'afa0702a-41b9-4c9d-9a95-4e030f6ad80b-96dd9a32-9d37-489a-90e9-b4d628016484-clipboard.png',
  'wedding-save-date-06': 'b90a91b4-37e0-480a-aa90-e64da324755f-3b61c343-2849-4a86-9d98-7da6b56c6a66-clipboard.png',
};
for (const [name, file] of Object.entries(map)) {
  const input = path.join(src, file);
  await sharp(input).resize({ width: 1400, height: 1050, fit: 'cover', position: 'centre' }).webp({ quality: 84 }).toFile(path.join(out, `${name}.webp`));
}
for (const [name, file] of Object.entries(wedding)) {
  await sharp(path.join(src, file)).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 86 }).toFile(path.join(out, `${name}.webp`));
}
console.log(`Imported ${Object.keys(map).length} print images and ${Object.keys(wedding).length} wedding images`);
