/** Nội dung song ngữ { vi, en } hoặc chuỗi người dùng tự nhập. */
export type LText = string | { vi: string; en: string };

export const isLocalized = (v: unknown): v is { vi: string; en: string } =>
  !!v && typeof v === 'object' && typeof (v as { vi?: unknown }).vi === 'string' && typeof (v as { en?: unknown }).en === 'string';

/** Ép giá trị Json trong DB về LText (an toàn với dữ liệu sai kiểu). */
export const asLText = (v: unknown): LText => (typeof v === 'string' ? v : isLocalized(v) ? { vi: v.vi, en: v.en } : '');

/** Chuỗi gộp mọi bản dịch, dùng để tìm kiếm bằng cả tiếng Việt lẫn tiếng Anh. */
export const searchable = (v: unknown) => (typeof v === 'string' ? v : isLocalized(v) ? `${v.vi} ${v.en}` : '');

/** Bỏ dấu tiếng Việt + chữ thường, để "ha noi" khớp "Hà Nội". */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
