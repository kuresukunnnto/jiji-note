// 地図のクイズ用データ(<script> で読む形のファイル)を、テストでも同じように読みこむ
import fs from 'node:fs'; import vm from 'node:vm';
export const ROOT = new URL('../', import.meta.url).pathname;
globalThis.window = globalThis;
for (const f of ['quiz-data.js', 'quiz-know.js', 'quiz-east.js', 'quiz-am.js', 'quiz-ron.js']) vm.runInThisContext(fs.readFileSync(ROOT + f, 'utf8'), f);
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
let n = 0, ng = 0; export const ok = (c, m) => { n++; if (!c) { ng++; console.log('NG', m); } };
export const done = name => { console.log(`${name}: ${n}件を確認、${ng}件の誤り`); if (ng) process.exitCode = 1; };
