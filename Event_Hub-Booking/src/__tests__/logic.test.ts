import { describe, expect, it } from '@jest/globals';

import { DEFAULT_LANG, fill, pick, searchable, translateKey } from '../i18n';
import { en } from '../i18n/en';
import { vi } from '../i18n/vi';
import * as mocks from '../mocks/data';
import { DEFAULT_FILTER, PRICE_MAX, seedEvents, seedMessages } from '../mocks/data';
import { EventItem } from '../types/models';
import { isFilterActive, matchesFilter } from '../utils/filter';
import { capDate, compact, dayRange, duration, fileSize, longDate, monthBadge, price, shortDateTime, timeAgo } from '../utils/format';
import { validateConfirm, validateEmail, validateName, validatePassword } from '../utils/validate';

const ev = (over: Partial<EventItem> = {}): EventItem => ({ ...seedEvents[0], ...over });

describe('validate (trả về khóa i18n)', () => {
  it('email', () => {
    expect(validateEmail('')).toBe('emailRequired');
    expect(validateEmail('abc')).toBe('emailInvalid');
    expect(validateEmail('abc@email.com')).toBeNull();
  });
  it('mật khẩu, họ tên, xác nhận', () => {
    expect(validatePassword('123')).toBe('pwShort');
    expect(validatePassword('123456')).toBeNull();
    expect(validateName(' ')).toBe('nameRequired');
    expect(validateName('An')).toBeNull();
    expect(validateConfirm('123456', '12345')).toBe('confirmMismatch');
    expect(validateConfirm('123456', '123456')).toBeNull();
  });
  it('mọi khóa lỗi đều có bản dịch', () => {
    for (const k of Object.keys(vi.validate)) expect(en.validate[k as keyof typeof en.validate]).toBeTruthy();
  });
});

describe('định dạng theo ngôn ngữ', () => {
  const d = new Date(2021, 4, 1, 14, 0).toISOString(); // Thứ Bảy 1/5/2021 14:00
  const e = new Date(2021, 4, 1, 21, 30).toISOString();
  it('tiếng Việt', () => {
    expect(shortDateTime(d, 'vi')).toBe('T7, 1 thg 5 • 14:00');
    expect(capDate(d, 'vi')).toBe('1 thg 5 - T7 - 14:00');
    expect(longDate(d, 'vi')).toBe('1 tháng 5, 2021');
    expect(dayRange(d, e, 'vi')).toBe('Thứ Bảy, 14:00 - 21:30');
    expect(monthBadge(d, 'vi')).toBe('THG 5');
  });
  it('tiếng Anh giữ đúng định dạng Figma', () => {
    expect(capDate(d, 'en')).toBe('1st May- Sat -2:00 PM');
    expect(shortDateTime(d, 'en')).toBe('Sat, May 1 • 2:00 PM');
    expect(monthBadge(new Date(2021, 5, 10).toISOString(), 'en')).toBe('JUNE');
    expect(monthBadge(new Date(2021, 10, 10).toISOString(), 'en')).toBe('NOV');
  });
  it('tiền VNĐ, thời lượng, dung lượng, số rút gọn', () => {
    expect(price(1_200_000)).toBe('1.200.000₫');
    expect(price(0)).toBe('0₫');
    expect(duration(94)).toBe('1:34');
    expect(fileSize(1536)).toBe('2 KB');
    expect(fileSize(1572864)).toBe('1,5 MB');
    expect(compact(2000)).toBe('2k');
  });
  it('thời gian tương đối', () => {
    expect(timeAgo(new Date().toISOString(), 'vi')).toBe('Vừa xong');
    expect(timeAgo(new Date(Date.now() - 5 * 60000).toISOString(), 'vi')).toBe('5 phút trước');
    expect(timeAgo(new Date(Date.now() - 5 * 60000).toISOString(), 'en')).toBe('5 min ago');
  });
});

describe('i18n', () => {
  const keysOf = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keysOf(v, `${p}${k}.`) : [`${p}${k}`]));
  it('tiếng Anh có đủ mọi khóa của tiếng Việt', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(vi).sort());
  });
  it('điền tham số và dịch khóa dạng chuỗi', () => {
    expect(fill(vi.common.going, { n: 20 })).toBe('+20 người tham gia');
    expect(translateKey(vi, 'errors.noAccount')).toBe('Tài khoản không tồn tại');
    expect(translateKey(en, 'success.resetSent', { email: 'a@b.c' })).toBe('Password reset instructions sent to a@b.c');
  });
});

