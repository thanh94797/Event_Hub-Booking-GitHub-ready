export type Lang = 'vi' | 'en';

const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const VI_DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const VI_DAYS_LONG = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

const pad = (n: number) => String(n).padStart(2, '0');
const d = (iso: string | Date) => (iso instanceof Date ? iso : new Date(iso));

const enTime = (x: Date, compact = false) =>
  `${x.getHours() % 12 || 12}:${pad(x.getMinutes())}${compact ? '' : ' '}${x.getHours() < 12 ? 'AM' : 'PM'}`;
const viTime = (x: Date) => `${pad(x.getHours())}:${pad(x.getMinutes())}`;

const ordinal = (n: number) => (n > 3 && n < 21 ? `${n}th` : `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`);

/** Giờ ngắn: "14:05" | "2:05 PM" */
export const clock = (iso: string | Date, lang: Lang) => (lang === 'vi' ? viTime(d(iso)) : enTime(d(iso)));

/** "T4, 28 thg 4 • 17:30" | "Wed, Apr 28 • 5:30 PM" */
export const shortDateTime = (iso: string, lang: Lang) => {
  const x = d(iso);
  return lang === 'vi'
    ? `${VI_DAYS[x.getDay()]}, ${x.getDate()} thg ${x.getMonth() + 1} • ${viTime(x)}`
    : `${EN_DAYS[x.getDay()]}, ${EN_MONTHS[x.getMonth()]} ${x.getDate()} • ${enTime(x)}`;
};

/** "1 thg 5 - T7 - 14:00" | "1st May- Sat -2:00 PM" (hiển thị viết hoa bằng style) */
export const capDate = (iso: string, lang: Lang) => {
  const x = d(iso);
  return lang === 'vi'
    ? `${x.getDate()} thg ${x.getMonth() + 1} - ${VI_DAYS[x.getDay()]} - ${viTime(x)}`
    : `${ordinal(x.getDate())} ${EN_MONTHS[x.getMonth()]}- ${EN_DAYS[x.getDay()]} -${enTime(x)}`;
};

/** "14 tháng 12, 2021" | "14 December, 2021" */
export const longDate = (iso: string, lang: Lang) => {
  const x = d(iso);
  return lang === 'vi'
    ? `${x.getDate()} tháng ${x.getMonth() + 1}, ${x.getFullYear()}`
    : `${x.getDate()} ${EN_MONTHS_LONG[x.getMonth()]}, ${x.getFullYear()}`;
};

/** "Thứ Ba, 16:00 - 21:00" | "Tuesday, 4:00PM - 9:00PM" */
export const dayRange = (s: string, e: string, lang: Lang) =>
  lang === 'vi'
    ? `${VI_DAYS_LONG[d(s).getDay()]}, ${viTime(d(s))} - ${viTime(d(e))}`
    : `${EN_DAYS_LONG[d(s).getDay()]}, ${enTime(d(s), true)} - ${enTime(d(e), true)}`;

export const dayNum = (iso: string) => pad(d(iso).getDate());

/** Nhãn tháng trong ô ngày 45x45: "THG 6" | "JUNE"/"NOV" */
export const monthBadge = (iso: string, lang: Lang) => {
  const m = d(iso).getMonth();
  if (lang === 'vi') return `THG ${m + 1}`;
  const long = EN_MONTHS_LONG[m];
  return (long.length <= 4 ? long : EN_MONTHS[m]).toUpperCase();
};

/** "Tháng 11, 2026" | "November 2026" */
export const monthName = (x: Date, lang: Lang) =>
  lang === 'vi' ? `Tháng ${x.getMonth() + 1}, ${x.getFullYear()}` : `${EN_MONTHS_LONG[x.getMonth()]} ${x.getFullYear()}`;

export const weekdayShort = (lang: Lang) => (lang === 'vi' ? VI_DAYS : EN_DAYS);

export const ddmmyyyy = (x: Date) => `${pad(x.getDate())}/${pad(x.getMonth() + 1)}/${x.getFullYear()}`;

/** Tiền Việt Nam: 120000 -> "120.000₫" */
export const price = (p: number) => `${Math.round(p).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`;

/** Thời gian tương đối cho thông báo / tin nhắn. */
export const timeAgo = (iso: string, lang: Lang) => {
  const diff = (Date.now() - d(iso).getTime()) / 60000;
  if (diff < 1) return lang === 'vi' ? 'Vừa xong' : 'Just now';
  if (diff < 60) return lang === 'vi' ? `${Math.floor(diff)} phút trước` : `${Math.floor(diff)} min ago`;
  if (diff < 1440) return lang === 'vi' ? `${Math.floor(diff / 60)} giờ trước` : `${Math.floor(diff / 60)} hr ago`;
  const x = d(iso);
  return lang === 'vi' ? `${VI_DAYS[x.getDay()]}, ${viTime(x)}` : `${EN_DAYS[x.getDay()]}, ${enTime(x).toLowerCase()}`;
};

/** Mốc ngày cho danh sách tin nhắn: "Hôm nay" / "Hôm qua" / "12/03/2026" */
export const dayLabel = (iso: string, lang: Lang) => {
  const x = d(iso);
  const start = (v: Date) => new Date(v.getFullYear(), v.getMonth(), v.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(x)) / 86400000);
  if (diff === 0) return lang === 'vi' ? 'Hôm nay' : 'Today';
  if (diff === 1) return lang === 'vi' ? 'Hôm qua' : 'Yesterday';
  return ddmmyyyy(x);
};

/** Thời lượng "1:05" từ giây. */
export const duration = (sec: number) => `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;

export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `${n}`);

/** Dung lượng tệp: "1,2 MB" */
export const fileSize = (bytes?: number) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`;
};
