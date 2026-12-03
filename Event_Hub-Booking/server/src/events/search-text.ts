import { fold, searchable } from '../common/ltext.js';

/** Văn bản tìm kiếm của một sự kiện: gộp mọi bản dịch, bỏ dấu, chữ thường. */
export const eventSearchText = (e: { title: unknown; venue: unknown; address: unknown; category: string }) =>
  fold(`${searchable(e.title)} ${searchable(e.venue)} ${searchable(e.address)} ${e.category}`);
