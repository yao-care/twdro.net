import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { taipeiToday, isAhead, isPast, countdown } from '../src/lib/timeline';
import { phrases } from '../src/lib/phrases';

// 2026-12-24：首頁「下一場比賽」在比賽日過後要自動換到「剛打完」。
const final = { status: 'announced', schedule: { event_start: '2026-12-25', event_end: '2026-12-25' } };

describe('下一場與剛打完的分界', () => {
  it('比賽當天還是下一場，隔天起換到剛打完', () => {
    expect([isAhead(final, '2026-12-25'), isPast(final, '2026-12-25')]).toEqual([true, false]);
    expect([isAhead(final, '2026-12-26'), isPast(final, '2026-12-26')]).toEqual([false, true]);
    expect([isAhead(final, '2027-01-04'), isPast(final, '2027-01-04')]).toEqual([false, true]);
  });
  it('跨期賽事看最後一天；取消、延期、沒日期的都不算剛打完', () => {
    const span = { status: 'ongoing', schedule: { event_start: '2026-07-01', event_end: '2026-08-31' } };
    expect(isAhead(span, '2026-08-31')).toBe(true);
    expect(countdown('2026-07-01', '2026-07-15')).toBe('進行中');
    for (const status of ['cancelled', 'postponed', 'completed']) expect(isPast({ ...final, status }, '2027-01-04')).toBe(false);
    expect(isPast({ status: 'announced', schedule: {} }, '2027-01-04')).toBe(false);
  });
  it('用臺灣日期，不是 UTC（臺灣 12/26 凌晨 UTC 還在 12/25）', () => {
    expect(taipeiToday(new Date('2026-12-25T16:30:00Z'))).toBe('2026-12-26');
    expect(taipeiToday(new Date('2026-12-25T15:59:00Z'))).toBe('2026-12-25');
  });
  it('倒數文字', () => {
    expect(['2026-12-23', '2026-12-24', '2026-12-25'].map((d) => countdown('2026-12-25', d))).toEqual(['還有 2 天', '明天', '今天']);
  });
});

describe('首頁輸出（前置：npm run build）', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  it('每一場還沒打的比賽，同時備好「剛打完」的那一列，讀者端才換得過去', () => {
    const next = [...html.matchAll(/data-next[ =][^>]*data-last="([^"]+)"/g)].map((m) => m[1]);
    const spare = [...html.matchAll(/data-done[^>]*data-ahead[^>]*data-last="([^"]+)"/g)].map((m) => m[1]);
    expect(spare.sort()).toEqual(next.sort());
    expect(html).toContain('data-next-none');
  });
});

describe('標題斷行', () => {
  it('只決定換行位置，文字一字不差', () => {
    for (const t of ['無人機足球價格與購買指南', '2026 年無人機足球比賽與賽事總表', '什麼是無人機足球？怎麼玩、幾人一隊、打多久，新手入門']) expect(phrases(t).join('')).toBe(t);
    expect(phrases('無人機足球價格與購買指南')).toContain('購買指南');
  });
});
