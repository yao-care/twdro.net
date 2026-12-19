/**
 * 稀薄頁不進索引：哪些頁帶 noindex、同時移出 sitemap。
 *
 * 2026-10-14 用戶拍板。當時的量測（帶日期的紀錄，不是現況）：
 * - sitemap 201 個網址，Google 只收錄 85 個；116 個未收錄的頁裡 115 個從沒被爬過。
 * - 未收錄的大宗是 2026-08-27 一次加上的彙整頁與場館明細，`<main>` 正文抽樣：
 *   場館明細約 66 字、學校隊伍頁約 272 字、縣市頁約 400 字，對照入門文約 1,700 字。
 * - 同期 Bing／Yahoo 會把站上的頁帶給臺灣讀者，Google 卻幾乎不來爬——整站有三分之一以上
 *   是幾行字的明細頁，Google 對整站的評價被這批頁拖著走。
 *
 * 做法：頁面保留、站內連結照常（noindex,follow），只是不請 Google 收錄，把爬取集中到
 * 有內容的頁。hub 頁（/venues/、/teams/、/events/…）本身不在規則內，照常收錄。
 *
 * 判定在建置產物上做（scripts/apply-noindex.mjs），不在模板裡做：賽事系列頁要不要收錄
 * 是看它實際印出多少正文，而正文長度只有產出 HTML 之後才量得到。sitemap 排除與頁面
 * noindex 由同一支腳本同時處理，兩邊不會各說各話（scripts/check-sitemap-noindex.mjs 再守一次）。
 *
 * 2026-12-19 用戶當面決定：這份規則判出來的 noindex **只對 Google**（<meta name="googlebot">），
 * Bing／Yahoo／其他引擎照常收錄。依據是當天的 Bing 診斷：這站 Google 28 天 0 點擊、流量幾乎全靠 Bing，
 * 而被擋的單場賽事頁／場館頁在 Bing 排前幾名、約占 Bing 點擊一成——擋全部引擎等於只損失 Bing。
 * 主 sitemap（sitemap-0.xml，robots.txt 指的那份，Google 讀）照舊不放這些頁；另產一份
 * sitemap-bing.xml（主 sitemap＋這些頁），不寫進 robots.txt，只在 Bing Webmaster 提交
 * （seo-ops/bin/bing-webmaster.mjs --submit-sitemap），IndexNow 也改讀它。做法比照 kho.tw、bansik.tw。
 * 本來就不該被任何引擎收的頁（Astro 轉址殼頁自帶的 robots noindex、robots.txt 擋的 /search/）不在這份規則內，維持原樣。
 */

/** 這些前綴底下的明細頁一律 noindex（前綴本身若是 hub 頁則不算）。 */
export const NOINDEX_PREFIXES = ['/venues/', '/teams/school/', '/events/city/'];

/**
 * 單場賽事頁（/events/<賽事 id>/）一律 noindex——2026-11-15 用戶拍板：
 * **單場賽事頁不收錄，搜尋集中到年度賽事總表（/events/year/<年>/）。**
 *
 * 理由：單場頁九成以上長期零曝光（查法：seo-ops 週報的「頁型 × 90 天零曝光盤點」），
 * 一場比賽一頁把有限的爬取與評價切成幾十份，而搜尋者實際打的是「無人機足球比賽 2026」
 * 這類年度／清單型查詢。年度總表把每場的日期、地點、主辦、組別、成績或報名連結攤在同一頁，
 * 由它承接搜尋；單場頁保留（站內連結、報名按鈕、來源都還在），只是不請搜尋引擎收錄。
 * 同一次決定把 /events/year/ 從 NOINDEX_PREFIXES 拿掉（2026-10-14 時它是稀薄彙整頁）。
 *
 * 認頁用賽事 id 清單（src/content/events/*.yml 的檔名），不用「/events/ 底下單一層」
 * 這種路徑形狀：/events/calendar/、/events/results/ 也是單一層，日後再加 hub 頁時
 * 形狀規則會把它安靜地 noindex 掉。
 */
export function eventDetailPaths(eventIds) {
  return new Set([...eventIds].map((id) => `/events/${id}/`));
}

/** 讀 src/content/events 的檔名當賽事 id（與 Astro glob loader 的 id 一致）。 */
export async function readEventIds(contentDir = 'src/content/events') {
  const { readdirSync } = await import('node:fs');
  return readdirSync(contentDir).filter((n) => n.endsWith('.yml')).map((n) => n.replace(/\.yml$/, ''));
}

