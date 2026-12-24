/**
 * 標題的斷行：把標題切成「不會從中間斷開」的詞組，畫面在詞組之間插入 <wbr>。
 * 中文沒有空白，瀏覽器會在任意兩字之間換行，大字標題就會出現「足球價／格與購買」這種斷法。
 * 只決定可以換行的位置，不改任何文字。
 */
const TERMS = ['比賽', '賽事', '競賽', '系列', '一隊', '一場', '打多久', '怎麼', '無人機足球', '無人機飛球', '無人機競賽', '無人機', '教育科技盃', '地理中心盃', '總統盃', '天穹盃', '區長盃', '議長盃', '公開賽', '選拔賽', '錦標賽', '全國決賽', '準決賽', '分區賽', '總表', '反查', '購買指南', '推廣單位', '試算器', '檢查器', '比較器', '臺灣', '台灣'];
const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'word' });

export function phrases(text: string): string[] {
  // 站上常用詞先保護起來，其餘交給 Intl.Segmenter
  const pattern = new RegExp(`(${TERMS.join('|')}|第.{1,3}屆|\\d+ (?:年度?|公分|隊|場))`);
  const words = text.split(pattern).filter(Boolean)
    .flatMap((part) => (pattern.test(part) && part.match(pattern)?.[0] === part ? [part] : [...segmenter.segment(part)].map((s) => s.segment)));
  const out: string[] = [];
  for (const w of words) {
    const prev = out[out.length - 1];
    // 標點與空白跟著前一個詞；左括號跟著後一個詞；單字虛詞（與、的、怎…）黏在前面，避免獨自換行
    if (prev && (/^[\s、，。：；！？）」』・｜／\-–]+$/.test(w) || /[（「『]$/.test(prev) || /^[與的和及機賽組站]$/.test(w))) out[out.length - 1] += w;
    else out.push(w);
  }
  return out;
}
