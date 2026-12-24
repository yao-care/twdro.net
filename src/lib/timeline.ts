/**
 * 「還沒打」與「剛打完」的分界，首頁與 /events/ 共用。
 *
 * 站台是靜態產生的，建置日不等於閱讀日：12/24 建置、12/26 打開的人，不該還看到 12/25 是「下一場」。
 * 所以同一套判斷跑兩次——建置時算一次（沒有 JS 也讀得到），讀者的瀏覽器再用臺灣日期算一次。
 * 賽期最後一天當天仍算「還沒結束」，隔天才換到打完的那一邊。
 * 只改排在哪一區，不改 status：比完了但資料還沒更新的，照實寫「還查不到官方公布的名次」。
 */
export const FORWARD_STATUSES = ['registration_open', 'announced', 'registration_closed', 'ongoing'] as const;

/** 臺灣的今天，YYYY-MM-DD。 */
export const taipeiToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(now);

export interface Dated { status: string; schedule: { event_start?: string; event_end?: string } }

/** 賽期最後一天（沒有結束日就用開始日）。跨期賽事只看開始日會太早換。 */
export const lastDay = (d: Dated): string => d.schedule.event_end ?? d.schedule.event_start ?? '';

export const isForward = (status: string): boolean => (FORWARD_STATUSES as readonly string[]).includes(status);

/** 還沒打完：狀態是「還沒發生」、有日期、最後一天還沒過。 */
export const isAhead = (d: Dated, today: string): boolean => isForward(d.status) && lastDay(d) >= today && lastDay(d) !== '';

/** 賽期已過、狀態還沒人更新。 */
export const isPast = (d: Dated, today: string): boolean => isForward(d.status) && lastDay(d) !== '' && lastDay(d) < today;

/** 倒數文字。start 之前倒數，start 到 last 之間是進行中。 */
export function countdown(start: string, today: string): string {
  const days = Math.round((Date.parse(start) - Date.parse(today)) / 86400000);
  return days > 1 ? `還有 ${days} 天` : days === 1 ? '明天' : days === 0 ? '今天' : '進行中';
}
