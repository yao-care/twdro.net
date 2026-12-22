import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { eventJsonLd } from '../src/lib/jsonld';

describe('賽事卡的「賽期已過」標記', () => {
  it('帶 hidden 時真的要藏起來（class 的 display 會蓋掉瀏覽器預設）', () => {
    const src = readFileSync(new URL('../src/components/EventCard.astro', import.meta.url), 'utf8');
    expect(src).toMatch(/\.event-card__overdue\[hidden\]\s*\{\s*display:\s*none/);
  });
});

describe('賽事結構化資料的地址', () => {
  const base = { name: 'x', startDate: '2026-12-25', url: 'https://twdro.net/events/x', locationName: '大臺南會展中心' };
  it('有臺灣縣市就輸出地址', () => {
    expect(eventJsonLd({ ...base, city: '臺南市', district: '歸仁區' })!.location.address).toEqual({
      '@type': 'PostalAddress', addressCountry: 'TW', addressRegion: '臺南市', addressLocality: '歸仁區',
    });
  });
  it('沒有縣市或是國外城市就不輸出', () => {
    expect(eventJsonLd(base)!.location.address).toBeUndefined();
    expect(eventJsonLd({ ...base, city: '仁川' })!.location.address).toBeUndefined();
  });
});
