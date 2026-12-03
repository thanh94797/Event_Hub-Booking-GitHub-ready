import type { Dict } from '../i18n/vi';

/** Trả về khóa lỗi trong i18n (t.validate[key]) hoặc null nếu hợp lệ. */
export type ValidateKey = keyof Dict['validate'];

export const validateEmail = (v: string): ValidateKey | null => {
  const s = v.trim();
  if (!s) return 'emailRequired';
  if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(s)) return 'emailInvalid';
  return null;
};

export const validatePassword = (v: string): ValidateKey | null => {
  if (!v) return 'pwRequired';
  if (v.length < 6) return 'pwShort';
  return null;
};

export const validateName = (v: string): ValidateKey | null => {
  const s = v.trim();
  if (!s) return 'nameRequired';
  if (s.length < 2) return 'nameShort';
  return null;
};

export const validateConfirm = (pw: string, confirm: string): ValidateKey | null => {
  if (!confirm) return 'confirmRequired';
  if (confirm !== pw) return 'confirmMismatch';
  return null;
};