/**
 * 依正文字數決定的前綴：正文（`<main>` 去標籤、去空白後的字元數）達門檻才收錄。
 *
 * 賽事系列頁的門檻 450 字（2026-10-14 訂）。當天線上 16 個系列頁的正文落在 202–805 字：
 * 只有一兩場賽事的系列多在 200–380 字，內容就是一張賽事卡加一行規則；
 * 450 字以上的才有多場次、規則對照與成績清單，是搜系列名的人真的用得到的頁。
 * 調門檻前先重量一次分佈（node scripts/apply-noindex.mjs --report dist）。
 */
export const MEASURED_PREFIXES = [{ prefix: '/events/series/', minMainChars: 450 }];

/** `<main>` 的正文字元數（去 script/style、去標籤、去空白）。沒有 <main> 就量整頁。 */
export function mainTextLength(html) {
  const m = html.match(/<main[\s\S]*?<\/main>/i);
  let t = m ? m[0] : html;
  t = t.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
  t = t.replace(/<[^>]+>/g, '');
  t = t.replace(/&nbsp;|&#160;/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, 'x');
  return t.replace(/\s+/g, '').length;
}

/**
 * 判定一頁要不要 noindex。pathname 用解碼前或解碼後皆可（一律先解碼再比對）。
 * eventPaths：eventDetailPaths() 產生的單場賽事頁路徑集合。
 * 回傳 { noindex: boolean, reason: string }。
 */
export function decideNoindex(pathname, html, { eventPaths } = {}) {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* 保留原樣 */ }
  if (eventPaths?.has(p)) return { noindex: true, reason: '單場賽事頁（搜尋集中到年度總表）' };
  for (const prefix of NOINDEX_PREFIXES) {
    if (p.startsWith(prefix) && p !== prefix) return { noindex: true, reason: `前綴 ${prefix}` };
  }
  for (const { prefix, minMainChars } of MEASURED_PREFIXES) {
    if (p.startsWith(prefix) && p !== prefix) {
      const n = mainTextLength(html ?? '');
      return n < minMainChars
        ? { noindex: true, reason: `正文 ${n} 字 < ${minMainChars}` }
        : { noindex: false, reason: `正文 ${n} 字 ≥ ${minMainChars}` };
    }
  }
  return { noindex: false, reason: '' };
}

/** 只對 Google noindex（2026-12-19 起，理由見檔頭）。要擋全部引擎才用 name="robots"。 */
export const NOINDEX_META = '<meta name="googlebot" content="noindex,follow">';

/** 在 <head> 開頭插入 noindex meta；已有 robots／googlebot meta 的頁不重複插（轉址殼頁自帶 robots noindex，不必再疊）。 */
export function injectNoindex(html) {
  if (/<meta[^>]+name=["']?(?:robots|googlebot)["']?/i.test(html)) return html;
  return html.replace(/<head([^>]*)>/i, `<head$1>${NOINDEX_META}`);
}

/** 從 sitemap XML 移除指定 pathname（已解碼）的 <url> 項目。回傳 { xml, removed }。 */
export function pruneSitemap(xml, pathnames) {
  let removed = 0;
  const out = xml.replace(/<url>[\s\S]*?<\/url>/g, (block) => {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) return block;
    let p;
    try { p = decodeURIComponent(new URL(loc).pathname); } catch { return block; }
    if (pathnames.has(p)) { removed += 1; return ''; }
    return block;
  });
  return { xml: out, removed };
}

/**
 * Bing 版 sitemap：傳入「修剪前」的主 sitemap XML（可多份），回傳一份含全部 <url> 的 urlset。
 * 主 sitemap 修剪掉的正是只對 Google noindex 的頁，所以修剪前的全集就是 Bing 該看到的清單（lastmod 也一併帶著）。
 */
export function bingSitemap(xmls) {
  const seen = new Set();
  const blocks = [];
  let open = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
  for (const xml of xmls) {
    open = xml.match(/<urlset[^>]*>/)?.[0] ?? open;
    for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
      const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
      if (!loc || seen.has(loc)) continue;
      seen.add(loc);
      blocks.push(block);
    }
  }
  return { xml: `<?xml version="1.0" encoding="UTF-8"?>${open}${blocks.join('')}</urlset>`, count: blocks.length };
}