describe('nội dung song ngữ', () => {
  // Thu thập mọi object { vi, en } trong dữ liệu mẫu
  const collect = (o: unknown, out: { vi: unknown; en: unknown }[] = []) => {
    if (o && typeof o === 'object') {
      const r = o as Record<string, unknown>;
      if ('vi' in r && 'en' in r) out.push(r as { vi: unknown; en: unknown });
      else Object.values(r).forEach((v) => collect(v, out));
    }
    return out;
  };
  const all = collect(Object.values(mocks).filter((v) => typeof v !== 'function'));

  it('ngôn ngữ mặc định là tiếng Anh', () => {
    expect(DEFAULT_LANG).toBe('en');
  });
  it('mọi nội dung mẫu đều có đủ tiếng Việt và tiếng Anh', () => {
    expect(all.length).toBeGreaterThan(60);
    for (const x of all) {
      expect(typeof x.vi === 'string' && x.vi.length > 0).toBe(true);
      expect(typeof x.en === 'string' && x.en.length > 0).toBe(true);
    }
  });
  it('bản tiếng Anh không lẫn ký tự tiếng Việt', () => {
    const viChars = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
    for (const x of all) expect(viChars.test(String(x.en))).toBe(false);
    const enStrings = JSON.stringify(en);
    expect(viChars.test(enStrings)).toBe(false);
  });
  it('đổi ngôn ngữ thì nội dung đổi theo; chuỗi người dùng nhập giữ nguyên', () => {
    const title = seedEvents[0].title;
    expect(pick(title, 'en')).toBe('International Band Music Concert');
    expect(pick(title, 'vi')).toBe('Đại nhạc hội International Band');
    expect(pick('Tôi tự gõ', 'en')).toBe('Tôi tự gõ');
    expect(searchable(title)).toContain('Đại nhạc hội');
    expect(searchable(title)).toContain('Concert');
  });
});

describe('bộ lọc', () => {
  const now = new Date(2026, 10, 5, 9);
  const at = (days: number) => new Date(2026, 10, 5 + days, 18).toISOString();

  it('lọc theo danh mục và giá', () => {
    expect(matchesFilter(ev({ category: 'music' }), { ...DEFAULT_FILTER, categories: ['food'] }, now)).toBe(false);
    expect(matchesFilter(ev({ category: 'food' }), { ...DEFAULT_FILTER, categories: ['food'] }, now)).toBe(true);
    expect(matchesFilter(ev({ price: 1_500_000 }), { ...DEFAULT_FILTER, priceMax: 1_000_000 }, now)).toBe(false);
  });

  it('lọc theo thời gian', () => {
    const f = { ...DEFAULT_FILTER, date: 'tomorrow' as const };
    expect(matchesFilter(ev({ start: at(1) }), f, now)).toBe(true);
    expect(matchesFilter(ev({ start: at(0) }), f, now)).toBe(false);
    expect(matchesFilter(ev({ start: at(6) }), { ...DEFAULT_FILTER, date: 'week' }, now)).toBe(true);
    expect(matchesFilter(ev({ start: at(8) }), { ...DEFAULT_FILTER, date: 'week' }, now)).toBe(false);
  });

  it('nhận biết bộ lọc đang bật', () => {
    expect(isFilterActive(DEFAULT_FILTER, PRICE_MAX)).toBe(false);
    expect(isFilterActive({ ...DEFAULT_FILTER, priceMin: 50_000 }, PRICE_MAX)).toBe(true);
  });
});

describe('dữ liệu mẫu', () => {
  it('mỗi sự kiện có id duy nhất và vị trí ghim riêng', () => {
    expect(new Set(seedEvents.map((e) => e.id)).size).toBe(seedEvents.length);
    expect(new Set(seedEvents.map((e) => `${e.mapX},${e.mapY}`)).size).toBe(seedEvents.length);
  });
  it('tin nhắn mẫu có id duy nhất', () => {
    expect(new Set(seedMessages.map((m) => m.id)).size).toBe(seedMessages.length);
  });
});
