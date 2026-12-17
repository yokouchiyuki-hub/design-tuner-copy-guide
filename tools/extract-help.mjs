// design-tuner 本家の tuner.js から、パネルのヘルプ（HELP）と読み替え表（HELP_YOMI）をそのまま取り出して help-data.js に書く。
// 使い方: node tools/extract-help.mjs [tuner.js の場所]   既定は ~/design-tuner-src/design-tuner/tuner.js
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve((process.argv[2] || '~/design-tuner-src/design-tuner/tuner.js').replace(/^~(?=$|[\\/])/, os.homedir()));
const code = fs.readFileSync(src, 'utf8');

function grab(startMarker, endMarker) {
  const i = code.indexOf(startMarker);
  if (i < 0) throw new Error(startMarker + ' が見つかりません');
  const j = code.indexOf(endMarker, i);
  if (j < 0) throw new Error(endMarker + ' が見つかりません');
  return code.slice(i + startMarker.length, j + endMarker.length - (endMarker.endsWith(';') ? 1 : 0));
}
const helpText = grab('const HELP = ', '\n  ];');
const yomiText = grab('const HELP_YOMI = ', '};');
const HELP = new Function('return ' + helpText)();
const HELP_YOMI = new Function('return ' + yomiText)();
if (!Array.isArray(HELP) || !HELP.length) throw new Error('HELP を読み取れませんでした');

let rev = '';
try { rev = execSync('git rev-parse --short HEAD', { cwd: path.dirname(src), encoding: 'utf8' }).trim(); } catch {}
const out = `// 自動生成：node tools/extract-help.mjs で tuner.js から取り出したもの。手で直さない。
// 取り出し元の版：${rev || '不明'}（HELP ${HELP.length}件）
window.DT_HELP = ${JSON.stringify({ rev, help: HELP, yomi: HELP_YOMI })};
`;
fs.writeFileSync(path.join(root, 'help-data.js'), out);
console.log(`help-data.js を書きました（HELP ${HELP.length}件・読み替え ${Object.keys(HELP_YOMI).length}語・版 ${rev || '不明'}）`);
