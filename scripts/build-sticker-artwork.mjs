// Compatibility entry point: use the complete, audited importer (requires Pillow).
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const source = process.argv[2];
if (!source) throw new Error('Supply the original artwork directory as the first argument.');
const result = spawnSync(process.env.PYTHON || 'python3', [
  fileURLToPath(new URL('./audit-sticker-source.py', import.meta.url)), source,
], {stdio:'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
