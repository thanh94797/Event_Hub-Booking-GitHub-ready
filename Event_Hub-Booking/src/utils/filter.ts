import { EventItem, Filter } from '../types/models';

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Kiểm tra một sự kiện có thỏa bộ lọc (danh mục, thời gian, giá) hay không. */
export function matchesFilter(e: EventItem, f: Filter, now = new Date()): boolean {
  if (f.categories.length && !f.categories.includes(e.category)) return false;
  if (e.price < f.priceMin || e.price > f.priceMax) return false;
  const d = dayStart(new Date(e.start));
  const today = dayStart(now);
  const DAY = 86400000;
  switch (f.date) {
    case 'today':
      return d === today;
    case 'tomorrow':
      return d === today + DAY;
    case 'week':
      return d >= today && d < today + 7 * DAY;
    case 'custom':
      return !f.customDate || d === dayStart(new Date(f.customDate));
    default:
      return true;
  }
}

export const isFilterActive = (f: Filter, max: number) =>
  f.categories.length > 0 || f.date !== 'any' || f.priceMin > 0 || f.priceMax < max;

/** Đổi bộ lọc thời gian thành khoảng [from, to) theo múi giờ của máy, để gửi lên server. */
export function dateRange(f: Filter, now = new Date()): { from?: string; to?: string } {
  const DAY = 86400000;
  const today = dayStart(now);
  const span = (start: number, days: number) => ({ from: new Date(start).toISOString(), to: new Date(start + days * DAY).toISOString() });
  switch (f.date) {
    case 'today':
      return span(today, 1);
    case 'tomorrow':
      return span(today + DAY, 1);
    case 'week':
      return span(today, 7);
    case 'custom':
      return f.customDate ? span(dayStart(new Date(f.customDate)), 1) : {};
    default:
      return {};
  }
}
