// 稀薄頁 noindex（只對 Google，meta googlebot）＋移出主 sitemap＋另產 sitemap-bing.xml（建置後執行，接在 astro build 之後）。
// 規則與理由見 src/lib/noindex.mjs。
// 用法：node scripts/apply-noindex.mjs [dist 目錄，預設 dist]
//       node scripts/apply-noindex.mjs --report [dist]   只列判定結果，不改檔
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { decideNoindex, injectNoindex, pruneSitemap, bingSitemap, eventDetailPaths, readEventIds } from '../src/lib/noindex.mjs';

const args = process.argv.slice(2);
const reportOnly = args.includes('--report');
const dist = args.find((a) => !a.startsWith('--')) ?? 'dist';
if (!existsSync(dist)) { console.error(`[noindex] 找不到 ${dist}，先 build`); process.exit(1); }

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* htmlFiles(p);
    else if (name === 'index.html') yield p;
  }
}

const eventPaths = eventDetailPaths(await readEventIds());
const noindexPaths = new Set();
const kept = [];
for (const file of htmlFiles(dist)) {
  const rel = relative(dist, file).split(sep).join('/');
  const pathname = `/${rel.replace(/index\.html$/, '')}`;
  const html = readFileSync(file, 'utf8');
  const { noindex, reason } = decideNoindex(pathname, html, { eventPaths });
  if (!reason) continue;
  if (noindex) {
    noindexPaths.add(decodeURIComponent(pathname));
    if (!reportOnly) writeFileSync(file, injectNoindex(html));
  } else {
    kept.push(`${decodeURIComponent(pathname)}（${reason}）`);
  }
  if (reportOnly) console.log(`${noindex ? 'noindex' : '收錄  '}  ${decodeURIComponent(pathname)}  ${reason}`);
}

let removed = 0;
let bingCount = 0;
if (!reportOnly) {
  const originals = [];
  for (const f of readdirSync(dist).filter((n) => /^sitemap-\d+\.xml$/.test(n)).sort()) {
    const p = join(dist, f);
    const xml = readFileSync(p, 'utf8');
    originals.push(xml);
    const r = pruneSitemap(xml, noindexPaths);
    removed += r.removed;
    writeFileSync(p, r.xml);
  }
  // 重跑保護：主 sitemap 已經修剪過（removed 為 0 而有 noindex 頁）時，修剪前的全集已經不在，不覆寫既有的 Bing 版。
  if (removed > 0 || noindexPaths.size === 0 || !existsSync(join(dist, 'sitemap-bing.xml'))) {
    const b = bingSitemap(originals);
    bingCount = b.count;
    writeFileSync(join(dist, 'sitemap-bing.xml'), b.xml);
  }
}
console.log(`[noindex] ${noindexPaths.size} 頁只對 Google noindex${reportOnly ? '（report，未改檔）' : `，主 sitemap 移除 ${removed} 筆，sitemap-bing.xml ${bingCount} 筆`}；依字數保留 ${kept.length} 頁`);
